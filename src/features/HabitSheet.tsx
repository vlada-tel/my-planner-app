// Шторка створення/редагування звички — форма як «Нова подія» в макеті F
import { useEffect, useState } from 'react'
import { db, type Goal, type Habit, type HabitKind } from '@/lib/db'
import { GoalPicker } from './Goals'
import { deleteHabit } from '@/lib/logic'
import { today } from '@/lib/date'
import { CloseButton, Sheet, SheetBar, SheetBody, SheetFooter } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/tabs'
import { Chips, ColorPicker, DurationStepper, EmojiInput, Field } from '@/components/common'

const empty = { name: '', emoji: '✨', color: 'green', kind: 'daily' as HabitKind, target: 1, duration: 10, goalIds: [] as number[] }

export function HabitSheet({
  open,
  onOpenChange,
  habit,
  goals,
  presetGoal,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  habit?: Habit
  goals: Goal[]
  presetGoal?: number
}) {
  const [f, setF] = useState(empty)
  useEffect(() => {
    if (open) setF(habit ? { ...habit, goalIds: habit.goalIds ?? [] } : { ...empty, goalIds: presetGoal ? [presetGoal] : [] })
  }, [open, habit, presetGoal])

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  // Звичку не можна зберегти без назви і хоча б однієї цілі
  const valid = !!f.name.trim() && f.goalIds.length > 0

  async function save() {
    if (!valid) return
    const data = { ...f, name: f.name.trim(), target: f.kind === 'daily' ? 1 : Math.max(1, f.target) }
    if (habit) await db.habits.update(habit.id, data)
    else await db.habits.add({ ...data, order: Date.now(), createdAt: today() } as Habit)
    onOpenChange(false)
  }

  async function remove() {
    if (!habit || !confirm(`Видалити «${habit.name}» разом з усією історією?`)) return
    await deleteHabit(habit.id)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetBar title={habit ? 'Звичка' : 'Нова звичка'} right={<CloseButton onClick={() => onOpenChange(false)} />} />
      <SheetBody>
        <Field label="Назва">
          <div className="flex gap-2">
            <EmojiInput value={f.emoji} color={f.color} onChange={(v) => set('emoji', v)} />
            <Input placeholder="Напр. Вправи для стоп" value={f.name} onChange={(e) => set('name', e.target.value)} />
          </div>
        </Field>

        <Field label="На які цілі працює" hint={f.goalIds.length ? undefined : 'Обери хоча б одну ціль, без цього звичку не зберегти'}>
          <GoalPicker goals={goals} value={f.goalIds} onChange={(v) => set('goalIds', v)} />
        </Field>

        <Field label="Як часто">
          <Segmented
            value={f.kind}
            onChange={(v) => set('kind', v)}
            options={[
              { value: 'daily', label: 'Щодня' },
              { value: 'perDay', label: 'N на день' },
              { value: 'perWeek', label: 'N на тиждень' },
            ]}
          />
          {f.kind !== 'daily' && (
            <Chips value={f.target} options={f.kind === 'perDay' ? [2, 3, 4, 5, 6, 8] : [1, 2, 3, 4, 5, 6]} onChange={(v) => set('target', v)} format={(v) => `${v}×`} />
          )}
        </Field>

        <Field label="Скільки часу займає" hint="Вільні проміжки в розкладі підкажуть звички, які туди влазять">
          <DurationStepper value={f.duration} onChange={(v) => set('duration', v)} quick={[1, 5, 10, 15, 30]} />
        </Field>

        <Field label="Колір">
          <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
        </Field>

        {habit && (
          <button type="button" onClick={remove} className="text-sys-red border-line h-10 rounded-[8px] border text-[14px] font-semibold active:opacity-60">
            Видалити звичку
          </button>
        )}
      </SheetBody>
      <SheetFooter onCancel={() => onOpenChange(false)} onSubmit={save} disabled={!valid} submitLabel={habit ? 'Зберегти' : 'Додати звичку'} />
    </Sheet>
  )
}
