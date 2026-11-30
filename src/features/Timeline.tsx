// Таб «День» (як Structured): вертикальна стрічка, вільні проміжки з підказками, блоки-шаблони
import { Fragment, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, LayoutTemplate, Plus, Trash2 } from 'lucide-react'
import type { Data } from '@/lib/useData'
import type { Habit, Task } from '@/lib/db'
import { deleteGroup, doneKey, habitProgress, tasksForDate, toggleTask } from '@/lib/logic'
import { addDays, formatDuration, formatLong, minToTime, nowMin, today, weekday, weekStart, WEEKDAYS_SHORT, fromDateStr, type DateStr } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { CheckCircle, EmptyState } from '@/components/common'
import { TaskSheet, type TaskDraft } from './TaskSheet'
import { TemplatesSheet } from './Templates'
import { cn } from '@/lib/utils'

/** Блок = або одна задача, або кілька задач з одного шаблону */
type Block = { groupId?: string; groupName?: string; tasks: Task[] }

function buildBlocks(tasks: Task[]): Block[] {
  const out: Block[] = []
  for (const t of tasks) {
    const last = out[out.length - 1]
    if (t.groupId && last?.groupId === t.groupId) last.tasks.push(t)
    else out.push({ groupId: t.groupId, groupName: t.groupName, tasks: [t] })
  }
  return out
}

const blockEnd = (b: Block) => Math.max(...b.tasks.map((t) => t.start + t.duration))

/** Прикольні підписи для вільного часу */
function gapText(min: number) {
  const d = formatDuration(min)
  if (min <= 15) return `${d} — якраз на каву ☕️`
  if (min <= 30) return `${d} вільно. Встигнеш щось дрібне`
  if (min <= 60) return `${d} вільно. Як використаєш?`
  if (min <= 120) return `Цілих ${d} свободи 🕊️`
  return `${d} нічим не зайнято. Не проґав 😏`
}

export function Timeline({ data }: { data: Data }) {
  const [date, setDate] = useState<DateStr>(today())
  const [sheet, setSheet] = useState(false)
  const [draft, setDraft] = useState<TaskDraft>({})
  const [tplOpen, setTplOpen] = useState(false)

  const dayTasks = useMemo(() => tasksForDate(data.tasks, date), [data.tasks, date])
  const blocks = useMemo(() => buildBlocks(dayTasks), [dayTasks])
  const isToday = date === today()
  const now = nowMin()

  // Звички, які ще не виконані в цей день і не стоять у розкладі — кандидати для підказок
  const scheduledHabits = new Set(dayTasks.map((t) => t.habitId).filter(Boolean))
  const openHabits = data.habits.filter((h) => !habitProgress(h, data.idx, date).complete && !scheduledHabits.has(h.id))

  const suggest = (gap: number): Habit[] =>
    openHabits
      .filter((h) => h.duration <= gap)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 2)

  const openTask = (d: TaskDraft) => {
    setDraft(d)
    setSheet(true)
  }

  const lastEnd = blocks.length ? Math.max(...blocks.map(blockEnd)) : null
  const nextStart = lastEnd ?? (isToday ? Math.ceil(now / 15) * 15 : 540)

  // Куди вставити лінію «зараз»: перед першим блоком, який починається пізніше
  const nowIndex = isToday ? blocks.findIndex((b) => b.tasks[0].start > now) : -2

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{isToday ? 'Сьогодні' : formatLong(date).split(',')[0]}</h1>
            <p className="text-muted-foreground text-sm">{formatLong(date)}</p>
          </div>
          {!isToday && (
            <Button variant="outline" size="sm" onClick={() => setDate(today())}>
              Сьогодні
            </Button>
          )}
        </div>
        <WeekStrip date={date} onPick={setDate} />
      </header>

      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => openTask({ start: nextStart })}>
          <Plus /> Подія
        </Button>
        <Button variant="outline" className="flex-1" onClick={() => setTplOpen(true)}>
          <LayoutTemplate /> Шаблон
        </Button>
      </div>

      {!blocks.length && <EmptyState emoji="🗓️" title="День порожній" text="Додай подію або кинь сюди шаблон-блок" />}

      <div className="flex flex-col">
        {blocks.map((b, i) => {
          const prevEnd = i > 0 ? Math.max(...blocks.slice(0, i).map(blockEnd)) : null
          const gap = prevEnd !== null ? b.tasks[0].start - prevEnd : 0
          return (
            <Fragment key={b.groupId ?? b.tasks[0].id}>
              {nowIndex === i && <NowLine />}
              {gap >= 10 && prevEnd !== null && (
                <Gap
                  minutes={gap}
                  habits={suggest(gap)}
                  onPick={(h) => openTask({ start: prevEnd, habit: h })}
                  onAdd={() => openTask({ start: prevEnd })}
                />
              )}
              {b.groupId ? (
                <GroupBlock block={b} date={date} data={data} onEdit={(t) => openTask({ task: t })} />
              ) : (
                <TaskRow task={b.tasks[0]} date={date} data={data} onEdit={() => openTask({ task: b.tasks[0] })} />
              )}
            </Fragment>
          )
        })}
        {isToday && blocks.length > 0 && nowIndex === -1 && <NowLine />}
      </div>

      <TaskSheet open={sheet} onOpenChange={setSheet} draft={draft} date={date} habits={data.habits} />
      <TemplatesSheet open={tplOpen} onOpenChange={setTplOpen} templates={data.templates} habits={data.habits} date={date} defaultStart={nextStart} />
    </div>
  )
}

function WeekStrip({ date, onPick }: { date: DateStr; onPick: (d: DateStr) => void }) {
  const ws = weekStart(date)
  const t = today()
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => onPick(addDays(date, -7))} aria-label="Попередній тиждень">
        <ChevronLeft />
      </Button>
      <div className="grid flex-1 grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i)
          const sel = d === date
          return (
            <button
              key={d}
              onClick={() => onPick(d)}
              className={cn('flex flex-col items-center rounded-lg py-1.5 transition-colors', sel ? 'bg-primary text-primary-foreground' : d === t ? 'bg-muted' : '')}
            >
              <span className={cn('text-[11px]', !sel && 'text-muted-foreground')}>{WEEKDAYS_SHORT[weekday(d)]}</span>
              <span className="text-base font-semibold tabular-nums">{fromDateStr(d).getDate()}</span>
            </button>
          )
        })}
      </div>
      <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => onPick(addDays(date, 7))} aria-label="Наступний тиждень">
        <ChevronRight />
      </Button>
    </div>
  )
}

function NowLine() {
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="w-12 text-right text-xs font-semibold text-red-500 tabular-nums">{minToTime(nowMin())}</span>
      <div className="size-2 rounded-full bg-red-500" />
      <div className="h-px flex-1 bg-red-500" />
    </div>
  )
}

function TaskRow({ task, date, data, onEdit, inGroup }: { task: Task; date: DateStr; data: Data; onEdit: () => void; inGroup?: boolean }) {
  const done = data.doneSet.has(doneKey(task.id, date))
  // Висота «капсули» залежить від тривалості, як у Structured
  const h = Math.min(140, Math.max(48, task.duration * 1.1))
  return (
    <div className="flex items-stretch gap-3 py-1">
      <div className="text-muted-foreground w-12 shrink-0 pt-1 text-right text-xs tabular-nums">{minToTime(task.start)}</div>
      <div
        className="grid w-11 shrink-0 place-items-center rounded-full text-xl transition-opacity"
        style={{ height: h, background: task.color, opacity: done ? 0.45 : 1 }}
      >
        {task.emoji}
      </div>
      <button onClick={onEdit} className="flex min-w-0 flex-1 flex-col justify-center text-left">
        <span className="text-muted-foreground text-xs tabular-nums">
          {minToTime(task.start)}–{minToTime(task.start + task.duration)} · {formatDuration(task.duration)}
          {task.repeat.length > 0 && ' · 🔁'}
          {task.habitId && ' · 🔥'}
        </span>
        <span className={cn('truncate font-semibold', done && 'text-muted-foreground line-through')}>{task.title}</span>
      </button>
      <div className={cn('flex items-center', inGroup && 'pr-1')}>
        <CheckCircle checked={done} color={task.color} onClick={() => toggleTask(task, date, done)} />
      </div>
    </div>
  )
}

function GroupBlock({ block, date, data, onEdit }: { block: Block; date: DateStr; data: Data; onEdit: (t: Task) => void }) {
  const color = block.tasks[0].color
  const doneCount = block.tasks.filter((t) => data.doneSet.has(doneKey(t.id, date))).length
  return (
    <div className="my-1 rounded-2xl border py-1.5 pr-2" style={{ background: `${color}12`, borderColor: `${color}40` }}>
      <div className="flex items-center justify-between pr-1 pb-1 pl-3">
        <span className="text-sm font-semibold">{block.groupName}</span>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs tabular-nums">
            {doneCount}/{block.tasks.length}
          </span>
          <button
            onClick={() => confirm(`Прибрати блок «${block.groupName}» з цього дня?`) && deleteGroup(block.groupId!)}
            className="text-muted-foreground p-1"
            aria-label="Прибрати блок"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {block.tasks.map((t, i) => {
        const prev = block.tasks[i - 1]
        const pause = prev ? t.start - (prev.start + prev.duration) : 0
        return (
          <Fragment key={t.id}>
            {pause > 0 && <div className="text-muted-foreground py-0.5 pl-[7.5rem] text-xs">☕️ перерва {pause} хв</div>}
            <TaskRow task={t} date={date} data={data} onEdit={() => onEdit(t)} inGroup />
          </Fragment>
        )
      })}
    </div>
  )
}

function Gap({ minutes, habits, onPick, onAdd }: { minutes: number; habits: Habit[]; onPick: (h: Habit) => void; onAdd: () => void }) {
  return (
    <div className="flex gap-3 py-2">
      <div className="w-12 shrink-0" />
      <div className="flex w-11 shrink-0 justify-center">
        <div className="border-muted-foreground/30 h-full border-l-2 border-dashed" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <button onClick={onAdd} className="text-muted-foreground text-left text-sm">
          {gapText(minutes)}
        </button>
        {habits.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {habits.map((h) => (
              <button
                key={h.id}
                onClick={() => onPick(h)}
                className="bg-background inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs"
                style={{ borderColor: `${h.color}80` }}
              >
                <Plus className="size-3" /> {h.emoji} {h.name} · {h.duration} хв
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
