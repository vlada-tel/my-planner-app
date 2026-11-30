// Робота з датами. Дату дня зберігаємо рядком 'YYYY-MM-DD' (локальний час),
// а час події — кількістю хвилин від півночі (9:30 → 570). Так простіше рахувати.

export type DateStr = string

export function toDateStr(d: Date): DateStr {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromDateStr(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = () => toDateStr(new Date())

export function addDays(s: DateStr, n: number): DateStr {
  const d = fromDateStr(s)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

/** День тижня: 0 = понеділок … 6 = неділя (в JS неділя = 0, тому зсуваємо) */
export function weekday(s: DateStr): number {
  return (fromDateStr(s).getDay() + 6) % 7
}

/** Понеділок тижня, в який входить дата */
export function weekStart(s: DateStr): DateStr {
  return addDays(s, -weekday(s))
}

export function range(from: DateStr, to: DateStr): DateStr[] {
  const out: DateStr[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']

export function formatLong(s: DateStr): string {
  const txt = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }).format(fromDateStr(s))
  return txt.charAt(0).toUpperCase() + txt.slice(1)
}

export function formatShort(s: DateStr): string {
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short' }).format(fromDateStr(s))
}

export function minToTime(min: number): string {
  const m = ((min % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

export function nowMin(): number {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

/** «1 год 30 хв», «45 хв» */
export function formatDuration(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h && m) return `${h} год ${m} хв`
  if (h) return `${h} год`
  return `${m} хв`
}
