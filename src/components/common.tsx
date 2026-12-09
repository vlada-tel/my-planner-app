// Дрібні спільні шматки інтерфейсу
import { cn } from '@/lib/utils'
import { COLOR_KEYS, colorVar, tint } from '@/lib/colors'
import { WEEKDAYS_SHORT } from '@/lib/date'

/** Ряд «пігулок» для швидкого вибору значення */
export function Chips<T extends string | number>({
  value,
  options,
  onChange,
  format = (v) => String(v),
}: {
  value: T
  options: T[]
  onChange: (v: T) => void
  format?: (v: T) => string
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          onClick={() => onChange(o)}
          className={cn(
            'h-8 rounded-full px-3.5 text-subhead font-medium transition-colors active:opacity-60',
            o === value ? 'bg-accent text-white' : 'bg-fill-3 text-label',
          )}
        >
          {format(o)}
        </button>
      ))}
    </div>
  )
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="grid grid-cols-5 gap-3">
      {COLOR_KEYS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          onClick={() => onChange(c)}
          className="mx-auto grid size-9 place-items-center rounded-full"
          style={{ boxShadow: value === c ? `0 0 0 2px var(--surface), 0 0 0 4px ${tint(c, 60)}` : undefined }}
        >
          <span className="size-9 rounded-full" style={{ background: colorVar(c) }} />
        </button>
      ))}
    </div>
  )
}

export function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="flex w-full gap-1.5">
      {WEEKDAYS_SHORT.map((d, i) => {
        const on = value.includes(i)
        return (
          <button
            key={d}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort())}
            className={cn('h-9 flex-1 rounded-full text-footnote font-semibold', on ? 'bg-accent text-white' : 'bg-fill-3 text-label')}
          >
            {d}
          </button>
        )
      })}
    </div>
  )
}

export const DURATIONS = [1, 10, 15, 20, 30, 40, 60]
export const formatDurChip = (m: number) => (m === 1 ? '1 хв' : m === 60 ? '1 год' : `${m} хв`)

/** Кружечок-чекбокс як у Нагадуваннях iOS */
export function CheckCircle({ checked, color, onClick, size = 26 }: { checked: boolean; color: string; onClick: () => void; size?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={checked ? 'Зняти відмітку' : 'Відмітити'}
      className="grid shrink-0 place-items-center rounded-full transition-transform active:scale-90"
      style={{
        width: size,
        height: size,
        background: checked ? colorVar(color) : 'transparent',
        boxShadow: checked ? undefined : `inset 0 0 0 1.5px var(--label-3)`,
      }}
    >
      {checked && (
        <svg viewBox="0 0 24 24" className="size-[58%] text-white" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </button>
  )
}

export function EmptyState({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-8 py-14 text-center">
      <div className="mb-1 text-5xl">{emoji}</div>
      <div className="text-title-3 font-semibold">{title}</div>
      <div className="text-label-2 text-subhead">{text}</div>
    </div>
  )
}

/** Квадратна іконка з емодзі на кольоровому фоні, як іконки в Налаштуваннях */
export function EmojiTile({ emoji, color, size = 30 }: { emoji: string; color: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-[8px]" style={{ width: size, height: size, background: colorVar(color), fontSize: size * 0.58 }}>
      {emoji}
    </span>
  )
}

/** Поле для емодзі у вигляді кольорової плитки */
export function EmojiInput({ value, color, onChange, size = 40 }: { value: string; color: string; onChange: (v: string) => void; size?: number }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={4}
      aria-label="Емодзі"
      className="shrink-0 rounded-[10px] text-center outline-none"
      style={{ width: size, height: size, background: colorVar(color), fontSize: size * 0.55 }}
    />
  )
}

/** Кільце прогресу, як кільця активності в iOS */
export function ProgressRing({ value, color, size = 44, stroke = 5, children }: { value: number; color: string; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tint(color, 22)} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colorVar(color)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, value))}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      {/* absolute + grid: вміст рівно по центру кола, незалежно від висоти рядка */}
      <span className="absolute inset-0 grid place-items-center leading-none">{children}</span>
    </span>
  )
}
