// Детальна сторінка звички (як в Evoday): статистика, рік квадратиками, минулі дні.
// Відкривається тапом по картці; редагування — звідси, на рівень глибше.
import { useEffect, useState } from 'react'
import { ChevronLeft, History, Minus, Pencil, Plus } from 'lucide-react'
import type { Habit } from '@/lib/db'
import type { Data } from '@/lib/useData'
import { clearHabitDay, countOn, dayDone, habitProgress, habitStats, removeOneCheck, tapHabit } from '@/lib/logic'
import { addDays, formatDuration, fromDateStr, today, weekStart, WEEKDAYS_SHORT, type DateStr } from '@/lib/date'
import { colorVar, tint } from '@/lib/colors'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { FieldRow, Row, Section } from '@/components/ui/list'
import { EmojiTile, FlameIcon, HabitCheck } from '@/components/common'
import { GoalChip } from './Goals'
import { cn } from '@/lib/utils'

export type DetailMode = 'overview' | 'past'

const fmtDay = (d: DateStr) => {
  const s = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' }).format(fromDateStr(d)).replace(' р.', '')
  const w = new Intl.DateTimeFormat('uk-UA', { weekday: 'long' }).format(fromDateStr(d))
  return { s, w }
}
const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10
  const b = n % 100
  if (a === 1 && b !== 11) return one
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return few
  return many
}
const days = (n: number) => `${n} ${plural(n, 'день', 'дні', 'днів')}`
const weeks = (n: number) => `${n} ${plural(n, 'тиждень', 'тижні', 'тижнів')}`

export function HabitDetail({
  habit,
  mode: initialMode,
  data,
  onClose,
  onEdit,
}: {
  habit?: Habit
  mode: DetailMode
  data: Data
  onClose: () => void
  onEdit: (h: Habit) => void
}) {
  const [mode, setMode] = useState<DetailMode>(initialMode)
  useEffect(() => setMode(initialMode), [habit, initialMode])

  // беремо свіжу версію звички з бази (після редагування назва оновиться тут теж)
  const h = habit && (data.habits.find((x) => x.id === habit.id) ?? habit)

  return (
    <Sheet open={!!habit} onOpenChange={(o) => !o && onClose()}>
      {h && mode === 'overview' && <Overview h={h} data={data} onClose={onClose} onPast={() => setMode('past')} onEdit={() => onEdit(h)} />}
      {h && mode === 'past' && <PastDays h={h} data={data} onBack={() => (initialMode === 'past' ? onClose() : setMode('overview'))} backLabel={initialMode === 'past' ? 'Закрити' : 'Назад'} />}
    </Sheet>
  )
}

function Overview({ h, data, onClose, onPast, onEdit }: { h: Habit; data: Data; onClose: () => void; onPast: () => void; onEdit: () => void }) {
  const t = today()
  const st = habitStats(h, data.idx, t)
  const unit = h.kind === 'perWeek' ? weeks : days
  const p = habitProgress(h, data.idx, t)
  const goal = data.goals.find((g) => h.goalIds?.includes(g.id))
  const ws = weekStart(t)
  const marks = Array.from({ length: 365 }, (_, i) => addDays(t, i - 364)).filter((d) => countOn(data.idx, h.id, d) > 0).length

  return (
    <>
      <SheetBar
        left={
          <BarButton onClick={onClose} className="-ml-2 flex items-center">
            <ChevronLeft className="size-5" strokeWidth={2.4} />
            Звички
          </BarButton>
        }
        title=""
      />
      <SheetBody>
        {/* Шапка звички: емодзі, назва, ціль, як часто — і кнопка відмітки на сьогодні */}
        <div className="flex items-center gap-3">
          <EmojiTile emoji={h.emoji} color={h.color} size={44} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[20px] leading-6 font-semibold">{h.name}</span>
            <span className="text-label-2 flex min-w-0 items-center gap-1.5 text-[12px]">
              {goal && <GoalChip goal={goal} small />}
              <span className="truncate">{kindText(h)}</span>
            </span>
          </div>
          <HabitCheck done={p.done} target={p.target} color={h.color} onTap={() => tapHabit(h, data.idx, t, data.tasks, data.doneSet)} label="Відмітити сьогодні" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="gray" size="md" onClick={onEdit}>
            <Pencil /> Редагувати
          </Button>
          <Button variant="gray" size="md" onClick={onPast}>
            <History /> Минулі дні
          </Button>
        </div>

        <Section header="Статистика за весь час">
          <FieldRow label="Серія зараз">
            <span className="text-fire inline-flex items-center gap-1">
              <FlameIcon size={13} />
              {unit(st.current.value)}
            </span>
          </FieldRow>
          <FieldRow label="Найдовша серія">{unit(st.longest)}</FieldRow>
          <FieldRow label="Виконання">
            {/* «59 з 83 дн.» — скорочення, щоб не мучитись з відмінками */}
            {st.pct}% · {st.doneUnits} з {st.totalUnits} {h.kind === 'perWeek' ? 'тиж.' : 'дн.'}
          </FieldRow>
          <FieldRow label="Старт">{fmtDay(st.start).s}</FieldRow>
        </Section>

        <Section header="Останні 365 днів" headerRight={`${marks} відміток`}>
          <div className="p-3">
            <YearGrid h={h} data={data} />
          </div>
        </Section>

        {/* Цей тиждень: вогники в кружечках, як усюди. Тап — відмітити або зняти */}
        <Section header="Цей тиждень">
          <div className="grid grid-cols-7 justify-items-center gap-1 px-2 py-3">
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(ws, i)
              const n = countOn(data.idx, h.id, d)
              const future = d > t
              return (
                <div key={d} className={cn('flex flex-col items-center gap-1', future && 'pointer-events-none opacity-40')}>
                  <span className={cn('rounded-full', d === t && 'ring-label-2 ring-[1.5px] ring-offset-2 ring-offset-[var(--surface)]')}>
                    <HabitCheck
                      done={n}
                      target={h.kind === 'perDay' ? h.target : 1}
                      color={h.color}
                      size={38}
                      label={`Відмітити ${WEEKDAYS_SHORT[i]}`}
                      onTap={() => (dayDone(h, data.idx, d) ? clearHabitDay(h, d) : tapHabit(h, data.idx, d, data.tasks, data.doneSet))}
                    />
                  </span>
                  <span className={cn('text-[11px]', d === t ? 'text-label font-semibold' : 'text-label-2')}>{WEEKDAYS_SHORT[i]}</span>
                </div>
              )
            })}
          </div>
        </Section>
      </SheetBody>
    </>
  )
}

function kindText(h: Habit) {
  const dur = h.duration === 1 ? '1 хв' : formatDuration(h.duration)
  if (h.kind === 'daily') return `щодня · ${dur}`
  if (h.kind === 'perDay') return `${h.target} на день · ${dur}`
  return `${h.target} на тиждень · ${dur}`
}

/** Рік квадратиками, як в Evoday: 20 колонок, від найстарішого (зліва вгорі) до сьогодні */
function YearGrid({ h, data }: { h: Habit; data: Data }) {
  const t = today()
  const cells = Array.from({ length: 365 }, (_, i) => addDays(t, i - 364))
  const target = h.kind === 'perDay' ? h.target : 1
  return (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(20, 1fr)' }}>
      {cells.map((d) => {
        const n = countOn(data.idx, h.id, d)
        const before = d < h.createdAt
        // до старту — найсвітліша заливка, пропуск — світлий колір звички, виконано — повний
        const bg = n ? (n >= target ? colorVar(h.color) : tint(h.color, 55)) : before ? 'var(--fill-4)' : 'var(--muted)'
        return <div key={d} className="aspect-square rounded-[2px]" style={{ background: bg, outline: d === t ? '1.5px solid var(--label-2)' : undefined, outlineOffset: 1 }} />
      })}
    </div>
  )
}

/** Минулі дні: список днів з відмітками, як «History» в Evoday */
function PastDays({ h, data, onBack, backLabel }: { h: Habit; data: Data; onBack: () => void; backLabel: string }) {
  const t = today()
  // Заповнювати можна тільки останні 2 тижні: сьогодні + 13 днів назад
  const list = Array.from({ length: 14 }, (_, i) => addDays(t, -i))
  const multi = h.kind === 'perDay' && h.target > 1

  return (
    <>
      <SheetBar
        left={
          <BarButton onClick={onBack} className="-ml-2 flex items-center">
            <ChevronLeft className="size-6" strokeWidth={2.4} />
            {backLabel}
          </BarButton>
        }
        title="Минулі дні"
      />
      <SheetBody>
        <Section header={`${h.emoji} ${h.name}`} footer={`${multi ? `Ціль — ${h.target} рази на день. ` : 'Тапни кружечок, щоб відмітити або зняти. '}Заповнити можна останні 2 тижні.`}>
          {list.map((d) => {
            const { s, w } = fmtDay(d)
            const n = countOn(data.idx, h.id, d)
            return (
              <Row key={d} className="py-2.5">
                <div className="min-w-0 flex-1">
                  <div>{d === t ? 'Сьогодні' : d === addDays(t, -1) ? 'Вчора' : s}</div>
                  <div className="text-label-2 text-[12px]">{d === t || d === addDays(t, -1) ? `${s}, ${w}` : w}</div>
                </div>
                {multi ? (
                  <MultiStepper
                    n={n}
                    target={h.target}
                    color={h.color}
                    onMinus={() => removeOneCheck(h, d)}
                    onPlus={() => tapHabit({ ...h, target: Infinity }, data.idx, d, data.tasks, data.doneSet)}
                  />
                ) : (
                  <HabitCheck
                    done={n}
                    target={1}
                    color={h.color}
                    size={32}
                    label="Відмітити"
                    onTap={() => (dayDone(h, data.idx, d) ? clearHabitDay(h, d) : tapHabit(h, data.idx, d, data.tasks, data.doneSet))}
                  />
                )}
              </Row>
            )
          })}
        </Section>
      </SheetBody>
    </>
  )
}

function MultiStepper({ n, target, color, onMinus, onPlus }: { n: number; target: number; color: string; onMinus: () => void; onPlus: () => void }) {
  const done = n >= target
  return (
    <div className="flex items-center gap-2">
      <span className="min-w-10 text-right text-[14px] font-semibold tabular-nums" style={{ color: done ? colorVar(color) : undefined }}>
        {n}/{target}
      </span>
      <div className="bg-btn border-line flex h-8 items-center rounded-[8px] border">
        <button type="button" disabled={!n} onClick={onMinus} className="grid h-full w-10 place-items-center active:opacity-50 disabled:opacity-25" aria-label="Мінус">
          <Minus className="size-4" />
        </button>
        <span className="bg-line h-4 w-px" />
        <button type="button" onClick={onPlus} className="grid h-full w-10 place-items-center active:opacity-50" aria-label="Плюс">
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}
