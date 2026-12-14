// Таб «Огляд» (макет F): три цифри дня/тижня, серії звичок, рік плиткою і що ще не зроблено
import { useMemo, useRef, useState } from 'react'
import { Settings } from 'lucide-react'
import type { Data } from '@/lib/useData'
import { daysSinceBackup, exportAll, importAll } from '@/lib/db'
import { dayScore, doneKey, habitProgress, streak, tasksForDate, weekScore } from '@/lib/logic'
import { addDays, formatLong, range, today, weekStart } from '@/lib/date'
import { Segmented } from '@/components/ui/tabs'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { Page, NavIcon } from '@/components/ui/page'
import { Row, Section } from '@/components/ui/list'
import { EmojiTile, FlameIcon } from '@/components/common'
import { cn } from '@/lib/utils'

type Mode = 'day' | 'week'

/** Скільки задач і звичок закрито за набір днів */
function counts(data: Data, days: string[]) {
  let tDone = 0, tAll = 0, hDone = 0, hAll = 0
  for (const d of days) {
    const ts = tasksForDate(data.tasks, d)
    tAll += ts.length
    tDone += ts.filter((x) => data.doneSet.has(doneKey(x.id, d))).length
    for (const h of data.habits) {
      if (h.createdAt > d || h.kind === 'perWeek') continue
      hAll++
      if (habitProgress(h, data.idx, d).complete) hDone++
    }
  }
  return { tDone, tAll, hDone, hAll }
}

export function Dashboard({ data }: { data: Data }) {
  const [mode, setMode] = useState<Mode>('day')
  const [settings, setSettings] = useState(false)
  const t = today()

  const cur = mode === 'day' ? dayScore(data, data.idx, data.doneSet, t) : weekScore(data, data.idx, data.doneSet, t)
  // Чесне порівняння: тиждень — з тим самим відрізком минулого тижня (Пн…той самий день)
  const prev = mode === 'day' ? dayScore(data, data.idx, data.doneSet, addDays(t, -1)) : weekScore(data, data.idx, data.doneSet, addDays(t, -7))
  const delta = cur.pct !== null && prev.pct !== null ? cur.pct - prev.pct : null
  const c = counts(data, mode === 'day' ? [t] : range(weekStart(t), t))

  // Тут тільки звички, які сьогодні ще не закриті
  const todo = data.habits
    .map((h) => ({ h, p: habitProgress(h, data.idx, t) }))
    .filter((x) => !x.p.complete)

  const streaks = data.habits
    .map((h) => ({ h, s: streak(h, data.idx, t) }))
    .filter((x) => x.s.value > 0)
    .sort((a, b) => b.s.value - a.s.value)
    .slice(0, 4)

  return (
    <Page
      title="Огляд"
      subtitle={formatLong(t)}
      actions={
        <>
          <Segmented
            className="h-8 w-[150px]"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'day', label: 'День' },
              { value: 'week', label: 'Тиждень' },
            ]}
          />
          <NavIcon onClick={() => setSettings(true)} aria-label="Дані й бекап">
            <Settings />
          </NavIcon>
        </>
      }
    >
      {/* Три цифри: % виконаного, задачі, звички */}
      <div className="border-line grid grid-cols-3 overflow-hidden rounded-[8px] border">
        <Stat label="Виконано" value={cur.pct === null ? '—' : `${cur.pct}%`}>
          {delta !== null && (
            <span className={delta >= 0 ? 'text-ok' : 'text-sys-red'}>
              {delta >= 0 ? '↑' : '↓'}{Math.abs(delta)}% vs {mode === 'day' ? 'учора' : 'тижд.'}
            </span>
          )}
        </Stat>
        <Stat label="Задачі" value={`${c.tDone}/${c.tAll}`}>
          {c.tAll - c.tDone > 0 ? `${c.tAll - c.tDone} лишилось` : c.tAll ? 'усе 🎉' : 'нема'}
        </Stat>
        <Stat label="Звички" value={`${c.hDone}/${c.hAll}`}>
          {c.hAll - c.hDone > 0 ? `${c.hAll - c.hDone} лишилось` : c.hAll ? 'усе 🎉' : 'нема'}
        </Stat>
      </div>

      {streaks.length > 0 && (
        <Section header="Серія" headerRight="днів поспіль">
          <div className="grid grid-cols-2">
            {streaks.map(({ h, s }, i) => (
              <div key={h.id} className={cn('border-muted-fill flex items-center gap-2 px-3 py-2.5', i % 2 === 0 && 'border-r', i > 1 && 'border-t')}>
                <EmojiTile emoji={h.emoji} color={h.color} size={28} />
                <span className="min-w-0 flex-1 truncate text-[13px]">{h.name}</span>
                {/* tabular-nums + однакова ширина числа — вогники стоять рівною колонкою */}
                <span className="text-fire flex items-center gap-[3px] text-[14px] leading-[14px] font-bold tabular-nums">
                  <FlameIcon size={13} />
                  <span className="min-w-[2ch]">{s.value}</span>
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      <YearGrid data={data} />

      <Section header="Ще не зроблено" headerRight={todo.length || undefined}>
        {!todo.length && <Row className="text-label-2">Усі звички на сьогодні закриті. Можна йти чілити 🎉</Row>}
        {todo.slice(0, 6).map(({ h, p }) => (
          <Row key={h.id}>
            <EmojiTile emoji={h.emoji} color={h.color} size={28} />
            <span className="flex-1 truncate">{h.name}</span>
            {p.target > 1 && (
              <span className="text-label-2 text-[12px] tabular-nums">
                {p.done}/{p.target}
                {h.kind === 'perWeek' ? ' за тиждень' : ''}
              </span>
            )}
          </Row>
        ))}
        {todo.length > 6 && <Row className="text-label-2 text-[13px]">і ще {todo.length - 6}</Row>}
      </Section>

      {/* Нагадування про бекап: дані живуть тільки в телефоні */}
      {(() => {
        const d = daysSinceBackup()
        const hasData = data.habits.length + data.tasks.length > 0
        if (!hasData || (d !== null && d < 7)) return null
        return (
          <Section footer="Дані живуть тільки в цьому телефоні. Бекап займає 5 секунд">
            <Row onClick={exportAll} chevron>
              <span className="text-xl">💾</span>
              <span className="flex-1">{d === null ? 'Бекапу ще не було' : `Останній бекап ${d} дн. тому`}</span>
              <span className="text-accent">Зберегти</span>
            </Row>
          </Section>
        )
      })()}

      <DataSheet open={settings} onOpenChange={setSettings} />
    </Page>
  )
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="border-line border-r p-3 last:border-r-0">
      <div className="text-label-2 text-[12px]">{label}</div>
      <div className="text-[24px] leading-8 font-semibold tabular-nums">{value}</div>
      <div className="text-label-2 truncate text-[12px]">{children}</div>
    </div>
  )
}

/** Поточний рік плиткою: 18 колонок, день за днем з 1 січня, без місяців і без скролу.
 *  Колір — скільки відсотків дня виконано (5 рівнів), майбутні дні — бліді */
function YearGrid({ data }: { data: Data }) {
  const t = today()
  const year = t.slice(0, 4)
  const { cells, avg } = useMemo(() => {
    const days = range(`${year}-01-01`, `${year}-12-31`)
    let sum = 0
    let n = 0
    const cells = days.map((d) => {
      if (d > t) return { d, lvl: -1 }
      const pct = dayScore(data, data.idx, data.doneSet, d).pct
      if (pct === null) return { d, lvl: 0 }
      sum += pct
      n++
      return { d, lvl: pct === 0 ? 0 : pct < 34 ? 1 : pct < 67 ? 2 : pct < 100 ? 3 : 4 }
    })
    return { cells, avg: n ? Math.round(sum / n) : null }
  }, [data, year, t])
  return (
    <section className="border-line rounded-[8px] border p-3">
      <div className="mb-2.5 flex items-baseline justify-between">
        <span className="text-[14px] font-semibold">{year}</span>
        {avg !== null && <span className="text-label-2 text-[12px]">{avg}% у середньому</span>}
      </div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}>
        {cells.map(({ d, lvl }) => (
          <span
            key={d}
            className="aspect-square rounded-[2px]"
            style={{
              background: lvl < 0 ? 'var(--heat-0)' : `var(--heat-${lvl})`,
              opacity: lvl < 0 ? 0.4 : 1,
              outline: d === t ? '1px solid var(--label-2)' : undefined,
              outlineOffset: 1,
            }}
          />
        ))}
      </div>
      <div className="text-label-2 mt-2.5 flex items-center justify-end gap-1 text-[11px]">
        Менше
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="size-2.5 rounded-[2px]" style={{ background: `var(--heat-${l})` }} />
        ))}
        Більше
      </div>
    </section>
  )
}

/** Бекап: дані живуть тільки в телефоні, тому раз на якийсь час варто зберігати файл */
function DataSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const file = useRef<HTMLInputElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetBar title="Дані" right={<BarButton strong onClick={() => onOpenChange(false)}>Готово</BarButton>} />
      <SheetBody>
        <Section footer="Усе зберігається тільки на цьому телефоні, без серверів. Час від часу зберігай бекап у Файли або iCloud, щоб нічого не загубити.">
          <Row onClick={exportAll} className="text-accent">
            Зберегти бекап
          </Row>
          <Row onClick={() => file.current?.click()} className="text-accent">
            Відновити з бекапу
          </Row>
        </Section>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f || !confirm('Замінити всі поточні дані даними з файлу?')) return
            await importAll(f)
            onOpenChange(false)
          }}
        />
      </SheetBody>
    </Sheet>
  )
}
