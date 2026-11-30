// Шторка створення/редагування події — форма як у Календарі iOS
import { useEffect, useState } from 'react'
import { db, type Habit, type Task } from '@/lib/db'
import { deleteTask } from '@/lib/logic'
import { minToTime, timeToMin, type DateStr } from '@/lib/date'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { BareInput } from '@/components/ui/input'
import { FieldRow, Row, Section } from '@/components/ui/list'
import { Chips, ColorPicker, EmojiInput, WeekdayPicker } from '@/components/common'

const TASK_DURATIONS = [1, 10, 15, 20, 30, 45, 60, 90, 120]
const fmt = (m: number) => (m < 60 ? `${m} хв` : m % 60 ? `${Math.floor(m / 60)} год ${m % 60}` : `${m / 60} год`)

export interface TaskDraft {
  task?: Task
  start?: number
  habit?: Habit
}

/** Нативний iOS-пікер часу, схований під «пігулкою» */
function TimePill({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <span className="bg-fill-3 text-label relative rounded-[8px] px-2.5 py-1.5 text-body tabular-nums">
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
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  draft: TaskDraft
  date: DateStr
  habits: Habit[]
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetBar
        left={<BarButton onClick={() => onOpenChange(false)}>Скасувати</BarButton>}
        title={draft.task ? 'Подія' : 'Нова подія'}
        right={
          <BarButton strong onClick={save} disabled={!f.title.trim()}>
            {draft.task ? 'Готово' : 'Додати'}
          </BarButton>
        }
      />
      <SheetBody>
        <Section>
          <Row>
            <EmojiInput value={f.emoji} color={f.color} onChange={(v) => set('emoji', v)} />
            <BareInput placeholder="Що робимо?" value={f.title} onChange={(e) => set('title', e.target.value)} />
          </Row>
        </Section>

        <Section>
          <FieldRow label="Початок">
            <TimePill value={f.start} onChange={(m) => set('start', m)} />
          </FieldRow>
          <FieldRow label="Кінець">
            <span className="tabular-nums">{minToTime(f.start + f.duration)}</span>
          </FieldRow>
          <Row className="flex-col items-start gap-2.5 py-3">
            <span className="text-label-2 text-subhead">Тривалість</span>
            <Chips value={f.duration} options={TASK_DURATIONS} onChange={(v) => set('duration', v)} format={fmt} />
          </Row>
        </Section>

        {habits.length > 0 && (
          <Section footer="Відмітка події автоматично зарахується у звичку, і навпаки">
            <FieldRow label="Звичка">
              <select value={f.habitId ?? ''} onChange={(e) => pickHabit(e.target.value)} className="text-label-2 max-w-48 appearance-none bg-transparent text-right outline-none">
                <option value="">Немає</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.emoji} {h.name}
                  </option>
                ))}
              </select>
              <span className="text-label-3">⌄</span>
            </FieldRow>
          </Section>
        )}

        <Section header="Повтор" footer="Без вибраних днів подія разова">
          <Row className="py-3">
            <WeekdayPicker value={f.repeat} onChange={(v) => set('repeat', v)} />
          </Row>
        </Section>

        <Section header="Колір">
          <Row className="py-4">
            <ColorPicker value={f.color} onChange={(c) => set('color', c)} />
          </Row>
        </Section>

        {draft.task && (
          <Section>
            {isRepeat && (
              <Row onClick={() => remove(true)} className="text-sys-red justify-center">
                Прибрати тільки цей день
              </Row>
            )}
            <Row onClick={() => remove(false)} className="text-sys-red justify-center">
              {isRepeat ? 'Видалити всі повтори' : 'Видалити подію'}
            </Row>
          </Section>
        )}
      </SheetBody>
    </Sheet>
  )
}
