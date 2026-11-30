// Шаблони-блоки: список, редактор і «поставити на день».
// Шаблон — це не повторювана подія, а заготовка: кидаєш її на будь-який день вручну.
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, Pencil, Plus, Trash2, X } from 'lucide-react'
import { db, COLORS, type Habit, type Template, type TemplateItem } from '@/lib/db'
import { applyTemplate } from '@/lib/logic'
import { formatDuration, formatLong, minToTime, timeToMin, type DateStr } from '@/lib/date'
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ColorPicker, Field, EmptyState } from '@/components/common'

type Mode = { kind: 'list' } | { kind: 'edit'; tpl?: Template } | { kind: 'apply'; tpl: Template }

const totalMin = (items: TemplateItem[]) => items.reduce((s, it, i) => s + it.duration + (i < items.length - 1 ? it.breakAfter : 0), 0)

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
      <SheetContent className="h-[92dvh]">
        {mode.kind === 'list' && (
          <>
            <SheetHeader>
              <SheetTitle>Шаблони</SheetTitle>
              <p className="text-muted-foreground text-sm">Тисни на шаблон, щоб поставити його на {formatLong(date).toLowerCase()}</p>
            </SheetHeader>
            <SheetBody className="flex-1">
              {!templates.length && <EmptyState emoji="🧩" title="Шаблонів ще нема" text="Створи блок, наприклад «Ранкова рутина»: стопи → плечі → обличчя → сніданок" />}
              {templates.map((t) => (
                <div key={t.id} className="bg-card flex items-center gap-3 rounded-xl border p-3" style={{ borderLeft: `4px solid ${t.color}` }}>
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setMode({ kind: 'apply', tpl: t })}>
                    <span className="text-2xl">{t.emoji}</span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{t.name}</div>
                      <div className="text-muted-foreground text-xs">
                        {t.items.length} пункт(и) · {formatDuration(totalMin(t.items))}
                      </div>
                    </div>
                  </button>
                  <Button variant="ghost" size="icon" onClick={() => setMode({ kind: 'edit', tpl: t })} aria-label="Редагувати">
                    <Pencil />
                  </Button>
                </div>
              ))}
            </SheetBody>
            <Button size="lg" onClick={() => setMode({ kind: 'edit' })}>
              <Plus /> Новий шаблон
            </Button>
          </>
        )}
        {mode.kind === 'edit' && <TemplateEditor tpl={mode.tpl} habits={habits} onBack={() => setMode({ kind: 'list' })} />}
        {mode.kind === 'apply' && (
          <ApplyTemplate
            tpl={mode.tpl}
            date={date}
            defaultStart={defaultStart}
            onBack={() => setMode({ kind: 'list' })}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function ApplyTemplate({ tpl, date, defaultStart, onBack, onDone }: { tpl: Template; date: DateStr; defaultStart: number; onBack: () => void; onDone: () => void }) {
  const [start, setStart] = useState(defaultStart)
  let cursor = start
  return (
    <>
      <SheetHeader>
        <button onClick={onBack} className="text-muted-foreground -ml-1 flex items-center text-sm">
          <ChevronLeft className="size-4" /> Шаблони
        </button>
        <SheetTitle>
          {tpl.emoji} {tpl.name}
        </SheetTitle>
        <p className="text-muted-foreground text-sm">{formatLong(date)}</p>
      </SheetHeader>
      <SheetBody className="flex-1">
        <Field label="Початок блоку">
          <Input type="time" value={minToTime(start)} onChange={(e) => e.target.value && setStart(timeToMin(e.target.value))} />
        </Field>
        <div className="flex flex-col gap-1.5">
          {tpl.items.map((it, i) => {
            const s = cursor
            cursor += it.duration + it.breakAfter
            return (
              <div key={i}>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground w-11 tabular-nums">{minToTime(s)}</span>
                  <span>{it.emoji}</span>
                  <span className="flex-1">{it.title}</span>
                  <span className="text-muted-foreground">{formatDuration(it.duration)}</span>
                </div>
                {it.breakAfter > 0 && i < tpl.items.length - 1 && <div className="text-muted-foreground py-1 pl-14 text-xs">☕️ перерва {it.breakAfter} хв</div>}
              </div>
            )
          })}
        </div>
      </SheetBody>
      <Button
        size="lg"
        onClick={async () => {
          await applyTemplate(tpl, date, start)
          onDone()
        }}
      >
        Додати в день
      </Button>
    </>
  )
}

const emptyItem = (): TemplateItem => ({ title: '', emoji: '•', duration: 15, breakAfter: 0 })

function TemplateEditor({ tpl, habits, onBack }: { tpl?: Template; habits: Habit[]; onBack: () => void }) {
  const [name, setName] = useState(tpl?.name ?? '')
  const [emoji, setEmoji] = useState(tpl?.emoji ?? '🌅')
  const [color, setColor] = useState(tpl?.color ?? COLORS[0])
  const [items, setItems] = useState<TemplateItem[]>(tpl?.items ?? [emptyItem()])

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
      <SheetHeader>
        <button onClick={onBack} className="text-muted-foreground -ml-1 flex items-center text-sm">
          <ChevronLeft className="size-4" /> Шаблони
        </button>
        <SheetTitle>{tpl ? 'Редагувати шаблон' : 'Новий шаблон'}</SheetTitle>
      </SheetHeader>
      <SheetBody className="flex-1">
        <div className="flex gap-2">
          <Input className="w-14 text-center text-xl" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} />
          <Input placeholder="Назва, напр. Ранкова рутина" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Field label="Колір блоку">
          <ColorPicker value={color} onChange={setColor} />
        </Field>
        <Field label={`Пункти · разом ${formatDuration(totalMin(items))}`}>
          <div className="flex flex-col gap-2">
            {items.map((it, i) => (
              <div key={i} className="bg-muted/50 flex flex-col gap-2 rounded-lg border p-2.5">
                <div className="flex gap-2">
                  <Input className="w-11 px-1 text-center" value={it.emoji} onChange={(e) => upd(i, { emoji: e.target.value })} maxLength={4} />
                  <Input placeholder={`Пункт ${i + 1}`} value={it.title} onChange={(e) => upd(i, { title: e.target.value })} />
                  <div className="flex flex-col">
                    <button disabled={i === 0} onClick={() => move(i, -1)} className="disabled:opacity-20" aria-label="Вгору">
                      <ArrowUp className="size-4" />
                    </button>
                    <button disabled={i === items.length - 1} onClick={() => move(i, 1)} className="disabled:opacity-20" aria-label="Вниз">
                      <ArrowDown className="size-4" />
                    </button>
                  </div>
                  <button onClick={() => setItems((p) => p.filter((_, j) => j !== i))} aria-label="Прибрати пункт" className="text-muted-foreground">
                    <X className="size-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <NumberBox label="хв" value={it.duration} onChange={(v) => upd(i, { duration: Math.max(1, v) })} />
                  {i < items.length - 1 && <NumberBox label="хв перерва" value={it.breakAfter} onChange={(v) => upd(i, { breakAfter: Math.max(0, v) })} />}
                  {habits.length > 0 && (
                    <select
                      value={it.habitId ?? ''}
                      onChange={(e) => {
                        const h = habits.find((x) => x.id === Number(e.target.value))
                        upd(i, h ? { habitId: h.id, title: it.title || h.name, emoji: h.emoji, duration: h.duration } : { habitId: undefined })
                      }}
                      className="border-input h-8 min-w-0 flex-1 rounded-md border bg-background px-1 text-xs"
                    >
                      <option value="">без звички</option>
                      {habits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.emoji} {h.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ))}
            <Button variant="outline" onClick={() => setItems((p) => [...p, emptyItem()])}>
              <Plus /> Додати пункт
            </Button>
          </div>
        </Field>
      </SheetBody>
      <div className="flex gap-2">
        {tpl && (
          <Button variant="outline" size="lg" onClick={remove} aria-label="Видалити шаблон">
            <Trash2 className="text-destructive" />
          </Button>
        )}
        <Button size="lg" className="flex-1" disabled={!valid} onClick={save}>
          Зберегти
        </Button>
      </div>
    </>
  )
}

function NumberBox({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-1 whitespace-nowrap">
      <input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="border-input h-8 w-14 rounded-md border bg-background px-2 text-center"
      />
      <span className="text-muted-foreground text-xs">{label}</span>
    </label>
  )
}
