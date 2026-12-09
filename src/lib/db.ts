// База даних прямо в браузері телефона (IndexedDB) через бібліотеку Dexie.
// 📖 IndexedDB — вбудована в браузер база. Дані не йдуть на жоден сервер,
//    вони живуть тільки на твоєму пристрої. Тому є експорт у файл для бекапу.
import Dexie, { type EntityTable } from 'dexie'
import type { DateStr } from './date'

export type HabitKind = 'daily' | 'perDay' | 'perWeek'

/** Ціль (мета, вектор розвитку). Кожна звичка працює хоча б на одну ціль */
export interface Goal {
  id: number
  name: string
  emoji: string
  color: string
  order: number
}

export interface Habit {
  id: number
  /** на які цілі працює звичка (обов'язково хоча б одна) */
  goalIds: number[]
  name: string
  emoji: string
  color: string
  /** daily — раз на день; perDay — N разів на день; perWeek — N разів на тиждень */
  kind: HabitKind
  target: number
  /** скільки хвилин займає (1 = «просто зробити», без бронювання часу) */
  duration: number
  order: number
  createdAt: DateStr
}

/** Одна відмітка звички. Кількість відміток за день = прогрес */
export interface HabitCheck {
  id: number
  habitId: number
  date: DateStr
  ts: number
  /** якщо відмітка прийшла з таймлайну — id задачі, щоб зняти її разом із задачею */
  taskId?: number
}

/** Подія/задача на таймлайні */
export interface Task {
  id: number
  title: string
  emoji: string
  color: string
  /** дата (для повторюваних — з якої дати починається повтор) */
  date: DateStr
  /** початок у хвилинах від 00:00 */
  start: number
  duration: number
  /** дні тижня повтору (0=Пн…6=Нд). Порожньо — разова подія */
  repeat: number[]
  /** дати, на які повторювану подію видалили */
  skip: DateStr[]
  habitId?: number
  /** задачі з одного шаблону-блоку мають спільний groupId */
  groupId?: string
  groupName?: string
}

export interface TaskDone {
  id: number
  taskId: number
  date: DateStr
  ts: number
}

export interface TemplateItem {
  title: string
  emoji: string
  duration: number
  /** перерва після цього пункту, хв */
  breakAfter: number
  habitId?: number
}

/** Шаблон-блок: «Ранкова рутина» = кілька задач підряд з перервами */
export interface Template {
  id: number
  name: string
  emoji: string
  color: string
  items: TemplateItem[]
}

// У прев'ю — окрема база для кожної гілки, щоб тестові зміни (особливо міграції)
// не зачепили справжні дані: прев'ю і основна апка живуть на одному домені й інакше ділили б базу
const PREVIEW = import.meta.env.VITE_PREVIEW_BRANCH as string | undefined
export const db = new Dexie(PREVIEW ? `planner-preview-${PREVIEW}` : 'planner') as Dexie & {
  habits: EntityTable<Habit, 'id'>
  checks: EntityTable<HabitCheck, 'id'>
  tasks: EntityTable<Task, 'id'>
  done: EntityTable<TaskDone, 'id'>
  templates: EntityTable<Template, 'id'>
  goals: EntityTable<Goal, 'id'>
}

// Схема: перелічені поля — це індекси, по яких можна швидко шукати
db.version(1).stores({
  habits: '++id, order',
  checks: '++id, habitId, date, [habitId+date], taskId',
  tasks: '++id, date, groupId, habitId',
  done: '++id, [taskId+date], date',
  templates: '++id',
})

// Версія 2: додали цілі. 📖 Міграція — оновлення структури бази в уже встановленій апці:
// старим звичкам ставимо порожній список цілей, щоб дані не зламались
db.version(2)
  .stores({ goals: '++id, order' })
  .upgrade((tx) =>
    tx
      .table('habits')
      .toCollection()
      .modify((h) => {
        if (!h.goalIds) h.goalIds = []
      }),
  )

// Просимо браузер не чистити наші дані, коли бракує місця
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {})

export { COLOR_KEYS as COLORS } from './colors'

// ---------- Експорт / імпорт (бекап у файл) ----------

export async function exportAll() {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    habits: await db.habits.toArray(),
    checks: await db.checks.toArray(),
    tasks: await db.tasks.toArray(),
    done: await db.done.toArray(),
    templates: await db.templates.toArray(),
    goals: await db.goals.toArray(),
  }
  const name = `planner-backup-${new Date().toISOString().slice(0, 10)}.json`
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' })

  // На айфоні в апці з домашнього екрана звичайне «завантаження» відкриває файл
  // на весь екран без кнопки назад. Тому відкриваємо системне меню «Поділитися»:
  // там є «Зберегти у Файли», iCloud, AirDrop, Telegram…
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Бекап планера' })
      localStorage.setItem('lastBackup', String(Date.now()))
    } catch {
      /* закрила меню — нічого страшного */
    }
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
  localStorage.setItem('lastBackup', String(Date.now()))
}

/** Скільки днів тому був останній бекап (null — ще жодного) */
export function daysSinceBackup(): number | null {
  const v = Number(localStorage.getItem('lastBackup'))
  return v ? Math.floor((Date.now() - v) / 86400000) : null
}

export async function importAll(file: File) {
  const data = JSON.parse(await file.text())
  await db.transaction('rw', [db.habits, db.checks, db.tasks, db.done, db.templates, db.goals], async () => {
    await Promise.all([db.habits.clear(), db.checks.clear(), db.tasks.clear(), db.done.clear(), db.templates.clear(), db.goals.clear()])
    await db.goals.bulkAdd(data.goals ?? [])
    await db.habits.bulkAdd(data.habits ?? [])
    await db.checks.bulkAdd(data.checks ?? [])
    await db.tasks.bulkAdd(data.tasks ?? [])
    await db.done.bulkAdd(data.done ?? [])
    await db.templates.bulkAdd(data.templates ?? [])
  })
}
