// Цілі: список, редактор і вибір цілей для звички.
// Ціль — це «навіщо»: звички, які на неї працюють, потім дадуть статистику прогресу.
import { useEffect, useState } from 'react'
import { ChevronLeft, Plus } from 'lucide-react'
import { db, type Goal, type Habit } from '@/lib/db'
import { addGoal, deleteGoal } from '@/lib/logic'
import { colorVar } from '@/lib/colors'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { ColorPicker, EmojiInput, EmojiTile, EmptyState, Field } from '@/components/common'
import { cn } from '@/lib/utils'

type Mode = { kind: 'list' } | { kind: 'edit'; goal?: Goal }

/** «1 звичка», «3 звички», «5 звичок» — українські відмінки після числа */
export function habitsWord(n: number) {
  const d = n % 10
  const dd = n % 100
  if (n === 0) return 'без звичок'
  if (d === 1 && dd !== 11) return `${n} звичка`
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return `${n} звички`
  return `${n} звичок`
}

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
              // Кожна ціль — окрема картка з заливкою, як у макеті «Цілі»: тільки емодзі, назва і кількість звичок
              <div className="flex flex-col gap-2">
                {goals.map((g) => {
                  const n = habits.filter((h) => h.goalIds?.includes(g.id)).length
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setMode({ kind: 'edit', goal: g })}
                      className="bg-surface border-line flex items-center gap-3 rounded-[8px] border px-3 py-2.5 text-left active:opacity-60"
                    >
                      <EmojiTile emoji={g.emoji} color={g.color} size={34} />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{g.name}</span>
                      <span className="text-label-2 text-[12px]">{habitsWord(n)}</span>
                    </button>
                  )
                })}
              </div>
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
        <Field label="Назва">
          <div className="flex gap-2">
            <EmojiInput value={emoji} color={color} onChange={setEmoji} />
            <Input placeholder="Напр. Здоров'я і форма" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </Field>
        <Field label="Колір">
          <ColorPicker value={color} onChange={setColor} />
        </Field>
        {goal && (
          <button type="button" onClick={remove} className="text-sys-red border-line h-10 rounded-[8px] border text-[14px] font-semibold active:opacity-60">
            Видалити ціль
          </button>
        )}
      </SheetBody>
    </>
  )
}

/** Пігулка цілі.
 *  small — мітка як у Primer (Label): рамка й текст кольору цілі, для шапок і рядків;
 *  звичайна — кнопка-фільтр з лічильником, вибрана підсвічується акцентом */
export function GoalChip({ goal, selected = true, onClick, small, count }: { goal: Goal; selected?: boolean; onClick?: () => void; small?: boolean; count?: number }) {
  if (small)
    return (
      <span
        className="inline-flex max-w-full items-center gap-1 rounded-full border px-[7px] text-[11px] leading-[18px] whitespace-nowrap"
        style={{ borderColor: colorVar(goal.color), color: colorVar(goal.color) }}
      >
        <span>{goal.emoji}</span>
        <span className="truncate">{goal.name}</span>
      </span>
    )
  return (
    <FilterChip on={selected} onClick={onClick} count={count}>
      <span>{goal.emoji}</span>
      <span className="truncate">{goal.name}</span>
    </FilterChip>
  )
}

/** Кнопка-фільтр у шапці («Усі 6», «💪 Здоров'я 5») */
export function FilterChip({ on, onClick, count, children }: { on: boolean; onClick?: () => void; count?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'inline-flex h-[30px] max-w-full shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 text-[13px] active:opacity-60 disabled:active:opacity-100',
        on ? 'text-accent border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] font-semibold' : 'bg-surface border-line text-label',
      )}
    >
      {children}
      {count !== undefined && (
        <span className={cn('rounded-full px-1.5 text-[12px]', on ? 'bg-prim font-semibold text-white' : 'bg-muted-fill text-label font-medium')}>{count}</span>
      )}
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
      <div className="flex flex-wrap gap-2">
        {goals.map((g) => {
          const on = value.includes(g.id)
          return <GoalChip key={g.id} goal={g} selected={on} onClick={() => onChange(on ? value.filter((x) => x !== g.id) : [...value, g.id])} />
        })}
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="text-accent border-line bg-surface inline-flex h-[30px] items-center gap-1 rounded-[8px] border px-2.5 text-[13px] font-medium active:opacity-60">
            <Plus className="size-4" /> Нова ціль
          </button>
        )}
      </div>
      {adding && (
        <div className="flex items-center gap-2">
          <Input autoFocus placeholder="Назва нової цілі" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} />
          <BarButton strong disabled={!name.trim()} onClick={create}>
            Додати
          </BarButton>
        </div>
      )}
    </>
  )
}
