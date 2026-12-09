// Таб «Звички» (як Evoday): картки або список, тап = відмітка, вогник = ударний режим
import { useState } from 'react'
import { Flame, LayoutGrid, List, Plus } from 'lucide-react'
import type { Data } from '@/lib/useData'
import type { Habit } from '@/lib/db'
import { countOn, habitProgress, streak, tapHabit } from '@/lib/logic'
import { addDays, today, WEEKDAYS_SHORT, weekday } from '@/lib/date'
import { colorVar, tint } from '@/lib/colors'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { EmojiTile, EmptyState, ProgressRing } from '@/components/common'
import { HabitSheet } from './HabitSheet'
import { cn } from '@/lib/utils'

type View = 'cards' | 'rows'

export function Habits({ data }: { data: Data }) {
  const [view, setView] = useState<View>(() => (localStorage.getItem('habitView') as View) || 'cards')
  const [editing, setEditing] = useState<Habit | undefined>()
  const [open, setOpen] = useState(false)
  const date = today()

  const toggleView = () => {
    const v = view === 'cards' ? 'rows' : 'cards'
    setView(v)
    localStorage.setItem('habitView', v)
  }
  const openEditor = (h?: Habit) => {
    setEditing(h)
    setOpen(true)
  }

  const items = data.habits.map((h) => ({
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
          <NavIcon onClick={toggleView} aria-label="Змінити вигляд">
            {view === 'cards' ? <List /> : <LayoutGrid />}
          </NavIcon>
          <NavIcon onClick={() => openEditor()} aria-label="Додати звичку">
            <Plus />
          </NavIcon>
        </>
      }
    >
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

      <HabitSheet open={open} onOpenChange={setOpen} habit={editing} />
    </Page>
  )
}

interface ItemProps {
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

function HabitCard({ h, p, s, data, onTap, onEdit }: ItemProps) {
  return (
    <div onClick={onEdit} className="bg-surface flex cursor-pointer flex-col gap-3 rounded-2xl p-3.5 transition-transform select-none active:scale-[0.97]">
      <div className="flex items-start justify-between">
        <EmojiTile emoji={h.emoji} color={h.color} size={40} />
        <RingButton h={h} p={p} onTap={onTap} size={44} />
      </div>
      <div>
        <div className="line-clamp-2 text-callout leading-tight font-semibold">{h.name}</div>
        <div className="text-label-2 mt-0.5 text-caption">{kindLabel(h)}</div>
      </div>
      <div className="flex flex-col gap-2">
        <StreakBadge s={s} />
        <WeekDots h={h} data={data} />
      </div>
    </div>
  )
}

function HabitRow({ h, p, s, data, onTap, onEdit }: ItemProps) {
  return (
    <Row onClick={onEdit} inset={62} className="py-2.5">
      <EmojiTile emoji={h.emoji} color={h.color} size={34} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{h.name}</div>
        <div className="mt-1 flex items-center gap-3">
          <StreakBadge s={s} />
          <WeekDots h={h} data={data} />
        </div>
      </div>
      <RingButton h={h} p={p} onTap={onTap} size={40} />
    </Row>
  )
}
