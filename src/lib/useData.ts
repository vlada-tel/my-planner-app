// Хук, який «підписується» на базу: коли дані змінюються — екран сам перемальовується.
// 📖 Хук (hook) у React — функція use…, яка дає компоненту доступ до стану чи даних.
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from './db'
import { doneKey, indexChecks } from './logic'

export function useData() {
  const habits = useLiveQuery(() => db.habits.orderBy('order').toArray(), [], [])
  const checks = useLiveQuery(() => db.checks.toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const done = useLiveQuery(() => db.done.toArray(), [], [])
  const templates = useLiveQuery(() => db.templates.toArray(), [], [])
  const goals = useLiveQuery(() => db.goals.orderBy('order').toArray(), [], [])

  const idx = useMemo(() => indexChecks(checks), [checks])
  const doneSet = useMemo(() => new Set(done.map((d) => doneKey(d.taskId, d.date))), [done])

  return { habits, checks, tasks, done, templates, goals, idx, doneSet }
}

export type Data = ReturnType<typeof useData>
