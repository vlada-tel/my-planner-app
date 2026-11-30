// Таб «Звички» (як Evoday): картки або рядки, тап = відмітка, вогник = ударний режим
import { useState } from 'react'
import { Flame, LayoutGrid, MoreHorizontal, Plus, Rows3 } from 'lucide-react'
import type { Data } from '@/lib/useData'
import type { Habit } from '@/lib/db'
import { countOn, habitProgress, streak, tapHabit } from '@/lib/logic'
import { addDays, today, WEEKDAYS_SHORT, weekday } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/tabs'
import { EmptyState } from '@/components/common'
import { HabitSheet } from './HabitSheet'
import { cn } from '@/lib/utils'

type View = 'cards' | 'rows'

export function Habits({ data }: { data: Data }) {
  const [view, setView] = useState<View>(() => (localStorage.getItem('habitView') as View) || 'cards')
  const [editing, setEditing] = useState<Habit | undefined>()
  const [open, setOpen] = useState(false)
  const date = today()

  const changeView = (v: View) => {
    setView(v)
    localStorage.setItem('habitView', v)
  }
  const openEditor = (h?: Habit) => {
    setEditing(h)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Звички</h1>
        <div className="flex items-center gap-2">
          <Segmented
            className="w-24"
            value={view}
            onChange={changeView}
            options={[
              { value: 'cards', label: <LayoutGrid className="size-4" /> },
              { value: 'rows', label: <Rows3 className="size-4" /> },
            ]}
          />
          <Button size="icon" onClick={() => openEditor()} aria-label="Додати звичку">
            <Plus />
          </Button>
        </div>
      </header>

      {!data.habits.length && <EmptyState emoji="🌱" title="Ще жодної звички" text="Тисни «+» і додай першу. Наприклад, вправи для стоп на 10 хв" />}

      <div className={cn(view === 'cards' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2')}>
        {data.habits.map((h) => {
          const p = habitProgress(h, data.idx, date)
          const s = streak(h, data.idx, date)
          const props = { h, p, s, data, onTap: () => tapHabit(h, data.idx, date, data.tasks, data.doneSet), onEdit: () => openEditor(h) }
          return view === 'cards' ? <HabitCard key={h.id} {...props} /> : <HabitRow key={h.id} {...props} />
        })}
      </div>

      <HabitSheet open={open} onOpenChange={setOpen} habit={editing} />
    </div>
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
  if (h.kind === 'daily') return 'щодня'
  if (h.kind === 'perDay') return `${h.target}× на день`
  return `${h.target}× на тиждень`
}

function StreakBadge({ s, active }: { s: ItemProps['s']; active: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-sm font-semibold tabular-nums', s.value ? (active ? 'text-orange-500' : 'text-orange-400/70') : 'text-muted-foreground/50')}>
      <Flame className={cn('size-4', s.value && 'fill-current')} />
      {s.value}
      <span className="text-xs font-medium">{s.unit}</span>
    </span>
  )
}

/** Останні 7 днів крапочками */
function WeekDots({ h, data }: { h: Habit; data: Data }) {
  const target = h.kind === 'perDay' ? h.target : 1
  return (
    <div className="flex gap-1">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(today(), i - 6)
        const n = countOn(data.idx, h.id, d)
        return (
          <div key={d} className="flex flex-col items-center gap-0.5">
            <div className="size-3.5 rounded-[4px] bg-muted" style={n ? { background: h.color, opacity: Math.max(0.35, Math.min(1, n / target)) } : undefined} />
            <span className="text-muted-foreground text-[9px]">{WEEKDAYS_SHORT[weekday(d)].slice(0, 1)}</span>
          </div>
        )
      })}
    </div>
  )
}

function HabitCard({ h, p, s, data, onTap, onEdit }: ItemProps) {
  return (
    <div
      onClick={onTap}
      className="bg-card relative flex cursor-pointer flex-col gap-3 overflow-hidden rounded-xl border p-3 shadow-xs transition-transform select-none active:scale-[0.97]"
    >
      {/* фон-заливка прогресу */}
      <div className="absolute inset-y-0 left-0 opacity-15 transition-all" style={{ width: `${(Math.min(p.done, p.target) / p.target) * 100}%`, background: h.color }} />
      <div className="relative flex items-start justify-between">
        <span className="text-3xl leading-none">{h.emoji}</span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit()
          }}
          className="text-muted-foreground -m-1 rounded-full p-1"
          aria-label="Налаштування звички"
        >
          <MoreHorizontal className="size-5" />
        </button>
      </div>
      <div className="relative">
        <div className="line-clamp-2 leading-tight font-semibold">{h.name}</div>
        <div className="text-muted-foreground mt-0.5 text-xs">
          {kindLabel(h)} · {h.duration === 1 ? '1 хв' : `${h.duration} хв`}
        </div>
      </div>
      <div className="relative flex items-center justify-between">
        <StreakBadge s={s} active={p.complete} />
        <span className={cn('text-sm font-semibold tabular-nums', p.complete && 'text-green-600')}>
          {p.complete ? '✓' : `${p.done}/${p.target}`}
        </span>
      </div>
      <div className="relative">
        <WeekDots h={h} data={data} />
      </div>
    </div>
  )
}

function HabitRow({ h, p, s, data, onTap, onEdit }: ItemProps) {
  return (
    <div className="bg-card flex items-center gap-3 rounded-xl border p-3 shadow-xs select-none">
      <button onClick={onEdit} className="text-2xl leading-none" aria-label="Налаштування звички">
        {h.emoji}
      </button>
      <div className="min-w-0 flex-1" onClick={onEdit}>
        <div className="truncate font-semibold">{h.name}</div>
        <div className="mt-1 flex items-center gap-3">
          <StreakBadge s={s} active={p.complete} />
          <WeekDots h={h} data={data} />
        </div>
      </div>
      <button
        onClick={onTap}
        className="grid size-11 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold tabular-nums transition-all active:scale-90"
        style={{ borderColor: h.color, background: p.complete ? h.color : 'transparent', color: p.complete ? 'white' : undefined }}
      >
        {p.complete ? '✓' : `${p.done}/${p.target}`}
      </button>
    </div>
  )
}
