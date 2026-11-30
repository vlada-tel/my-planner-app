// Шторка створення/редагування події на таймлайні
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { db, COLORS, type Habit, type Task } from '@/lib/db'
import { deleteTask } from '@/lib/logic'
import { minToTime, timeToMin, type DateStr } from '@/lib/date'
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Chips, ColorPicker, Field, WeekdayPicker } from '@/components/common'

const TASK_DURATIONS = [1, 10, 15, 20, 30, 45, 60, 90, 120]
const fmt = (m: number) => (m < 60 ? `${m} хв` : m % 60 ? `${Math.floor(m / 60)} год ${m % 60}` : `${m / 60} год`)

export interface TaskDraft {
  task?: Task
  start?: number
  habit?: Habit
}

export function TaskSheet({
  open,
  onOpenChange,
  draft,
  date,
  habits,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  draft: TaskDraft
  date: DateStr
  habits: Habit[]
}) {
  const [f, setF] = useState({ title: '', emoji: '📌', color: COLORS[1], start: 540, duration: 30, repeat: [] as number[], habitId: undefined as number | undefined })

  useEffect(() => {
    if (!open) return
    const t = draft.task
    const h = draft.habit
    if (t) setF({ title: t.title, emoji: t.emoji, color: t.color, start: t.start, duration: t.duration, repeat: t.repeat, habitId: t.habitId })
    else
      setF({
        title: h?.name ?? '',
        emoji: h?.emoji ?? '📌',
        color: h?.color ?? COLORS[1],
        start: draft.start ?? 540,
        duration: h?.duration ?? 30,
        repeat: [],
        habitId: h?.id,
      })
  }, [open, draft])

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  function pickHabit(id: string) {
    const h = habits.find((x) => x.id === Number(id))
    if (!h) return set('habitId', undefined)
    setF((p) => ({ ...p, habitId: h.id, title: p.title || h.name, emoji: h.emoji, color: h.color, duration: h.duration }))
  }

  async function save() {
    if (!f.title.trim()) return
    const data = { ...f, title: f.title.trim() }
    if (draft.task) await db.tasks.update(draft.task.id, data)
    else await db.tasks.add({ ...data, date, skip: [] } as unknown as Task)
    onOpenChange(false)
  }

  async function remove(onlyThisDay: boolean) {
    if (!draft.task) return
    await deleteTask(draft.task, date, onlyThisDay)
    onOpenChange(false)
  }

  const isRepeat = !!draft.task?.repeat.length

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{draft.task ? 'Редагувати' : 'Нова подія'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <div className="flex gap-2">
            <Input className="w-14 text-center text-xl" value={f.emoji} onChange={(e) => set('emoji', e.target.value)} maxLength={4} />
            <Input placeholder="Що робимо?" value={f.title} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Початок">
              <Input type="time" value={minToTime(f.start)} onChange={(e) => e.target.value && set('start', timeToMin(e.target.value))} />
            </Field>
            <Field label="Кінець">
              <Input value={minToTime(f.start + f.duration)} readOnly className="text-muted-foreground" />
            </Field>
          </div>
          <Field label="Тривалість">
            <Chips value={f.duration} options={TASK_DURATIONS} onChange={(v) => set('duration', v)} format={fmt} />
          </Field>
          {habits.length > 0 && (
            <Field label="Зарахувати у звичку">
              <select
                value={f.habitId ?? ''}
                onChange={(e) => pickHabit(e.target.value)}
                className="border-input h-10 rounded-md border bg-transparent px-3 text-base shadow-xs"
              >
                <option value="">— не прив'язувати —</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.emoji} {h.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Повторювати по днях (необов'язково)">
            <WeekdayPicker value={f.repeat} onChange={(v) => set('repeat', v)} />
          </Field>
          <Field label="Колір">
            <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
          </Field>
          {draft.task && isRepeat && (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => remove(true)}>
                Прибрати тільки сьогодні
              </Button>
              <Button variant="outline" className="text-destructive flex-1" onClick={() => remove(false)}>
                Видалити всі
              </Button>
            </div>
          )}
        </SheetBody>
        <div className="flex gap-2">
          {draft.task && !isRepeat && (
            <Button variant="outline" size="lg" onClick={() => remove(false)} aria-label="Видалити">
              <Trash2 className="text-destructive" />
            </Button>
          )}
          <Button size="lg" className="flex-1" onClick={save} disabled={!f.title.trim()}>
            Зберегти
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
