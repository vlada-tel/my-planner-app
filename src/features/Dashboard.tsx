// Таб «Огляд» — за мотивами «Екранного часу» на iOS:
// перемикач День/Тиждень, велика цифра, порівняння і стовпчиковий графік
import { useRef, useState } from 'react'
import { Flame, Settings, TrendingDown, TrendingUp } from 'lucide-react'
import type { Data } from '@/lib/useData'
import { daysSinceBackup, exportAll, importAll } from '@/lib/db'
import { dayScore, doneKey, habitProgress, hourlyBars, streak, tasksForDate, weekScore, weeklyBars } from '@/lib/logic'
import { addDays, formatShort, minToTime, today, weekday, WEEKDAYS_SHORT } from '@/lib/date'
import { Segmented } from '@/components/ui/tabs'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { cn } from '@/lib/utils'

type Mode = 'day' | 'week'
const TASK_COLOR = 'var(--sys-blue)'
const HABIT_COLOR = 'var(--sys-orange)'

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
        return { key: `h${h.id}`, emoji: h.emoji, title: h.name, meta: p.target > 1 ? `${p.done}/${p.target}${h.kind === "perWeek" ? " за тиждень" : ""}` : "" }
      }),
  ]

  const streaks = data.habits
    .map((h) => ({ h, s: streak(h, data.idx, t) }))
    .filter((x) => x.s.value > 0)
    .sort((a, b) => b.s.value - a.s.value)
    .slice(0, 5)

  return (
    <Page
      title="Огляд"
      actions={
        <NavIcon onClick={() => setSettings(true)} aria-label="Дані й бекап">
          <Settings />
        </NavIcon>
      }
    >
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'day', label: 'День' },
          { value: 'week', label: 'Тиждень' },
        ]}
      />

      {/* Головна картка — як «Екранний час» */}
      <div className="bg-surface flex flex-col gap-4 rounded-[10px] p-4">
        <div>
          <div className="text-label-2 text-footnote">{mode === 'day' ? 'Виконано сьогодні' : 'Середнє за тиждень'}</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[34px] leading-[41px] font-bold tracking-tight tabular-nums">{cur.pct === null ? '—' : `${cur.pct}%`}</span>
            {delta !== null && (
              <span className={cn('inline-flex items-center gap-1 text-footnote font-medium', delta >= 0 ? 'text-sys-green' : 'text-sys-red')}>
                {delta >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                {delta > 0 ? '+' : ''}
                {delta}% від {mode === 'day' ? 'учора' : 'мин. тижня'}
              </span>
            )}
          </div>
        </div>
        {mode === 'day' ? <DayChart data={data} /> : <WeekChart data={data} />}
        <div className="text-label-2 flex gap-4 text-caption">
          <Legend color={TASK_COLOR} label="Задачі" />
          <Legend color={HABIT_COLOR} label="Звички" />
        </div>
      </div>

      <Section header="Ще не зроблено сьогодні">
        {!todo.length && <Row className="text-label-2">Все закрито. Можна йти чілити 🎉</Row>}
        {todo.slice(0, 6).map((x) => (
          <Row key={x.key} inset={50}>
            <span className="w-6 text-center text-xl">{x.emoji}</span>
            <span className="flex-1 truncate">{x.title}</span>
            <span className="text-label-2 tabular-nums">{x.meta}</span>
          </Row>
        ))}
        {todo.length > 6 && <Row className="text-label-2 text-subhead">і ще {todo.length - 6}</Row>}
      </Section>

      {streaks.length > 0 && (
        <Section header="Вогники">
          {streaks.map(({ h, s }) => (
            <Row key={h.id} inset={50}>
              <span className="w-6 text-center text-xl">{h.emoji}</span>
              <span className="flex-1 truncate">{h.name}</span>
              <span className="text-sys-orange inline-flex items-center gap-1 font-semibold tabular-nums">
                <Flame className="size-4 fill-current" />
                {s.value} {s.unit}
              </span>
            </Row>
          ))}
        </Section>
      )}

      {/* Нагадування про бекап: дані живуть тільки в телефоні */}
      {(() => {
        const d = daysSinceBackup()
        const hasData = data.habits.length + data.tasks.length > 0
        if (!hasData || (d !== null && d < 7)) return null
        return (
          <Section footer="Дані живуть тільки в цьому телефоні. Бекап займає 5 секунд">
            <Row onClick={exportAll} chevron>
              <span className="text-xl">💾</span>
              <span className="flex-1">{d === null ? 'Бекапу ще не було' : `Останній бекап ${d} дн. тому`}</span>
              <span className="text-accent">Зберегти</span>
            </Row>
          </Section>
        )
      })()}

      <DataSheet open={settings} onOpenChange={setSettings} />
    </Page>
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
    <div className="bg-fill-4 flex h-full w-full flex-col justify-end overflow-hidden rounded-[3px]">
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
      <div className="text-label-2 mt-1 flex justify-between text-[10px] tabular-nums">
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
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sys-green" style={{ bottom: `${(avg / max) * 100}%` }}>
            <span className="absolute -top-4 right-0 text-[10px] font-medium text-sys-green">сер. {Math.round(avg)}</span>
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
          <span key={b.date} className={cn('text-label-2 flex-1 text-center text-[10px]', b.date === t && 'text-label font-semibold')}>
            {WEEKDAYS_SHORT[weekday(b.date)]}
          </span>
        ))}
      </div>
      <p className="text-label-2 mt-2 text-xs">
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
      <SheetBar title="Дані" right={<BarButton strong onClick={() => onOpenChange(false)}>Готово</BarButton>} />
      <SheetBody>
        <Section footer="Усе зберігається тільки на цьому телефоні, без серверів. Час від часу зберігай бекап у Файли або iCloud, щоб нічого не загубити.">
          <Row onClick={exportAll} className="text-accent">
            Зберегти бекап
          </Row>
          <Row onClick={() => file.current?.click()} className="text-accent">
            Відновити з бекапу
          </Row>
        </Section>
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
    </Sheet>
  )
}
