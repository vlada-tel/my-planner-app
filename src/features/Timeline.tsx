// Таб «День» (як Structured): вертикальна стрічка, вільні проміжки з підказками, блоки-шаблони
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, LayoutTemplate, Plus, Trash2 } from 'lucide-react'
import { colorVar, tint } from '@/lib/colors'
import { Page, NavIcon } from '@/components/ui/page'
import type { Data } from '@/lib/useData'
import type { Habit, Task } from '@/lib/db'
import { deleteGroup, doneKey, habitProgress, tasksForDate, toggleTask } from '@/lib/logic'
import { addDays, formatDuration, formatLong, minToTime, nowMin, today, weekday, weekStart, WEEKDAYS_SHORT, fromDateStr, type DateStr } from '@/lib/date'
import { CheckCircle, EmptyState } from '@/components/common'
import { ActionSheet } from '@/components/ui/action-sheet'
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
  // Час початку, з якого відкрили шаблони або меню вибору (тап по вільному проміжку)
  const [pickStart, setPickStart] = useState<number | null>(null)
  const [tplStart, setTplStart] = useState<number | null>(null)

  const dayTasks = useMemo(() => tasksForDate(data.tasks, date), [data.tasks, date])
  const blocks = useMemo(() => buildBlocks(dayTasks), [dayTasks])
  // Якщо дивилась на «сьогодні», а настала північ — перемикаємось на новий день самі
  const t0 = today()
  const prevToday = useRef(t0)
  useEffect(() => {
    if (prevToday.current !== t0) {
      setDate((d) => (d === prevToday.current ? t0 : d))
      prevToday.current = t0
    }
  }, [t0])

  // Свайп вліво/вправо по стрічці — наступний/попередній день, як у Календарі
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }),
    onTouchEnd: (e: React.TouchEvent) => {
      if (!touch.current) return
      const dx = e.changedTouches[0].clientX - touch.current.x
      const dy = e.changedTouches[0].clientY - touch.current.y
      touch.current = null
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) setDate((d) => addDays(d, dx < 0 ? 1 : -1))
    },
  }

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
  const openTemplates = (start: number | null) => {
    setTplStart(start)
    setTplOpen(true)
  }
  /** Тап по вільному проміжку: якщо є шаблони — спершу питаємо, що додати */
  const addAt = (start: number) => {
    if (data.templates.length) setPickStart(start)
    else openTask({ start })
  }

  const lastEnd = blocks.length ? Math.max(...blocks.map(blockEnd)) : null
  const nextStart = lastEnd ?? (isToday ? Math.ceil(now / 15) * 15 : 540)

  // Куди вставити лінію «зараз»: перед першим блоком, який починається пізніше
  const nowIndex = isToday ? blocks.findIndex((b) => b.tasks[0].start > now) : -2

  return (
    <Page
      title={isToday ? 'Сьогодні' : formatLong(date).split(',')[0]}
      subtitle={formatLong(date)}
      actions={
        <>
          {!isToday && (
            <button className="bg-btn border-line h-8 rounded-[8px] border px-2.5 text-[13px] font-medium active:opacity-60" onClick={() => setDate(today())}>
              Сьогодні
            </button>
          )}
          <NavIcon onClick={() => openTemplates(null)} aria-label="Шаблони">
            <LayoutTemplate />
          </NavIcon>
          <NavIcon primary onClick={() => openTask({ start: nextStart })} aria-label="Нова подія">
            <Plus />
          </NavIcon>
        </>
      }
      below={<WeekStrip date={date} onPick={setDate} />}
    >

      {!blocks.length && <EmptyState emoji="🗓️" title="День порожній" text="Додай подію або кинь сюди шаблон-блок" />}

      <div className="flex min-h-[50dvh] flex-col" {...swipe}>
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
                  onAdd={() => addAt(prevEnd)}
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

      <TaskSheet open={sheet} onOpenChange={setSheet} draft={draft} date={date} habits={data.habits} goals={data.goals} />
      <TemplatesSheet
        open={tplOpen}
        onOpenChange={setTplOpen}
        templates={data.templates}
        habits={data.habits}
        date={date}
        defaultStart={tplStart ?? nextStart}
      />
      <ActionSheet
        open={pickStart !== null}
        onOpenChange={(o) => !o && setPickStart(null)}
        title={pickStart !== null ? `Додати о ${minToTime(pickStart)}` : undefined}
        actions={[
          { label: 'Дію', onSelect: () => openTask({ start: pickStart! }) },
          { label: 'Шаблон', onSelect: () => openTemplates(pickStart) },
        ]}
      />
    </Page>
  )
}

/** Перемикач днів тижня в шапці: рамка навколо, вибраний день — підсвічений акцентом.
 *  Свайп по стрічці подій гортає дні, а кнопки ‹ › — тижні */
function WeekStrip({ date, onPick }: { date: DateStr; onPick: (d: DateStr) => void }) {
  const ws = weekStart(date)
  const t = today()
  const arrow = 'text-label-2 grid w-6 shrink-0 place-items-center active:opacity-50'
  return (
    <div className="bg-surface border-line flex items-stretch rounded-[8px] border p-[3px]">
      <button className={arrow} onClick={() => onPick(addDays(date, -7))} aria-label="Попередній тиждень">
        <ChevronLeft className="size-4" strokeWidth={2.4} />
      </button>
      <div className="grid flex-1 grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i)
          const sel = d === date
          const isT = d === t
          return (
            <button
              key={d}
              onClick={() => onPick(d)}
              className={cn(
                'flex flex-col items-center rounded-[6px] border py-1 leading-tight transition-colors',
                sel ? 'text-accent border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)]' : 'border-transparent',
              )}
            >
              <span className={cn('text-[11px]', sel || isT ? 'text-accent font-semibold' : 'text-label-2')}>{WEEKDAYS_SHORT[weekday(d)]}</span>
              <span className={cn('text-[16px] tabular-nums', sel || isT ? 'font-semibold' : '', isT && !sel && 'text-accent')}>{fromDateStr(d).getDate()}</span>
            </button>
          )
        })}
      </div>
      <button className={arrow} onClick={() => onPick(addDays(date, 7))} aria-label="Наступний тиждень">
        <ChevronRight className="size-4" strokeWidth={2.4} />
      </button>
    </div>
  )
}

function NowLine() {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <div className="bg-sys-red ml-[60px] size-2 shrink-0 rounded-full" />
      <div className="bg-sys-red h-px flex-1" />
      <span className="text-sys-red text-[12px] font-semibold tabular-nums">{minToTime(nowMin())}</span>
    </div>
  )
}

function TaskRow({ task, date, data, onEdit }: { task: Task; date: DateStr; data: Data; onEdit: () => void }) {
  const done = data.doneSet.has(doneKey(task.id, date))
  // Висота «капсули» залежить від тривалості, як у Structured
  const h = Math.min(140, Math.max(40, task.duration * 1.1))
  return (
    <div className="flex items-stretch gap-3 py-1">
      <div className="text-label-2 w-11 shrink-0 pt-0.5 text-right text-[12px] tabular-nums">{minToTime(task.start)}</div>
      <div
        className="grid w-9 shrink-0 place-items-center rounded-[8px] border text-[18px] transition-colors"
        // напівпрозорий колір події з тонкою рамкою того ж кольору; виконане — блідіше
        style={{ height: h, background: tint(task.color, done ? 8 : 18), borderColor: tint(task.color, done ? 20 : 40) }}
      >
        <span className={cn('transition-opacity', done && 'opacity-50')}>{task.emoji}</span>
      </div>
      <button onClick={onEdit} className="flex min-w-0 flex-1 flex-col justify-center text-left active:opacity-60">
        <span className={cn('truncate text-[15px] font-semibold', done && 'text-label-3 line-through')}>{task.title}</span>
        <span className="text-label-2 text-[12px] tabular-nums">
          {minToTime(task.start)}–{minToTime(task.start + task.duration)} · {formatDuration(task.duration)}
          {task.repeat.length > 0 && ' · 🔁'}
          {task.habitId && ' · звичка'}
        </span>
      </button>
      <div className="flex items-center">
        <CheckCircle checked={done} color={task.color} onClick={() => toggleTask(task, date, done)} />
      </div>
    </div>
  )
}

function GroupBlock({ block, date, data, onEdit }: { block: Block; date: DateStr; data: Data; onEdit: (t: Task) => void }) {
  const color = block.tasks[0].color
  const doneCount = block.tasks.filter((t) => data.doneSet.has(doneKey(t.id, date))).length
  return (
    <div className="my-1.5 rounded-[8px] border py-2 pr-3" style={{ background: tint(color, 8), borderColor: tint(color, 45) }}>
      <div className="flex items-center justify-between pb-1 pl-3">
        <span className="text-[14px] font-semibold" style={{ color: colorVar(color) }}>
          {block.groupName}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-label-2 text-[12px] tabular-nums">
            {doneCount}/{block.tasks.length}
          </span>
          <button
            onClick={() => confirm(`Прибрати блок «${block.groupName}» з цього дня?`) && deleteGroup(block.groupId!)}
            className="text-label-3 p-1 active:opacity-50"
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
            {pause > 0 && <div className="text-label-2 py-0.5 pl-[6.5rem] text-[12px]">☕️ перерва {pause} хв</div>}
            <TaskRow task={t} date={date} data={data} onEdit={() => onEdit(t)} />
          </Fragment>
        )
      })}
    </div>
  )
}

function Gap({ minutes, habits, onPick, onAdd }: { minutes: number; habits: Habit[]; onPick: (h: Habit) => void; onAdd: () => void }) {
  return (
    <div className="flex gap-3 py-2">
      <div className="w-11 shrink-0" />
      {/* вільний проміжок — пунктирна рамка, як у макеті */}
      <div className="border-line flex min-w-0 flex-1 flex-col gap-2 rounded-[8px] border border-dashed p-3">
        <button onClick={onAdd} className="text-label-2 text-left text-[13px] active:opacity-50">
          {gapText(minutes)}
        </button>
        {habits.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {habits.map((h) => (
              <button
                key={h.id}
                onClick={() => onPick(h)}
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border px-2 text-[12px] font-medium active:opacity-60"
                style={{ background: tint(h.color, 12), borderColor: tint(h.color, 50), color: colorVar(h.color) }}
              >
                <Plus className="size-3" strokeWidth={2.6} /> {h.emoji} {h.name} · {h.duration} хв
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
