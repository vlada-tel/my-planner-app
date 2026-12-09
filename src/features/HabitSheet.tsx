// Шторка створення/редагування звички — форма як у Налаштуваннях iOS
import { useEffect, useState } from 'react'
import { db, type Goal, type Habit, type HabitKind } from '@/lib/db'
import { GoalPicker } from './Goals'
import { deleteHabit } from '@/lib/logic'
import { today } from '@/lib/date'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { BareInput } from '@/components/ui/input'
import { Segmented } from '@/components/ui/tabs'
import { Row, Section } from '@/components/ui/list'
import { Chips, ColorPicker, DURATIONS, EmojiInput, formatDurChip } from '@/components/common'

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
      <SheetBar
        left={<BarButton onClick={() => onOpenChange(false)}>Скасувати</BarButton>}
        title={habit ? 'Звичка' : 'Нова звичка'}
        right={
          <BarButton strong onClick={save} disabled={!valid}>
            Зберегти
          </BarButton>
        }
      />
      <SheetBody>
        <Section>
          <Row>
            <EmojiInput value={f.emoji} color={f.color} onChange={(v) => set('emoji', v)} />
            <BareInput placeholder="Назва" value={f.name} onChange={(e) => set('name', e.target.value)} />
          </Row>
        </Section>

        <Section header="На які цілі працює" footer={f.goalIds.length ? undefined : 'Обери хоча б одну ціль, без цього звичку не зберегти'}>
          <GoalPicker goals={goals} value={f.goalIds} onChange={(v) => set('goalIds', v)} />
        </Section>

        <Section header="Як часто">
          <Row className="py-3">
            <Segmented
              value={f.kind}
              onChange={(v) => set('kind', v)}
              options={[
                { value: 'daily', label: 'Щодня' },
                { value: 'perDay', label: 'N на день' },
                { value: 'perWeek', label: 'N на тиждень' },
              ]}
            />
          </Row>
          {f.kind !== 'daily' && (
            <Row className="flex-col items-start gap-2.5 py-3">
              <span className="text-label-2 text-subhead">{f.kind === 'perDay' ? 'Разів на день' : 'Разів на тиждень'}</span>
              <Chips value={f.target} options={f.kind === 'perDay' ? [2, 3, 4, 5, 6, 8] : [1, 2, 3, 4, 5, 6]} onChange={(v) => set('target', v)} />
            </Row>
          )}
        </Section>

        <Section header="Скільки часу займає" footer="Вільні проміжки в розкладі підкажуть звички, які туди влазять">
          <Row className="py-3">
            <Chips value={f.duration} options={DURATIONS} onChange={(v) => set('duration', v)} format={formatDurChip} />
          </Row>
        </Section>

        <Section header="Колір">
          <Row className="py-4">
            <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
          </Row>
        </Section>

        {habit && (
          <Section>
            <Row onClick={remove} className="text-sys-red justify-center">
              Видалити звичку
            </Row>
          </Section>
        )}
      </SheetBody>
    </Sheet>
  )
}
