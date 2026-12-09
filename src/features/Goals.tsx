// Цілі: список, редактор і вибір цілей для звички.
// Ціль — це «навіщо»: звички, які на неї працюють, потім дадуть статистику прогресу.
import { useEffect, useState } from 'react'
import { ChevronLeft, Plus } from 'lucide-react'
import { db, type Goal, type Habit } from '@/lib/db'
import { addGoal, deleteGoal } from '@/lib/logic'
import { colorVar, tint } from '@/lib/colors'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { BareInput } from '@/components/ui/input'
import { Row, Section } from '@/components/ui/list'
import { ColorPicker, EmojiInput, EmojiTile, EmptyState } from '@/components/common'
import { cn } from '@/lib/utils'

type Mode = { kind: 'list' } | { kind: 'edit'; goal?: Goal }

export function GoalsSheet({ open, onOpenChange, goals, habits }: { open: boolean; onOpenChange: (o: boolean) => void; goals: Goal[]; habits: Habit[] }) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  useEffect(() => {
    if (open) setMode({ kind: 'list' })
  }, [open])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {mode.kind === 'list' ? (
        <>
          <SheetBar
            left={<BarButton onClick={() => onOpenChange(false)}>Закрити</BarButton>}
            title="Цілі"
            right={
              <BarButton onClick={() => setMode({ kind: 'edit' })} aria-label="Нова ціль">
                <Plus className="size-6" />
              </BarButton>
            }
          />
          <SheetBody>
            {!goals.length && <EmptyState emoji="🎯" title="Цілей ще нема" text="Додай першу, наприклад «Здоров'я» чи «Дизайн-кар'єра». Кожна звичка працюватиме на якусь ціль" />}
            {goals.length > 0 && (
              <Section>
                {goals.map((g) => {
                  const n = habits.filter((h) => h.goalIds?.includes(g.id)).length
                  return (
                    <Row key={g.id} inset={62} onClick={() => setMode({ kind: 'edit', goal: g })} chevron>
                      <EmojiTile emoji={g.emoji} color={g.color} size={34} />
                      <span className="min-w-0 flex-1 truncate font-medium">{g.name}</span>
                      <span className="text-label-2 text-subhead">{n ? `${n} звич.` : 'без звичок'}</span>
                    </Row>
                  )
                })}
              </Section>
            )}
          </SheetBody>
        </>
      ) : (
        <GoalEditor goal={mode.goal} onBack={() => setMode({ kind: 'list' })} />
      )}
    </Sheet>
  )
}

function GoalEditor({ goal, onBack }: { goal?: Goal; onBack: () => void }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [emoji, setEmoji] = useState(goal?.emoji ?? '🎯')
  const [color, setColor] = useState(goal?.color ?? 'indigo')

  async function save() {
    const data = { name: name.trim(), emoji, color }
    if (goal) await db.goals.update(goal.id, data)
    else await addGoal(data)
    onBack()
  }
  async function remove() {
    if (!goal || !confirm(`Видалити ціль «${goal.name}»? Звички лишаться, але зникнуть з цієї цілі`)) return
    await deleteGoal(goal.id)
    onBack()
  }

  return (
    <>
      <SheetBar
        left={
          <BarButton onClick={onBack} className="-ml-2 flex items-center">
            <ChevronLeft className="size-6" strokeWidth={2.4} />
            Цілі
          </BarButton>
        }
        title={goal ? 'Ціль' : 'Нова ціль'}
        right={
          <BarButton strong disabled={!name.trim()} onClick={save}>
            Зберегти
          </BarButton>
        }
      />
      <SheetBody>
        <Section>
          <Row>
            <EmojiInput value={emoji} color={color} onChange={setEmoji} />
            <BareInput placeholder="Напр. Здоров'я і форма" value={name} onChange={(e) => setName(e.target.value)} />
          </Row>
        </Section>
        <Section header="Колір">
          <Row className="py-4">
            <ColorPicker value={color} onChange={setColor} />
          </Row>
        </Section>
        {goal && (
          <Section>
            <Row onClick={remove} className="text-sys-red justify-center">
              Видалити ціль
            </Row>
          </Section>
        )}
      </SheetBody>
    </>
  )
}

/** Пігулка цілі: напівпрозорий колір цілі, як усі кольорові елементи апки */
export function GoalChip({ goal, selected = true, onClick, small }: { goal: Goal; selected?: boolean; onClick?: () => void; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-full font-medium transition-colors active:opacity-60 disabled:active:opacity-100',
        small ? 'h-6 px-2 text-caption' : 'h-8 px-3 text-subhead',
        !selected && 'bg-fill-3 text-label-2',
      )}
      style={selected ? { background: tint(goal.color, 18), color: colorVar(goal.color) } : undefined}
    >
      <span>{goal.emoji}</span>
      <span className="truncate">{goal.name}</span>
    </button>
  )
}

/** Вибір цілей у формі звички + швидке створення нової цілі прямо тут */
export function GoalPicker({ goals, value, onChange }: { goals: Goal[]; value: number[]; onChange: (ids: number[]) => void }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  async function create() {
    if (!name.trim()) return
    const id = await addGoal({ name: name.trim(), emoji: '🎯', color: 'indigo' })
    onChange([...value, id])
    setName('')
    setAdding(false)
  }

  return (
    <>
      <Row className="flex-wrap gap-2 py-3">
        {goals.map((g) => {
          const on = value.includes(g.id)
          return <GoalChip key={g.id} goal={g} selected={on} onClick={() => onChange(on ? value.filter((x) => x !== g.id) : [...value, g.id])} />
        })}
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="text-accent bg-fill-3 inline-flex h-8 items-center gap-1 rounded-full px-3 text-subhead font-medium active:opacity-60">
            <Plus className="size-4" /> Нова ціль
          </button>
        )}
      </Row>
      {adding && (
        <Row>
          <BareInput autoFocus placeholder="Назва нової цілі" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} />
          <BarButton strong disabled={!name.trim()} onClick={create}>
            Додати
          </BarButton>
        </Row>
      )}
    </>
  )
}
