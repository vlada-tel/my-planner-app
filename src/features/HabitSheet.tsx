// Шторка створення/редагування звички
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { db, COLORS, type Habit, type HabitKind } from '@/lib/db'
import { deleteHabit } from '@/lib/logic'
import { today } from '@/lib/date'
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/tabs'
import { Chips, ColorPicker, DURATIONS, Field, formatDurChip } from '@/components/common'

const empty = { name: '', emoji: '✨', color: COLORS[2], kind: 'daily' as HabitKind, target: 1, duration: 10 }

export function HabitSheet({ open, onOpenChange, habit }: { open: boolean; onOpenChange: (o: boolean) => void; habit?: Habit }) {
  const [f, setF] = useState(empty)
  useEffect(() => {
    if (open) setF(habit ? { ...habit } : empty)
  }, [open, habit])

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  async function save() {
    if (!f.name.trim()) return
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
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{habit ? 'Редагувати звичку' : 'Нова звичка'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <div className="flex gap-2">
            <Input className="w-14 text-center text-xl" value={f.emoji} onChange={(e) => set('emoji', e.target.value)} maxLength={4} />
            <Input placeholder="Назва, напр. Догляд за обличчям" value={f.name} onChange={(e) => set('name', e.target.value)} />
          </div>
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
          </Field>
          {f.kind !== 'daily' && (
            <Field label={f.kind === 'perDay' ? 'Разів на день' : 'Разів на тиждень'}>
              <Chips value={f.target} options={f.kind === 'perDay' ? [2, 3, 4, 5, 6, 8] : [1, 2, 3, 4, 5, 6]} onChange={(v) => set('target', v)} />
            </Field>
          )}
          <Field label="Скільки часу займає">
            <Chips value={f.duration} options={DURATIONS} onChange={(v) => set('duration', v)} format={formatDurChip} />
          </Field>
          <Field label="Колір">
            <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
          </Field>
        </SheetBody>
        <div className="flex gap-2">
          {habit && (
            <Button variant="outline" size="lg" onClick={remove} aria-label="Видалити">
              <Trash2 className="text-destructive" />
            </Button>
          )}
          <Button size="lg" className="flex-1" onClick={save} disabled={!f.name.trim()}>
            Зберегти
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
