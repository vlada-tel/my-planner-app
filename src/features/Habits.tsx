// Таб «Звички» (як Evoday): картки або список.
// Тап по кільцю — відмітка за сьогодні, тап по картці — детальна сторінка,
// довге натискання — контекстне меню (вчора, минулі дні, редагування, порядок)
import { useState } from 'react'
import { ArrowDown, ArrowUp, CircleCheck, CircleX, History, LayoutGrid, List, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { Data } from '@/lib/useData'
import { db, type Habit } from '@/lib/db'
import { clearHabitDay, countOn, dayDone, deleteHabit, habitProgress, streak, tapHabit } from '@/lib/logic'
import { addDays, today, WEEKDAYS_SHORT, weekStart } from '@/lib/date'
import { colorVar } from '@/lib/colors'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { EmojiTile, EmptyState, FlameIcon, HabitCheck } from '@/components/common'
import { HabitSheet } from './HabitSheet'
import { HabitDetail, type DetailMode } from './HabitDetail'
import { ContextMenu, type MenuItem } from '@/components/ui/context-menu'
import { useLongPress } from '@/lib/useLongPress'
import { FilterChip, GoalChip, GoalsSheet } from './Goals'
import type { Goal } from '@/lib/db'
import { cn } from '@/lib/utils'

type View = 'cards' | 'rows'

export function Habits({ data }: { data: Data }) {
  const [view, setView] = useState<View>(() => (localStorage.getItem('habitView') as View) || 'cards')
  const [editing, setEditing] = useState<Habit | undefined>()
  const [open, setOpen] = useState(false)
  const [goalsOpen, setGoalsOpen] = useState(false)
  // фільтр по цілі: 'all' — усі, 'none' — звички без цілі, число — id цілі
  const [filter, setFilter] = useState<'all' | 'none' | number>('all')
  const [detail, setDetail] = useState<{ h: Habit; mode: DetailMode } | null>(null)
  const [menu, setMenu] = useState<{ h: Habit; rect: DOMRect } | null>(null)
  const date = today()
  const goalById = new Map(data.goals.map((g) => [g.id, g]))
  const noGoal = data.habits.filter((h) => !h.goalIds?.length)

  const toggleView = () => {
    const v = view === 'cards' ? 'rows' : 'cards'
    setView(v)
    localStorage.setItem('habitView', v)
  }
  const openEditor = (h?: Habit) => {
    setEditing(h)
    setOpen(true)
  }

  const visible = data.habits.filter((h) =>
    filter === 'all' ? true : filter === 'none' ? !h.goalIds?.length : h.goalIds?.includes(filter),
  )
  const items = visible.map((h) => ({
    goals: (h.goalIds ?? []).map((id) => goalById.get(id)).filter(Boolean) as Goal[],
    h,
    p: habitProgress(h, data.idx, date),
    s: streak(h, data.idx, date),
    onTap: () => tapHabit(h, data.idx, date, data.tasks, data.doneSet),
    onOpen: () => setDetail({ h, mode: 'overview' }),
    onMenu: (el: HTMLElement) => setMenu({ h, rect: el.getBoundingClientRect() }),
  }))

  /** Поміняти місцями з сусідом у списку (порядок зберігається в полі order) */
  async function move(h: Habit, dir: -1 | 1) {
    const i = visible.findIndex((x) => x.id === h.id)
    const other = visible[i + dir]
    if (!other) return
    await db.transaction('rw', db.habits, async () => {
      await db.habits.update(h.id, { order: other.order })
      await db.habits.update(other.id, { order: h.order })
    })
  }

  function menuItems(h: Habit): MenuItem[] {
    const y = addDays(date, -1)
    const yDone = dayDone(h, data.idx, y)
    const i = visible.findIndex((x) => x.id === h.id)
    const items: MenuItem[] = [
      yDone
        ? { label: 'Зняти відмітку за вчора', icon: <CircleX />, onSelect: () => clearHabitDay(h, y) }
        : { label: 'Відмітити вчора', icon: <CircleCheck />, onSelect: () => tapHabit(h, data.idx, y, data.tasks, data.doneSet) },
      { label: 'Минулі дні', icon: <History />, onSelect: () => setDetail({ h, mode: 'past' }) },
      { label: 'Редагувати', icon: <Pencil />, onSelect: () => openEditor(h), gapBefore: true },
    ]
    if (i > 0) items.push({ label: 'Перемістити вище', icon: <ArrowUp />, onSelect: () => move(h, -1) })
    if (i < visible.length - 1) items.push({ label: 'Перемістити нижче', icon: <ArrowDown />, onSelect: () => move(h, 1) })
    items.push({
      label: 'Видалити',
      icon: <Trash2 />,
      destructive: true,
      gapBefore: true,
      onSelect: () => confirm(`Видалити «${h.name}» разом з усією історією?`) && deleteHabit(h.id),
    })
    return items
  }
  const menuItem = menu && items.find((x) => x.h.id === menu.h.id)
  const doneCount = items.filter((i) => i.p.complete).length

  return (
    <Page
      title="Звички"
      subtitle={data.habits.length ? `${doneCount} з ${data.habits.length} виконано сьогодні` : undefined}
      actions={
        <>
          <NavIcon onClick={() => setGoalsOpen(true)} aria-label="Цілі">
            <Target />
          </NavIcon>
          <NavIcon onClick={toggleView} aria-label="Змінити вигляд">
            {view === 'cards' ? <List /> : <LayoutGrid />}
          </NavIcon>
          <NavIcon primary onClick={() => openEditor()} aria-label="Додати звичку">
            <Plus />
          </NavIcon>
        </>
      }
      below={
        data.goals.length > 0 ? (
          // Фільтр по цілях — горизонтальна стрічка кнопок з лічильниками
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            <FilterChip on={filter === 'all'} onClick={() => setFilter('all')} count={data.habits.length}>
              Усі
            </FilterChip>
            {data.goals.map((g) => (
              <GoalChip
                key={g.id}
                goal={g}
                selected={filter === g.id}
                count={data.habits.filter((h) => h.goalIds?.includes(g.id)).length}
                onClick={() => setFilter(filter === g.id ? 'all' : g.id)}
              />
            ))}
            {noGoal.length > 0 && (
              <FilterChip on={filter === 'none'} onClick={() => setFilter('none')} count={noGoal.length}>
                Без цілі
              </FilterChip>
            )}
          </div>
        ) : undefined
      }
    >
      {noGoal.length > 0 && filter === 'all' && (
        <button onClick={() => setFilter('none')} className="border-line text-label-2 rounded-[8px] border px-3 py-2.5 text-left text-[13px]">
          ⚠️ {noGoal.length} звич. без цілі. Відкрий і признач ціль
        </button>
      )}

      {!data.habits.length && <EmptyState emoji="🌱" title="Ще жодної звички" text="Тисни «+» і додай першу. Наприклад, вправи для стоп на 10 хв" />}

      {view === 'cards' ? (
        <div className="grid grid-cols-2 gap-2.5">
          {items.map((it) => (
            <HabitCard key={it.h.id} {...it} data={data} />
          ))}
        </div>
      ) : (
        data.habits.length > 0 && (
          <Section>
            {items.map((it) => (
              <HabitRow key={it.h.id} {...it} data={data} />
            ))}
          </Section>
        )
      )}

      <HabitDetail
        habit={detail?.h}
        mode={detail?.mode ?? 'overview'}
        data={data}
        onClose={() => setDetail(null)}
        onEdit={(h) => {
          setDetail(null)
          setTimeout(() => openEditor(h), 350) // даємо шторці закритись, потім відкриваємо редактор
        }}
      />
      <ContextMenu
        anchor={menu?.rect ?? null}
        onClose={() => setMenu(null)}
        items={menu ? menuItems(menu.h) : []}
        preview={menuItem && (view === 'cards' ? <HabitCard {...menuItem} data={data} /> : <div className="bg-surface border-line overflow-hidden rounded-[8px] border"><HabitRow {...menuItem} data={data} /></div>)}
      />
      <HabitSheet open={open} onOpenChange={setOpen} habit={editing} goals={data.goals} presetGoal={typeof filter === 'number' ? filter : undefined} />
      <GoalsSheet open={goalsOpen} onOpenChange={setGoalsOpen} goals={data.goals} habits={data.habits} />
    </Page>
  )
}

interface ItemProps {
  goals: Goal[]
  h: Habit
  p: ReturnType<typeof habitProgress>
  s: ReturnType<typeof streak>
  data: Data
  onTap: () => void
  onOpen: () => void
  onMenu: (el: HTMLElement) => void
}

function kindLabel(h: Habit) {
  const dur = h.duration === 1 ? '1 хв' : h.duration >= 60 ? `${h.duration / 60} год` : `${h.duration} хв`
  if (h.kind === 'daily') return `щодня · ${dur}`
  if (h.kind === 'perDay') return `${h.target} на день · ${dur}`
  return `${h.target} на тиж · ${dur}`
}

/** «🔥 9 дн  щодня · 10 хв» — серія і як часто, одним рядком однакового розміру */
function MetaLine({ h, s }: { h: Habit; s: ItemProps['s'] }) {
  return (
    <span className="text-label-2 flex min-w-0 items-center gap-1.5 text-[11px]">
      <span className={cn('inline-flex shrink-0 items-center gap-0.5 font-semibold tabular-nums', s.value ? 'text-fire' : 'text-label-3')}>
        <FlameIcon size={13} />
        {s.value} {s.unit}
      </span>
      <span className="truncate">{kindLabel(h)}</span>
    </span>
  )
}

/** Поточний тиждень квадратиками, завжди з понеділка по неділю.
 *  Виконано — колір звички, частково — блідіше, нічого — сірий, сьогодні — з обводкою.
 *  labels: 'top' (у списку) або 'bottom' (у плитках) */
function WeekDots({ h, data, cell, labels }: { h: Habit; data: Data; cell: number; labels: 'top' | 'bottom' }) {
  const target = h.kind === 'perDay' ? h.target : 1
  const t = today()
  const ws = weekStart(t)
  const gap = cell > 12 ? 4 : 3
  const cols = { gridTemplateColumns: `repeat(7, ${cell}px)`, gap }
  const letters = (
    <span className="text-label-2 grid text-center text-[9px] leading-[10px]" style={cols}>
      {WEEKDAYS_SHORT.map((d) => (
        <span key={d}>{d[0]}</span>
      ))}
    </span>
  )
  return (
    <span className="flex flex-col gap-[3px]">
      {labels === 'top' && letters}
      <span className="grid" style={cols}>
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i)
          const n = countOn(data.idx, h.id, d)
          const k = Math.min(1, n / target)
          return (
            <span
              key={d}
              className={cn(d > t && 'opacity-40')}
              style={{
                height: cell,
                borderRadius: 3,
                background: n ? (k >= 1 ? colorVar(h.color) : `color-mix(in srgb, ${colorVar(h.color)} 45%, var(--muted))`) : 'var(--muted)',
                outline: d === t ? '1.5px solid var(--label-2)' : undefined,
                outlineOffset: d === t ? 1 : undefined,
              }}
            />
          )
        })}
      </span>
      {labels === 'bottom' && letters}
    </span>
  )
}

/** Виконана сьогодні звичка підсвічується акцентом (рамка + легка заливка) */
const doneStyle = { borderColor: 'color-mix(in srgb, var(--accent) 55%, transparent)', background: 'color-mix(in srgb, var(--accent) 10%, var(--surface))' }

function HabitCard({ h, p, s, data, onTap, onOpen, onMenu }: ItemProps) {
  const press = useLongPress(onMenu, onOpen)
  return (
    <div
      {...press}
      className="bg-surface border-line flex cursor-pointer flex-col gap-2.5 rounded-[10px] border p-3 transition-transform select-none active:scale-[0.97]"
      style={p.complete ? doneStyle : undefined}
    >
      <div className="flex items-center justify-between">
        <EmojiTile emoji={h.emoji} color={h.color} size={36} />
        <HabitCheck done={p.done} target={p.target} color={h.color} onTap={onTap} label={`Відмітити «${h.name}»`} />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="line-clamp-2 text-[14px] leading-[18px] font-semibold">{h.name}</span>
        <MetaLine h={h} s={s} />
      </div>
      <WeekDots h={h} data={data} cell={15} labels="bottom" />
    </div>
  )
}

function HabitRow({ h, p, s, data, onTap, onOpen, onMenu }: ItemProps) {
  const press = useLongPress(onMenu, onOpen)
  return (
    <Row {...press} className="cursor-pointer gap-2.5 py-2.5 active:bg-fill-4" style={p.complete ? { background: doneStyle.background } : undefined}>
      <EmojiTile emoji={h.emoji} color={h.color} size={34} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="line-clamp-2 text-[14px] leading-[17px] font-semibold">{h.name}</span>
        <MetaLine h={h} s={s} />
      </span>
      <WeekDots h={h} data={data} cell={11} labels="top" />
      <span className="ml-1.5">
        <HabitCheck done={p.done} target={p.target} color={h.color} onTap={onTap} label={`Відмітити «${h.name}»`} />
      </span>
    </Row>
  )
}
