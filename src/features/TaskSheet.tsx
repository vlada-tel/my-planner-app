// Шторка створення/редагування події — форма «Нова подія» з макета F
import { useEffect, useState } from 'react'
import { db, type Goal, type Habit, type Task } from '@/lib/db'
import { deleteTask } from '@/lib/logic'
import { minToTime, timeToMin, type DateStr } from '@/lib/date'
import { CloseButton, Sheet, SheetBar, SheetBody, SheetFooter } from '@/components/ui/sheet'
import { GoalChip } from './Goals'
import { Input } from '@/components/ui/input'
import { ColorPicker, DurationStepper, EmojiInput, Field, WeekdayPicker } from '@/components/common'


export interface TaskDraft {
  task?: Task
  start?: number
  habit?: Habit
}

/** Поле часу: виглядає як звичайне поле, а під ним прихований нативний iOS-пікер */
function TimeField({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <span className="bg-surface border-line relative flex h-11 items-center rounded-[8px] border px-3 text-[16px] tabular-nums">
      {minToTime(value)}
      <input
        type="time"
        value={minToTime(value)}
        onChange={(e) => e.target.value && onChange(timeToMin(e.target.value))}
        className="absolute inset-0 opacity-0"
        aria-label="Час"
      />
    </span>
  )
}

export function TaskSheet({
  open,
  onOpenChange,
  draft,
  date,
  habits,
  goals = [],
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  draft: TaskDraft
  date: DateStr
  habits: Habit[]
  goals?: Goal[]
}) {
  const [f, setF] = useState({ title: '', emoji: '📌', color: 'blue', start: 540, duration: 30, repeat: [] as number[], habitId: undefined as number | undefined })

  useEffect(() => {
    if (!open) return
    const t = draft.task
    const h = draft.habit
    if (t) setF({ title: t.title, emoji: t.emoji, color: t.color, start: t.start, duration: t.duration, repeat: t.repeat, habitId: t.habitId })
    else
      setF({
        title: h?.name ?? '',
        emoji: h?.emoji ?? '📌',
        color: h?.color ?? 'blue',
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
  const linked = habits.find((h) => h.id === f.habitId)
  const linkedGoal = linked?.goalIds?.length ? goals.find((g) => g.id === linked.goalIds![0]) : undefined

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetBar title={draft.task ? 'Подія' : 'Нова подія'} right={<CloseButton onClick={() => onOpenChange(false)} />} />
      <SheetBody>
        <Field label="Назва">
          <div className="flex gap-2">
            <EmojiInput value={f.emoji} color={f.color} onChange={(v) => set('emoji', v)} />
            <Input placeholder="Що робимо?" value={f.title} onChange={(e) => set('title', e.target.value)} />
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Початок">
            <TimeField value={f.start} onChange={(m) => set('start', m)} />
          </Field>
          <Field label="Кінець">
            {/* змінюємо кінець — перераховується тривалість */}
            <TimeField value={f.start + f.duration} onChange={(m) => m > f.start && set('duration', m - f.start)} />
          </Field>
        </div>

        <Field label="Тривалість">
          <DurationStepper value={f.duration} onChange={(v) => set('duration', v)} />
        </Field>

        {habits.length > 0 && (
          <Field label="Зарахувати у звичку" hint="Відмітка події автоматично зарахується у звичку, і навпаки">
            <label className="bg-surface border-line relative flex h-11 items-center gap-2 rounded-[8px] border px-3 text-[15px]">
              {linked ? (
                <>
                  <span>{linked.emoji}</span>
                  <span className="min-w-0 flex-1 truncate">{linked.name}</span>
                  {linkedGoal && <GoalChip goal={linkedGoal} small />}
                </>
              ) : (
                <span className="text-label-2 flex-1">Не зараховувати</span>
              )}
              <select value={f.habitId ?? ''} onChange={(e) => pickHabit(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Звичка">
                <option value="">Не зараховувати</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.emoji} {h.name}
                  </option>
                ))}
              </select>
            </label>
          </Field>
        )}

        <Field label="Повтор" hint="Без вибраних днів подія разова">
          <WeekdayPicker value={f.repeat} onChange={(v) => set('repeat', v)} />
        </Field>

        <Field label="Колір">
          <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
        </Field>

        {draft.task && (
          <div className="flex flex-col gap-2">
            {isRepeat && (
              <button type="button" onClick={() => remove(true)} className="text-sys-red border-line h-10 rounded-[8px] border text-[14px] font-semibold active:opacity-60">
                Прибрати тільки цей день
              </button>
            )}
            <button type="button" onClick={() => remove(false)} className="text-sys-red border-line h-10 rounded-[8px] border text-[14px] font-semibold active:opacity-60">
              {isRepeat ? 'Видалити всі повтори' : 'Видалити подію'}
            </button>
          </div>
        )}
      </SheetBody>
      <SheetFooter onCancel={() => onOpenChange(false)} onSubmit={save} disabled={!f.title.trim()} submitLabel={draft.task ? 'Зберегти' : 'Додати подію'} />
    </Sheet>
  )
}
