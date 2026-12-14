// Уся «бізнес-логіка» апки: що показувати в який день, як рахувати стріки та статистику.
// Тут нема інтерфейсу, тільки розрахунки, тому це легко перевіряти й міняти.
import { db, type Goal, type Habit, type HabitCheck, type Task, type TaskDone, type Template } from './db'
import { addDays, range, weekday, weekStart, type DateStr } from './date'

// ---------- Таймлайн ----------

/** Чи потрапляє задача в цей день (разова — в свою дату, повторювана — у свої дні тижня) */
export function taskOccursOn(t: Task, date: DateStr): boolean {
  if (!t.repeat.length) return t.date === date
  return t.date <= date && t.repeat.includes(weekday(date)) && !t.skip.includes(date)
}

export function tasksForDate(tasks: Task[], date: DateStr): Task[] {
  return tasks.filter((t) => taskOccursOn(t, date)).sort((a, b) => a.start - b.start || a.duration - b.duration)
}

export const doneKey = (taskId: number, date: DateStr) => `${taskId}|${date}`

/** Відмітити/зняти задачу. Якщо вона прив'язана до звички — звичка відмічається теж */
export async function toggleTask(task: Task, date: DateStr, isDone: boolean) {
  await db.transaction('rw', [db.done, db.checks], async () => {
    if (isDone) {
      await db.done.where({ taskId: task.id, date }).delete()
      if (task.habitId) await db.checks.where({ taskId: task.id, date }).delete()
    } else {
      const ts = Date.now()
      await db.done.add({ taskId: task.id, date, ts } as TaskDone)
      if (task.habitId) await db.checks.add({ habitId: task.habitId, date, ts, taskId: task.id } as HabitCheck)
    }
  })
}

/** Видалити задачу. Для повторюваної можна видалити лише один день */
export async function deleteTask(task: Task, date: DateStr, onlyThisDay: boolean) {
  if (task.repeat.length && onlyThisDay) {
    await db.tasks.update(task.id, { skip: [...task.skip, date] })
    return
  }
  await db.transaction('rw', [db.tasks, db.done, db.checks], async () => {
    await db.tasks.delete(task.id)
    await db.done.where('[taskId+date]').between([task.id, ''], [task.id, '￿']).delete()
    await db.checks.where('taskId').equals(task.id).delete()
  })
}

/** Поставити шаблон-блок на день: створює задачі підряд з перервами, з одним groupId */
export async function applyTemplate(tpl: Template, date: DateStr, start: number) {
  const groupId = crypto.randomUUID()
  let cursor = start
  const tasks = tpl.items.map((it) => {
    const t = {
      title: it.title,
      emoji: it.emoji,
      color: tpl.color,
      date,
      start: cursor,
      duration: it.duration,
      repeat: [],
      skip: [],
      habitId: it.habitId,
      groupId,
      groupName: `${tpl.emoji} ${tpl.name}`,
    } as Omit<Task, 'id'>
    cursor += it.duration + it.breakAfter
    return t
  })
  await db.tasks.bulkAdd(tasks as Task[])
}

export async function deleteGroup(groupId: string) {
  const ids = (await db.tasks.where('groupId').equals(groupId).toArray()).map((t) => t.id)
  await db.transaction('rw', [db.tasks, db.done, db.checks], async () => {
    await db.tasks.bulkDelete(ids)
    for (const id of ids) {
      await db.done.where('[taskId+date]').between([id, ''], [id, '￿']).delete()
      await db.checks.where('taskId').equals(id).delete()
    }
  })
}

// ---------- Звички ----------

export type ChecksIndex = Map<string, number> // `${habitId}|${date}` → кількість відміток

export function indexChecks(checks: HabitCheck[]): ChecksIndex {
  const m: ChecksIndex = new Map()
  for (const c of checks) {
    const k = `${c.habitId}|${c.date}`
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return m
}

export const countOn = (idx: ChecksIndex, habitId: number, date: DateStr) => idx.get(`${habitId}|${date}`) ?? 0

export function countInWeek(idx: ChecksIndex, habitId: number, date: DateStr) {
  const ws = weekStart(date)
  let n = 0
  for (let i = 0; i < 7; i++) n += countOn(idx, habitId, addDays(ws, i))
  return n
}

/** Прогрес звички: скільки зроблено з потрібного (за день або за тиждень) */
export function habitProgress(h: Habit, idx: ChecksIndex, date: DateStr) {
  const done = h.kind === 'perWeek' ? countInWeek(idx, h.id, date) : countOn(idx, h.id, date)
  const target = h.kind === 'daily' ? 1 : h.target
  return { done, target, complete: done >= target }
}

/** Ударний режим 🔥: скільки днів (або тижнів для perWeek) поспіль виконано.
 *  Якщо сьогодні ще не зроблено — стрік не згорає, рахуємо від учора. */
export function streak(h: Habit, idx: ChecksIndex, date: DateStr): { value: number; unit: 'дн' | 'тиж' } {
  if (h.kind === 'perWeek') {
    let ws = weekStart(date)
    if (countInWeek(idx, h.id, ws) < h.target) ws = addDays(ws, -7)
    let n = 0
    while (countInWeek(idx, h.id, ws) >= h.target) {
      n++
      ws = addDays(ws, -7)
    }
    return { value: n, unit: 'тиж' }
  }
  const target = h.kind === 'daily' ? 1 : h.target
  let d = date
  if (countOn(idx, h.id, d) < target) d = addDays(d, -1)
  let n = 0
  while (countOn(idx, h.id, d) >= target) {
    n++
    d = addDays(d, -1)
  }
  return { value: n, unit: 'дн' }
}

/** Тап по звичці: якщо ще не виконана — +1, якщо виконана — скинути.
 *  Зв'язок двобічний: якщо звичка стоїть у таймлайні цього дня,
 *  відмітка закриває найближчу невиконану задачу з нею, а скидання — знімає ці задачі. */
export async function tapHabit(h: Habit, idx: ChecksIndex, date: DateStr, allTasks: Task[], doneSet: Set<string>) {
  const linked = tasksForDate(allTasks, date).filter((t) => t.habitId === h.id)
  const { complete } = habitProgress(h, idx, date)
  const todayCount = countOn(idx, h.id, date)
  const shouldClear = h.kind === 'perWeek' ? todayCount > 0 : complete

  if (shouldClear) {
    await db.transaction('rw', [db.checks, db.done], async () => {
      await db.checks.where({ habitId: h.id, date }).delete()
      for (const t of linked) await db.done.where({ taskId: t.id, date }).delete()
    })
    return
  }

  const nextTask = linked.find((t) => !doneSet.has(doneKey(t.id, date)))
  // toggleTask сам додасть і відмітку задачі, і відмітку звички — без подвійного рахунку
  if (nextTask) await toggleTask(nextTask, date, false)
  else await db.checks.add({ habitId: h.id, date, ts: Date.now() } as HabitCheck)
}

export async function deleteHabit(id: number) {
  await db.transaction('rw', [db.habits, db.checks, db.tasks], async () => {
    await db.habits.delete(id)
    await db.checks.where('habitId').equals(id).delete()
    await db.tasks.where('habitId').equals(id).modify({ habitId: undefined })
  })
}

// ---------- Статистика для «Огляду» ----------

interface AllData {
  habits: Habit[]
  tasks: Task[]
  done: TaskDone[]
  checks: HabitCheck[]
}

/** % виконаного за день: кожна задача = 1, кожна щоденна звичка = 1 (частково, якщо N разів) */
export function dayScore(data: AllData, idx: ChecksIndex, doneSet: Set<string>, date: DateStr) {
  const tasks = tasksForDate(data.tasks, date)
  let total = tasks.length
  let got = tasks.filter((t) => doneSet.has(doneKey(t.id, date))).length
  for (const h of data.habits) {
    if (h.createdAt > date || h.kind === 'perWeek') continue
    const { done, target } = habitProgress(h, idx, date)
    total += 1
    got += Math.min(done, target) / target
  }
  return { total, got, pct: total ? Math.round((got / total) * 100) : null }
}

/** % за тиждень (з понеділка до вказаного дня включно) + тижневі звички */
export function weekScore(data: AllData, idx: ChecksIndex, doneSet: Set<string>, upTo: DateStr) {
  let total = 0
  let got = 0
  for (const d of range(weekStart(upTo), upTo)) {
    const s = dayScore(data, idx, doneSet, d)
    total += s.total
    got += s.got
  }
  for (const h of data.habits) {
    if (h.kind !== 'perWeek' || h.createdAt > upTo) continue
    total += 1
    got += Math.min(countInWeek(idx, h.id, upTo), h.target) / h.target
  }
  return { total, got, pct: total ? Math.round((got / total) * 100) : null }
}

/** Стовпчики: скільки зроблено по годинах дня (задачі й звички окремо) */
export function hourlyBars(data: AllData, date: DateStr) {
  const bars = Array.from({ length: 24 }, () => ({ tasks: 0, habits: 0 }))
  for (const d of data.done) if (d.date === date) bars[new Date(d.ts).getHours()].tasks++
  for (const c of data.checks) if (c.date === date && !c.taskId) bars[new Date(c.ts).getHours()].habits++
  return bars
}

/** Стовпчики по днях тижня */
export function weeklyBars(data: AllData, anyDayOfWeek: DateStr) {
  const days = range(weekStart(anyDayOfWeek), addDays(weekStart(anyDayOfWeek), 6))
  return days.map((d) => ({
    date: d,
    tasks: data.done.filter((x) => x.date === d).length,
    habits: data.checks.filter((c) => c.date === d && !c.taskId).length,
  }))
}

// ---------- Цілі ----------

/** Видалити ціль: прибираємо її зі звичок, самі звички лишаються */
export async function deleteGoal(id: number) {
  await db.transaction('rw', [db.goals, db.habits], async () => {
    await db.goals.delete(id)
    await db.habits.toCollection().modify((h) => {
      h.goalIds = (h.goalIds ?? []).filter((g) => g !== id)
    })
  })
}

export async function addGoal(g: Omit<Goal, 'id' | 'order'>) {
  return (await db.goals.add({ ...g, order: Date.now() } as Goal)) as number
}

// ---------- Історія звички (минулі дні, статистика) ----------

/** Прибрати одну відмітку за день (для «−» у звичках на кілька разів).
 *  Спершу знімаємо ручну відмітку; якщо лишились тільки з таймлайну — знімаємо задачу теж */
export async function removeOneCheck(h: Habit, date: DateStr) {
  const list = await db.checks.where({ habitId: h.id, date }).toArray()
  if (!list.length) return
  const manual = list.filter((c) => !c.taskId).sort((a, b) => b.ts - a.ts)[0]
  if (manual) return db.checks.delete(manual.id)
  const fromTask = list.sort((a, b) => b.ts - a.ts)[0]
  await db.transaction('rw', [db.checks, db.done], async () => {
    await db.checks.delete(fromTask.id)
    await db.done.where({ taskId: fromTask.taskId!, date }).delete()
  })
}

/** Чи виконана звичка в конкретний день (для тижневих — чи була відмітка того дня) */
export function dayDone(h: Habit, idx: ChecksIndex, date: DateStr) {
  const n = countOn(idx, h.id, date)
  return h.kind === 'perDay' ? n >= h.target : n > 0
}

/** Статистика за весь час: поточний і найдовший стрік, % виконання, старт */
export function habitStats(h: Habit, idx: ChecksIndex, date: DateStr) {
  const start = h.createdAt
  const current = streak(h, idx, date)
  let longest = 0
  let run = 0
  let doneUnits = 0
  let totalUnits = 0

  if (h.kind === 'perWeek') {
    for (let ws = weekStart(start); ws <= date; ws = addDays(ws, 7)) {
      totalUnits++
      if (countInWeek(idx, h.id, ws) >= h.target) {
        doneUnits++
        longest = Math.max(longest, ++run)
      } else if (ws !== weekStart(date)) run = 0
    }
  } else {
    for (const d of range(start, date)) {
      totalUnits++
      if (dayDone(h, idx, d)) {
        doneUnits++
        longest = Math.max(longest, ++run)
      } else if (d !== date) run = 0
    }
  }
  return {
    current,
    longest: Math.max(longest, current.value),
    doneUnits,
    totalUnits,
    pct: totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0,
    start,
  }
}

/** Зняти всі відмітки звички за день (разом із задачами таймлайну, що її закривали) */
export async function clearHabitDay(h: Habit, date: DateStr) {
  const list = await db.checks.where({ habitId: h.id, date }).toArray()
  await db.transaction('rw', [db.checks, db.done], async () => {
    await db.checks.bulkDelete(list.map((c) => c.id))
    for (const c of list) if (c.taskId) await db.done.where({ taskId: c.taskId, date }).delete()
  })
}
