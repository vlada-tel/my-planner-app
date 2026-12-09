// Таб «Звички» (як Evoday): картки або список, тап = відмітка, вогник = ударний режим
import { useState } from 'react'
import { Flame, LayoutGrid, List, Plus, Target } from 'lucide-react'
import type { Data } from '@/lib/useData'
import type { Habit } from '@/lib/db'
import { countOn, habitProgress, streak, tapHabit } from '@/lib/logic'
import { addDays, today, WEEKDAYS_SHORT, weekday } from '@/lib/date'
import { colorVar, tint } from '@/lib/colors'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { EmojiTile, EmptyState, ProgressRing } from '@/components/common'
import { HabitSheet } from './HabitSheet'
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
    onEdit: () => openEditor(h),
  }))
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
  onEdit: () => void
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
function WeekDots({ h, data }: { h: Habit; data: Data }) {
  const target = h.kind === 'perDay' ? h.target : 1
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(today(), i - 6)
        const n = countOn(data.idx, h.id, d)
        const k = Math.min(1, n / target)
        return (
          <div key={d} className="flex flex-col items-center gap-0.5">
            <div className="size-3.5 rounded-[4px]" style={{ background: n ? tint(h.color, 35 + 65 * k) : 'var(--fill-3)' }} />
            <span className="text-label-3 text-[9px] leading-none">{WEEKDAYS_SHORT[weekday(d)]}</span>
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

function HabitCard({ h, p, s, data, goals, onTap, onEdit }: ItemProps) {
  return (
    <div onClick={onEdit} className="bg-surface flex cursor-pointer flex-col gap-3 rounded-2xl p-3.5 transition-transform select-none active:scale-[0.97]">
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

function HabitRow({ h, p, s, data, goals, onTap, onEdit }: ItemProps) {
  return (
    <Row onClick={onEdit} inset={62} className="py-2.5">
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
