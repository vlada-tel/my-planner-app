// Таб «Огляд» — за мотивами «Екранного часу» на iOS:
// перемикач День/Тиждень, велика цифра, порівняння і стовпчиковий графік
import { useRef, useState } from 'react'
import { Flame, Settings, TrendingDown, TrendingUp } from 'lucide-react'
import type { Data } from '@/lib/useData'
import { exportAll, importAll } from '@/lib/db'
import { dayScore, doneKey, habitProgress, hourlyBars, streak, tasksForDate, weekScore, weeklyBars } from '@/lib/logic'
import { addDays, formatShort, minToTime, today, weekday, WEEKDAYS_SHORT } from '@/lib/date'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Segmented } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

type Mode = 'day' | 'week'
const TASK_COLOR = '#3b82f6'
const HABIT_COLOR = '#fb923c'

export function Dashboard({ data }: { data: Data }) {
  const [mode, setMode] = useState<Mode>('day')
  const [settings, setSettings] = useState(false)
  const t = today()

  const cur = mode === 'day' ? dayScore(data, data.idx, data.doneSet, t) : weekScore(data, data.idx, data.doneSet, t)
  // Чесне порівняння: тиждень — з тим самим відрізком минулого тижня (Пн…той самий день)
  const prev = mode === 'day' ? dayScore(data, data.idx, data.doneSet, addDays(t, -1)) : weekScore(data, data.idx, data.doneSet, addDays(t, -7))
  const delta = cur.pct !== null && prev.pct !== null ? cur.pct - prev.pct : null

  const todo = [
    ...tasksForDate(data.tasks, t)
      .filter((x) => !data.doneSet.has(doneKey(x.id, t)))
      .map((x) => ({ key: `t${x.id}`, emoji: x.emoji, title: x.title, meta: minToTime(x.start) })),
    ...data.habits
      .filter((h) => !habitProgress(h, data.idx, t).complete)
      .map((h) => {
        const p = habitProgress(h, data.idx, t)
        return { key: `h${h.id}`, emoji: h.emoji, title: h.name, meta: `${p.done}/${p.target}${h.kind === 'perWeek' ? ' за тиждень' : ''}` }
      }),
  ]

  const streaks = data.habits
    .map((h) => ({ h, s: streak(h, data.idx, t) }))
    .filter((x) => x.s.value > 0)
    .sort((a, b) => b.s.value - a.s.value)
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Огляд</h1>
        <Button variant="ghost" size="icon" onClick={() => setSettings(true)} aria-label="Дані й бекап">
          <Settings />
        </Button>
      </header>

      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'day', label: 'День' },
          { value: 'week', label: 'Тиждень' },
        ]}
      />

      <Card>
        <CardHeader>
          <span className="text-muted-foreground text-sm">{mode === 'day' ? 'Виконано сьогодні' : 'Середнє за тиждень'}</span>
          <div className="flex items-end justify-between gap-2">
            <span className="text-4xl font-bold tracking-tight tabular-nums">{cur.pct === null ? '—' : `${cur.pct}%`}</span>
            {delta !== null && (
              <span className={cn('mb-1 inline-flex items-center gap-1 text-sm font-medium', delta >= 0 ? 'text-green-600' : 'text-red-500')}>
                {delta >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                {delta > 0 ? '+' : ''}
                {delta}% від {mode === 'day' ? 'учора' : 'минулого тижня'}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>{mode === 'day' ? <DayChart data={data} /> : <WeekChart data={data} />}</CardContent>
        <CardContent className="text-muted-foreground flex gap-4 text-xs">
          <Legend color={TASK_COLOR} label="Задачі" />
          <Legend color={HABIT_COLOR} label="Звички" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ще не зроблено сьогодні</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5">
          {!todo.length && <p className="text-muted-foreground text-sm">Все закрито. Можна йти чілити 🎉</p>}
          {todo.slice(0, 6).map((x) => (
            <div key={x.key} className="flex items-center gap-3 text-sm">
              <span className="text-lg">{x.emoji}</span>
              <span className="flex-1 truncate">{x.title}</span>
              <span className="text-muted-foreground tabular-nums">{x.meta}</span>
            </div>
          ))}
          {todo.length > 6 && <p className="text-muted-foreground text-xs">і ще {todo.length - 6}</p>}
        </CardContent>
      </Card>

      {streaks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Вогники</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {streaks.map(({ h, s }) => (
              <div key={h.id} className="flex items-center gap-3 text-sm">
                <span className="text-lg">{h.emoji}</span>
                <span className="flex-1 truncate">{h.name}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-orange-500 tabular-nums">
                  <Flame className="size-4 fill-current" />
                  {s.value} {s.unit}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <DataSheet open={settings} onOpenChange={setSettings} />
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

/** Стовпчик із двох кольорових частин (як категорії в Екранному часі) */
function StackBar({ tasks, habits, max }: { tasks: number; habits: number; max: number }) {
  const h = (n: number) => `${(n / max) * 100}%`
  return (
    <div className="bg-muted/60 flex h-full w-full flex-col justify-end overflow-hidden rounded-[3px]">
      <div style={{ height: h(habits), background: HABIT_COLOR }} />
      <div style={{ height: h(tasks), background: TASK_COLOR }} />
    </div>
  )
}

function DayChart({ data }: { data: Data }) {
  const bars = hourlyBars(data, today())
  const max = Math.max(2, ...bars.map((b) => b.tasks + b.habits))
  const hour = new Date().getHours()
  return (
    <div>
      <div className="flex h-28 items-end gap-[2px]">
        {bars.map((b, i) => (
          <div key={i} className={cn('h-full flex-1', i > hour && 'opacity-40')}>
            <StackBar tasks={b.tasks} habits={b.habits} max={max} />
          </div>
        ))}
      </div>
      <div className="text-muted-foreground mt-1 flex justify-between text-[10px] tabular-nums">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>24</span>
      </div>
    </div>
  )
}

function WeekChart({ data }: { data: Data }) {
  const t = today()
  const bars = weeklyBars(data, t)
  const totals = bars.map((b) => b.tasks + b.habits)
  const max = Math.max(2, ...totals)
  const passed = bars.filter((b) => b.date <= t)
  const avg = passed.length ? passed.reduce((s, b) => s + b.tasks + b.habits, 0) / passed.length : 0
  return (
    <div>
      <div className="relative flex h-28 items-end gap-2">
        {/* пунктир середнього, як у Екранному часі */}
        {avg > 0 && (
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-green-500" style={{ bottom: `${(avg / max) * 100}%` }}>
            <span className="absolute -top-4 right-0 text-[10px] font-medium text-green-600">сер. {Math.round(avg)}</span>
          </div>
        )}
        {bars.map((b) => (
          <div key={b.date} className={cn('h-full flex-1', b.date > t && 'opacity-40')}>
            <StackBar tasks={b.tasks} habits={b.habits} max={max} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {bars.map((b) => (
          <span key={b.date} className={cn('text-muted-foreground flex-1 text-center text-[10px]', b.date === t && 'text-foreground font-semibold')}>
            {WEEKDAYS_SHORT[weekday(b.date)]}
          </span>
        ))}
      </div>
      <p className="text-muted-foreground mt-2 text-xs">
        {formatShort(bars[0].date)} – {formatShort(bars[6].date)}
      </p>
    </div>
  )
}

/** Бекап: дані живуть тільки в телефоні, тому раз на якийсь час варто зберігати файл */
function DataSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const file = useRef<HTMLInputElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Дані</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <p className="text-muted-foreground text-sm">
            Усе зберігається тільки на цьому телефоні, без серверів. Час від часу зберігай бекап у Файли або iCloud, щоб нічого не загубити.
          </p>
          <Button size="lg" onClick={exportAll}>
            Зберегти бекап
          </Button>
          <Button size="lg" variant="outline" onClick={() => file.current?.click()}>
            Відновити з бекапу
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f || !confirm('Замінити всі поточні дані даними з файлу?')) return
              await importAll(f)
              onOpenChange(false)
            }}
          />
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
