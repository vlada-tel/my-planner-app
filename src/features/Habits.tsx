// Таб «Звички» (як Evoday): картки або список.
// Тап по кільцю — відмітка за сьогодні, тап по картці — детальна сторінка,
// довге натискання — контекстне меню (вчора, минулі дні, редагування, порядок)
import { useState } from 'react'
import { ArrowDown, ArrowUp, CircleCheck, CircleX, Flame, History, LayoutGrid, List, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { Data } from '@/lib/useData'
import { db, type Habit } from '@/lib/db'
import { clearHabitDay, countOn, dayDone, deleteHabit, habitProgress, streak, tapHabit } from '@/lib/logic'
import { addDays, today, WEEKDAYS_SHORT, weekStart } from '@/lib/date'
import { colorVar, tint } from '@/lib/colors'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { EmojiTile, EmptyState, ProgressRing } from '@/components/common'
import { HabitSheet } from './HabitSheet'
import { HabitDetail, type DetailMode } from './HabitDetail'
import { ContextMenu, type MenuItem } from '@/components/ui/context-menu'
import { useLongPress } from '@/lib/useLongPress'
import { GoalChip, GoalsSheet } from './Goals'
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
      subtitle={data.habits.length ? `${doneCount} з ${data.habits.length} виконано` : undefined}
      actions={
        <>
          <NavIcon onClick={() => setGoalsOpen(true)} aria-label="Цілі">
            <Target />
          </NavIcon>
          <NavIcon onClick={toggleView} aria-label="Змінити вигляд">
            {view === 'cards' ? <List /> : <LayoutGrid />}
          </NavIcon>
          <NavIcon onClick={() => openEditor()} aria-label="Додати звичку">
            <Plus />
          </NavIcon>
        </>
      }
    >
      {/* Фільтр по цілях — горизонтальна стрічка пігулок */}
      {data.goals.length > 0 && (
        <div className="no-scrollbar -mx-4 -mb-2 flex gap-2 overflow-x-auto px-4">
          <FilterPill on={filter === 'all'} onClick={() => setFilter('all')}>
            Усі
          </FilterPill>
          {data.goals.map((g) => (
            <span key={g.id} className="shrink-0">
              <GoalChip goal={g} selected={filter === g.id} onClick={() => setFilter(filter === g.id ? 'all' : g.id)} />
            </span>
          ))}
          {noGoal.length > 0 && (
            <FilterPill on={filter === 'none'} onClick={() => setFilter('none')}>
              Без цілі · {noGoal.length}
            </FilterPill>
          )}
        </div>
      )}

      {noGoal.length > 0 && filter === 'all' && (
        <button onClick={() => setFilter('none')} className="bg-surface text-label-2 rounded-[10px] px-4 py-3 text-left text-subhead">
          ⚠️ {noGoal.length} звич. без цілі. Відкрий і признач ціль
        </button>
      )}

      {!data.habits.length && <EmptyState emoji="🌱" title="Ще жодної звички" text="Тисни «+» і додай першу. Наприклад, вправи для стоп на 10 хв" />}

      {view === 'cards' ? (
        <div className="grid grid-cols-2 gap-3">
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
        preview={menuItem && (view === 'cards' ? <HabitCard {...menuItem} data={data} /> : <div className="bg-surface overflow-hidden rounded-[10px]"><HabitRow {...menuItem} data={data} /></div>)}
      />
      <HabitSheet open={open} onOpenChange={setOpen} habit={editing} goals={data.goals} presetGoal={typeof filter === 'number' ? filter : undefined} />
      <GoalsSheet open={goalsOpen} onOpenChange={setGoalsOpen} goals={data.goals} habits={data.habits} />
    </Page>
  )
}

function FilterPill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('h-8 shrink-0 rounded-full px-3.5 text-subhead font-medium active:opacity-60', on ? 'bg-label text-bg' : 'bg-fill-3 text-label')}
    >
      {children}
    </button>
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
  if (h.kind === 'daily') return `Щодня · ${dur}`
  if (h.kind === 'perDay') return `${h.target}× на день · ${dur}`
  return `${h.target}× на тиждень · ${dur}`
}

function StreakBadge({ s }: { s: ItemProps['s'] }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-footnote font-semibold tabular-nums', s.value ? 'text-sys-orange' : 'text-label-3')}>
      <Flame className={cn('size-3.5', s.value && 'fill-current')} />
      {s.value} {s.unit}
    </span>
  )
}

/** Останні 7 днів квадратиками */
/** Поточний тиждень квадратиками: завжди з понеділка по неділю.
 *  Майбутні дні — пунктирна рамка, сьогодні — підписаний жирніше */
function WeekDots({ h, data }: { h: Habit; data: Data }) {
  const target = h.kind === 'perDay' ? h.target : 1
  const t = today()
  const ws = weekStart(t)
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(ws, i)
        const future = d > t
        const n = countOn(data.idx, h.id, d)
        const k = Math.min(1, n / target)
        return (
          <div key={d} className="flex flex-col items-center gap-0.5">
            <div
              className={cn('size-3.5 rounded-[4px]', future && 'border-label-4 border border-dashed')}
              style={{ background: future ? undefined : n ? tint(h.color, 35 + 65 * k) : 'var(--fill-3)' }}
            />
            <span className={cn('text-[9px] leading-none', d === t ? 'text-label font-semibold' : 'text-label-3')}>{WEEKDAYS_SHORT[i]}</span>
          </div>
        )
      })}
    </div>
  )
}

function RingButton({ h, p, onTap, size }: { h: Habit; p: ItemProps['p']; onTap: () => void; size: number }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onTap()
      }}
      // кільце — окрема кнопка: довге натискання на ньому не відкриває меню картки
      onPointerDown={(e) => e.stopPropagation()}
      className="transition-transform active:scale-90"
      aria-label={`Відмітити «${h.name}»`}
    >
      <ProgressRing value={p.done / p.target} color={h.color} size={size}>
        {p.complete ? (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke={colorVar(h.color)} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : p.target > 1 ? (
          // дріб тільки коли треба кілька разів; для «раз на день» — порожнє кільце
          <span className="text-caption font-semibold tabular-nums">
            {p.done}/{p.target}
          </span>
        ) : null}
      </ProgressRing>
    </button>
  )
}

function GoalLine({ goals }: { goals: Goal[] }) {
  if (!goals.length) return <span className="text-sys-orange text-caption">без цілі</span>
  return <span className="text-label-2 truncate text-caption">{goals.map((g) => `${g.emoji} ${g.name}`).join(' · ')}</span>
}

function HabitCard({ h, p, s, data, goals, onTap, onOpen, onMenu }: ItemProps) {
  const press = useLongPress(onMenu, onOpen)
  return (
    <div {...press} className="bg-surface flex cursor-pointer flex-col gap-3 rounded-2xl p-3.5 transition-transform select-none active:scale-[0.97]">
      <div className="flex items-start justify-between">
        <EmojiTile emoji={h.emoji} color={h.color} size={40} />
        <RingButton h={h} p={p} onTap={onTap} size={44} />
      </div>
      <div>
        <div className="line-clamp-2 text-callout leading-tight font-semibold">{h.name}</div>
        <div className="text-label-2 mt-0.5 text-caption">{kindLabel(h)}</div>
        <div className="mt-1 flex">
          <GoalLine goals={goals} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <StreakBadge s={s} />
        <WeekDots h={h} data={data} />
      </div>
    </div>
  )
}

function HabitRow({ h, p, s, data, goals, onTap, onOpen, onMenu }: ItemProps) {
  const press = useLongPress(onMenu, onOpen)
  return (
    <Row {...press} inset={62} className="cursor-pointer py-2.5 active:bg-fill-4">
      <EmojiTile emoji={h.emoji} color={h.color} size={34} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{h.name}</div>
        <div className="flex">
          <GoalLine goals={goals} />
        </div>
        <div className="mt-1 flex items-center gap-3">
          <StreakBadge s={s} />
          <WeekDots h={h} data={data} />
        </div>
      </div>
      <RingButton h={h} p={p} onTap={onTap} size={40} />
    </Row>
  )
}
