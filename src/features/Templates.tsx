// Шаблони-блоки: список, редактор і «поставити на день».
// Шаблон — це не повторювана подія, а заготовка: кидаєш її на будь-який день вручну.
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, Minus, Plus } from 'lucide-react'
import { db, type Habit, type Template, type TemplateItem } from '@/lib/db'
import { applyTemplate } from '@/lib/logic'
import { formatDuration, formatLong, minToTime, timeToMin, type DateStr } from '@/lib/date'
import { BarButton, Sheet, SheetBar, SheetBody } from '@/components/ui/sheet'
import { BareInput } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldRow, Row, Section } from '@/components/ui/list'
import { ColorPicker, EmojiInput, EmojiTile, EmptyState } from '@/components/common'
import { ActionSheet } from '@/components/ui/action-sheet'

type Mode = { kind: 'list' } | { kind: 'edit'; tpl?: Template } | { kind: 'apply'; tpl: Template }

const totalMin = (items: TemplateItem[]) => items.reduce((s, it, i) => s + it.duration + (i < items.length - 1 ? it.breakAfter : 0), 0)

function Back({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <BarButton onClick={onClick} className="-ml-2 flex items-center">
      <ChevronLeft className="size-6" strokeWidth={2.4} />
      {label}
    </BarButton>
  )
}

export function TemplatesSheet({
  open,
  onOpenChange,
  templates,
  habits,
  date,
  defaultStart,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  templates: Template[]
  habits: Habit[]
  date: DateStr
  defaultStart: number
}) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  useEffect(() => {
    if (open) setMode({ kind: 'list' })
  }, [open])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {mode.kind === 'list' && (
        <>
          <SheetBar
            left={<BarButton onClick={() => onOpenChange(false)}>Закрити</BarButton>}
            title="Шаблони"
            right={
              <BarButton onClick={() => setMode({ kind: 'edit' })} aria-label="Новий шаблон">
                <Plus className="size-6" />
              </BarButton>
            }
          />
          <SheetBody>
            {!templates.length && <EmptyState emoji="🧩" title="Шаблонів ще нема" text="Створи блок, наприклад «Ранкова рутина»: стопи → плечі → обличчя → сніданок" />}
            {templates.length > 0 && (
              <Section footer={`Тисни на шаблон, щоб поставити його на ${formatLong(date).toLowerCase()}`}>
                {templates.map((t) => (
                  <Row key={t.id} inset={62} onClick={() => setMode({ kind: 'apply', tpl: t })} chevron>
                    <EmojiTile emoji={t.emoji} color={t.color} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{t.name}</div>
                      <div className="text-label-2 text-footnote">
                        {t.items.length} пункт(и) · {formatDuration(totalMin(t.items))}
                      </div>
                    </div>
                  </Row>
                ))}
              </Section>
            )}
          </SheetBody>
        </>
      )}
      {mode.kind === 'edit' && <TemplateEditor tpl={mode.tpl} habits={habits} onBack={() => setMode({ kind: 'list' })} />}
      {mode.kind === 'apply' && (
        <ApplyTemplate
          tpl={mode.tpl}
          date={date}
          defaultStart={defaultStart}
          onBack={() => setMode({ kind: 'list' })}
          onEdit={() => setMode({ kind: 'edit', tpl: mode.tpl })}
          onDone={() => onOpenChange(false)}
        />
      )}
    </Sheet>
  )
}

function ApplyTemplate({
  tpl,
  date,
  defaultStart,
  onBack,
  onEdit,
  onDone,
}: {
  tpl: Template
  date: DateStr
  defaultStart: number
  onBack: () => void
  onEdit: () => void
  onDone: () => void
}) {
  const [start, setStart] = useState(defaultStart)
  let cursor = start
  return (
    <>
      <SheetBar left={<Back onClick={onBack} label="Шаблони" />} title={tpl.name} right={<BarButton onClick={onEdit}>Змінити</BarButton>} />
      <SheetBody>
        <Section footer={formatLong(date)}>
          <FieldRow label="Початок блоку">
            <span className="bg-fill-3 text-label relative rounded-[8px] px-2.5 py-1.5 tabular-nums">
              {minToTime(start)}
              <input type="time" value={minToTime(start)} onChange={(e) => e.target.value && setStart(timeToMin(e.target.value))} className="absolute inset-0 opacity-0" />
            </span>
          </FieldRow>
        </Section>
        <Section header={`${tpl.emoji} ${tpl.name} · ${formatDuration(totalMin(tpl.items))}`}>
          {tpl.items.map((it, i) => {
            const s = cursor
            cursor += it.duration + it.breakAfter
            return (
              <Row key={i} inset={62} className="py-2">
                <span className="text-label-2 w-11 shrink-0 text-subhead tabular-nums">{minToTime(s)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate">
                    {it.emoji} {it.title}
                  </div>
                  {it.breakAfter > 0 && i < tpl.items.length - 1 && <div className="text-label-2 text-footnote">потім ☕️ перерва {it.breakAfter} хв</div>}
                </div>
                <span className="text-label-2 text-subhead">{formatDuration(it.duration)}</span>
              </Row>
            )
          })}
        </Section>
        <Button
          size="lg"
          onClick={async () => {
            await applyTemplate(tpl, date, start)
            onDone()
          }}
        >
          Додати в день
        </Button>
      </SheetBody>
    </>
  )
}

const emptyItem = (): TemplateItem => ({ title: '', emoji: '•', duration: 15, breakAfter: 0 })

/** Мінус-число-плюс, як UIStepper */
function Stepper({ value, onChange, step = 5, min = 0, suffix }: { value: number; onChange: (v: number) => void; step?: number; min?: number; suffix: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-label-2 min-w-14 text-right text-subhead tabular-nums">
        {value} {suffix}
      </span>
      <div className="bg-fill-3 flex h-8 items-center rounded-[8px]">
        <button type="button" onClick={() => onChange(Math.max(min, value - step))} className="grid h-full w-10 place-items-center active:opacity-50" aria-label="Менше">
          <Minus className="size-4" />
        </button>
        <span className="bg-separator h-4 w-px" />
        <button type="button" onClick={() => onChange(value + step)} className="grid h-full w-10 place-items-center active:opacity-50" aria-label="Більше">
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}

function TemplateEditor({ tpl, habits, onBack }: { tpl?: Template; habits: Habit[]; onBack: () => void }) {
  const [name, setName] = useState(tpl?.name ?? '')
  const [emoji, setEmoji] = useState(tpl?.emoji ?? '🌅')
  const [color, setColor] = useState(tpl?.color ?? 'orange')
  const [items, setItems] = useState<TemplateItem[]>(tpl?.items ?? [emptyItem()])
  const [habitPicker, setHabitPicker] = useState(false)

  /** Додати готову звичку пунктом шаблону. Порожній пункт-заглушку в кінці замінюємо */
  const addHabit = (h: Habit) =>
    setItems((p) => {
      const item: TemplateItem = { title: h.name, emoji: h.emoji, duration: h.duration, breakAfter: 0, habitId: h.id }
      const last = p[p.length - 1]
      return last && !last.title.trim() && !last.habitId ? [...p.slice(0, -1), item] : [...p, item]
    })

  const upd = (i: number, patch: Partial<TemplateItem>) => setItems((p) => p.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i: number, d: number) =>
    setItems((p) => {
      const n = [...p]
      const [x] = n.splice(i, 1)
      n.splice(i + d, 0, x)
      return n
    })

  const valid = name.trim() && items.some((i) => i.title.trim())

  async function save() {
    const clean = items.filter((i) => i.title.trim()).map((i) => ({ ...i, title: i.title.trim() }))
    const data = { name: name.trim(), emoji, color, items: clean }
    if (tpl) await db.templates.update(tpl.id, data)
    else await db.templates.add(data as Template)
    onBack()
  }
  async function remove() {
    if (!tpl || !confirm(`Видалити шаблон «${tpl.name}»? Вже додані в дні блоки лишаться`)) return
    await db.templates.delete(tpl.id)
    onBack()
  }

  return (
    <>
      <SheetBar
        left={<BarButton onClick={onBack}>Скасувати</BarButton>}
        title={tpl ? 'Шаблон' : 'Новий шаблон'}
        right={
          <BarButton strong disabled={!valid} onClick={save}>
            Зберегти
          </BarButton>
        }
      />
      <SheetBody>
        <Section>
          <Row>
            <EmojiInput value={emoji} color={color} onChange={setEmoji} />
            <BareInput placeholder="Назва, напр. Ранкова рутина" value={name} onChange={(e) => setName(e.target.value)} />
          </Row>
          <Row className="py-4">
            <ColorPicker value={color} onChange={setColor} />
          </Row>
        </Section>

        {items.map((it, i) => (
          <Section key={i} header={i === 0 ? `Пункти · разом ${formatDuration(totalMin(items))}` : undefined}>
            <Row>
              <span className="text-label-3 w-4 text-footnote tabular-nums">{i + 1}</span>
              <EmojiInput value={it.emoji} color={color} onChange={(v) => upd(i, { emoji: v })} size={32} />
              <BareInput placeholder="Що робимо" value={it.title} onChange={(e) => upd(i, { title: e.target.value })} />
              <div className="text-accent flex gap-1">
                <button disabled={i === 0} onClick={() => move(i, -1)} className="p-1 disabled:opacity-25" aria-label="Вгору">
                  <ArrowUp className="size-4" />
                </button>
                <button disabled={i === items.length - 1} onClick={() => move(i, 1)} className="p-1 disabled:opacity-25" aria-label="Вниз">
                  <ArrowDown className="size-4" />
                </button>
              </div>
            </Row>
            <FieldRow label="Тривалість">
              <Stepper value={it.duration} onChange={(v) => upd(i, { duration: v })} min={1} suffix="хв" />
            </FieldRow>
            {i < items.length - 1 && (
              <FieldRow label="Перерва після">
                <Stepper value={it.breakAfter} onChange={(v) => upd(i, { breakAfter: v })} suffix="хв" />
              </FieldRow>
            )}
            {habits.length > 0 && (
              <FieldRow label="Звичка">
                <select
                  value={it.habitId ?? ''}
                  onChange={(e) => {
                    const h = habits.find((x) => x.id === Number(e.target.value))
                    upd(i, h ? { habitId: h.id, title: it.title || h.name, emoji: h.emoji, duration: h.duration } : { habitId: undefined })
                  }}
                  className="text-label-2 max-w-44 appearance-none bg-transparent text-right outline-none"
                >
                  <option value="">Немає</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.emoji} {h.name}
                    </option>
                  ))}
                </select>
                <span className="text-label-3">⌄</span>
              </FieldRow>
            )}
            <Row onClick={() => setItems((p) => p.filter((_, j) => j !== i))} className="text-sys-red text-subhead">
              Прибрати пункт
            </Row>
          </Section>
        ))}

        <div className="flex flex-col gap-2">
          {habits.length > 0 && (
            <Button variant="tinted" size="lg" onClick={() => setHabitPicker(true)}>
              <Plus /> Додати звичку
            </Button>
          )}
          <Button variant="gray" size="lg" onClick={() => setItems((p) => [...p, emptyItem()])}>
            <Plus /> Додати свій пункт
          </Button>
        </div>

        <ActionSheet
          open={habitPicker}
          onOpenChange={setHabitPicker}
          title="Яку звичку додати в шаблон?"
          actions={habits.map((h) => ({
            label: (
              <span className="flex w-full items-center gap-3 text-left">
                <span className="text-2xl">{h.emoji}</span>
                <span className="text-label flex-1 truncate text-body">{h.name}</span>
                <span className="text-label-2 text-subhead">{h.duration === 1 ? '1 хв' : `${h.duration} хв`}</span>
              </span>
            ),
            onSelect: () => addHabit(h),
          }))}
        />

        {tpl && (
          <Section>
            <Row onClick={remove} className="text-sys-red justify-center">
              Видалити шаблон
            </Row>
          </Section>
        )}
      </SheetBody>
    </>
  )
}
