// Детальна сторінка звички (як в Evoday): статистика, рік квадратиками, минулі дні.
// Відкривається тапом по картці; редагування — звідси, на рівень глибше.
import { useEffect, useState } from 'react'
import { ChevronLeft, History, Minus, Pencil, Plus } from 'lucide-react'
import type { Habit } from '@/lib/db'
import type { Data } from '@/lib/useData'
import { countOn, dayDone, habitStats, removeOneCheck, tapHabit } from '@/lib/logic'
import { addDays, formatDuration, fromDateStr, today, type DateStr } from '@/lib/date'
import { colorVar, tint } from '@/lib/colors'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { FieldRow, Row, Section } from '@/components/ui/list'
import { CheckCircle } from '@/components/common'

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

  return (
    <>
      <SheetBar left={<BarButton onClick={onClose}>Закрити</BarButton>} title={`${h.emoji} ${h.name}`} />
      <SheetBody>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="gray" size="lg" onClick={onEdit}>
            <Pencil /> Редагувати
          </Button>
          <Button variant="gray" size="lg" onClick={onPast}>
            <History /> Минулі дні
          </Button>
        </div>

        <Section header="Статистика за весь час">
          <FieldRow label="Поточний стрік">
            <span className="text-label font-semibold">🔥 {unit(st.current.value)}</span>
          </FieldRow>
          <FieldRow label="Найдовший стрік">{unit(st.longest)}</FieldRow>
          <FieldRow label="Виконання">
            {/* «9 з 31 дн.» — скорочення, щоб не мучитись з відмінками */}
            {st.pct}% ({st.doneUnits} з {st.totalUnits} {h.kind === 'perWeek' ? 'тиж.' : 'дн.'})
          </FieldRow>
          <FieldRow label="Старт">{fmtDay(st.start).s}</FieldRow>
          <FieldRow label="Тривалість">{h.duration === 1 ? '1 хв' : formatDuration(h.duration)}</FieldRow>
        </Section>

        <Section header="Останні 365 днів">
          <Row className="block py-4">
            <YearGrid h={h} data={data} />
          </Row>
        </Section>
      </SheetBody>
    </>
  )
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
        const bg = n ? (n >= target ? colorVar(h.color) : tint(h.color, 55)) : before ? 'var(--fill-4)' : tint(h.color, 14)
        return <div key={d} className="aspect-square rounded-[3px]" style={{ background: bg, outline: d === t ? `1.5px solid ${colorVar(h.color)}` : undefined, outlineOffset: 1 }} />
      })}
    </div>
  )
}

/** Минулі дні: список днів з відмітками, як «History» в Evoday */
function PastDays({ h, data, onBack, backLabel }: { h: Habit; data: Data; onBack: () => void; backLabel: string }) {
  const t = today()
  const [limit, setLimit] = useState(60)
  const list = Array.from({ length: limit }, (_, i) => addDays(t, -i))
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
        <Section header={`${h.emoji} ${h.name}`} footer={multi ? `Ціль — ${h.target} рази на день` : 'Тапни кружечок, щоб відмітити або зняти'}>
          {list.map((d) => {
            const { s, w } = fmtDay(d)
            const n = countOn(data.idx, h.id, d)
            return (
              <Row key={d} className="py-2.5">
                <div className="min-w-0 flex-1">
                  <div>{d === t ? 'Сьогодні' : d === addDays(t, -1) ? 'Вчора' : s}</div>
                  <div className="text-label-2 text-footnote">{d === t || d === addDays(t, -1) ? `${s}, ${w}` : w}</div>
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
                  <CheckCircle checked={dayDone(h, data.idx, d)} color={h.color} size={30} onClick={() => tapHabit(h, data.idx, d, data.tasks, data.doneSet)} />
                )}
              </Row>
            )
          })}
        </Section>
        {addDays(t, -limit) >= addDays(h.createdAt, -60) && (
          <Button variant="tinted" size="lg" onClick={() => setLimit((l) => l + 60)}>
            Показати ще
          </Button>
        )}
      </SheetBody>
    </>
  )
}

function MultiStepper({ n, target, color, onMinus, onPlus }: { n: number; target: number; color: string; onMinus: () => void; onPlus: () => void }) {
  const done = n >= target
  return (
    <div className="flex items-center gap-2">
      <span className="min-w-10 text-right text-subhead font-semibold tabular-nums" style={{ color: done ? colorVar(color) : undefined }}>
        {n}/{target}
      </span>
      <div className="bg-fill-3 flex h-8 items-center rounded-[8px]">
        <button type="button" disabled={!n} onClick={onMinus} className="grid h-full w-10 place-items-center active:opacity-50 disabled:opacity-25" aria-label="Мінус">
          <Minus className="size-4" />
        </button>
        <span className="bg-separator h-4 w-px" />
        <button type="button" onClick={onPlus} className="grid h-full w-10 place-items-center active:opacity-50" aria-label="Плюс">
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}
