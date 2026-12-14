// Дрібні спільні шматки інтерфейсу (стиль макета F · Primer)
import { cn } from '@/lib/utils'
import { COLOR_KEYS, NEEDS_RING, colorVar, tint } from '@/lib/colors'
import { WEEKDAYS_SHORT } from '@/lib/date'
import { EmojiButton } from './emoji-picker'

/** Іконка вогника (одна на весь застосунок, щоб скрізь була однакова) */
export function FlameIcon({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 -2.4 24 24" fill="currentColor" aria-hidden="true" className={cn('shrink-0', className)}>
      <path d="M12 2c1.2 3.6 5 5.4 5 10.2A5 5 0 0 1 7 12c0-2 .9-3.3 1.9-4.3.2 1.8 1.2 2.8 2.4 3C11 7.5 10.8 4.8 12 2z" />
    </svg>
  )
}

/** Поле форми: підпис зверху, під ним вміст і (опційно) підказка */
export function Field({ label, hint, children, className }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-[13px] font-semibold">{label}</span>
      {children}
      {hint && <span className="text-label-2 text-[12px]">{hint}</span>}
    </div>
  )
}

/** Підсвічення «вибраного» в стилі Primer: акцентна рамка + легка заливка */
const ON = 'text-accent border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] font-semibold'
const OFF = 'bg-btn border-line text-label'

/** Ряд кнопок для швидкого вибору значення */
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
          className={cn('h-9 min-w-[54px] flex-1 rounded-[8px] border px-2.5 text-[13px] font-medium transition-colors active:opacity-60', o === value ? ON : OFF)}
        >
          {format(o)}
        </button>
      ))}
    </div>
  )
}

/** Палітра з 16 кольорів, два ряди по 8. Білий і чорний — з тонкою обводкою */
export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="grid grid-cols-8 justify-items-center gap-y-3 py-0.5">
      {COLOR_KEYS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          onClick={() => onChange(c)}
          className="size-[30px] rounded-full"
          style={{
            background: colorVar(c),
            boxShadow: [value === c && `0 0 0 2px var(--bg), 0 0 0 4px ${colorVar(c)}`, NEEDS_RING.includes(c) && 'inset 0 0 0 1px var(--border)'].filter(Boolean).join(', ') || undefined,
          }}
        />
      ))}
    </div>
  )
}

/** Дні тижня одним блоком-перемикачем (вибрати кілька) */
export function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="bg-surface border-line grid grid-cols-7 gap-1 rounded-[8px] border p-[3px]">
      {WEEKDAYS_SHORT.map((d, i) => {
        const on = value.includes(i)
        return (
          <button
            key={d}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort())}
            className={cn('h-8 rounded-[6px] border text-[13px]', on ? ON : 'text-label-2 border-transparent')}
          >
            {d}
          </button>
        )
      })}
    </div>
  )
}

/** Тривалість: «−  30 хв  +» з кроком 5 хв і швидкі варіанти під ним */
export function DurationStepper({ value, onChange, quick = [15, 30, 45, 60, 120] }: { value: number; onChange: (v: number) => void; quick?: number[] }) {
  const step = (d: number) => onChange(Math.max(5, Math.min(12 * 60, value + d)))
  const sq = 'bg-btn grid h-10 w-11 place-items-center rounded-[6px] text-[20px] active:opacity-60 disabled:opacity-30'
  return (
    <div className="flex flex-col gap-2">
      <div className="bg-surface border-line flex items-center justify-between rounded-[8px] border p-1">
        <button type="button" className={sq} onClick={() => step(-5)} disabled={value <= 5} aria-label="Мінус 5 хвилин">
          −
        </button>
        <div className="flex flex-col items-center leading-tight">
          <span className="text-[17px] font-semibold tabular-nums">{formatDurChip(value)}</span>
          <span className="text-label-2 text-[11px]">крок 5 хв</span>
        </div>
        <button type="button" className={sq} onClick={() => step(5)} aria-label="Плюс 5 хвилин">
          +
        </button>
      </div>
      <Chips value={value} options={quick} onChange={onChange} format={formatDurChip} />
    </div>
  )
}

export const DURATIONS = [1, 10, 15, 20, 30, 40, 60]
export const formatDurChip = (m: number) => {
  if (m < 60) return `${m} хв`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} год ${r} хв` : `${h} год`
}

/** Кружечок-чекбокс для подій у таймлайні: виконано — системний синій з галочкою */
export function CheckCircle({ checked, onClick, size = 22 }: { checked: boolean; color?: string; onClick: () => void; size?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={checked ? 'Зняти відмітку' : 'Відмітити'}
      className="grid shrink-0 place-items-center rounded-full transition-transform active:scale-90"
      style={{
        width: size,
        height: size,
        background: checked ? 'var(--prim)' : 'transparent',
        boxShadow: checked ? undefined : `inset 0 0 0 1.5px var(--label-3)`,
      }}
    >
      {checked && (
        <svg viewBox="0 0 24 24" className="size-[58%] text-white" fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </button>
  )
}

/** Кнопка відмітки звички (36px круг):
 *  виконано — синя заливка з білим вогником; частково — рамка кольору звички і дріб; нічого — сіра рамка */
export function HabitCheck({ done, target, color, onTap, label, size = 36 }: { done: number; target: number; color: string; onTap: () => void; label: string; size?: number }) {
  const complete = done >= target
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onTap()
      }}
      // окрема кнопка: довге натискання на ній не відкриває меню картки
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      className="grid shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums transition-transform active:scale-90"
      style={
        complete
          ? { width: size, height: size, background: 'var(--prim)', color: '#fff' }
          : done > 0 || target > 1
            ? { width: size, height: size, border: `1.5px solid ${colorVar(color)}`, background: tint(color, 12), color: colorVar(color) }
            : { width: size, height: size, border: '1.5px solid var(--border)' }
      }
    >
      {complete ? <FlameIcon size={Math.round(size * 0.66)} /> : target > 1 ? `${done}/${target}` : null}
    </button>
  )
}

export function EmptyState({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-8 py-14 text-center">
      <div className="mb-1 text-5xl">{emoji}</div>
      <div className="text-[17px] font-semibold">{title}</div>
      <div className="text-label-2 text-[14px]">{text}</div>
    </div>
  )
}

/** Квадратна іконка з емодзі на кольоровому фоні */
export function EmojiTile({ emoji, color, size = 30 }: { emoji: string; color: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: Math.round(size * 0.26), background: tint(color, 20), fontSize: size * 0.55 }}>
      {emoji}
    </span>
  )
}

/** Поле для емодзі: кольорова плитка, тап відкриває вибір емодзі */
export function EmojiInput({ value, color, onChange, size = 44 }: { value: string; color: string; onChange: (v: string) => void; size?: number }) {
  return <EmojiButton value={value} color={color} onChange={onChange} size={size} />
}

/** Кільце прогресу (лишилось для статистики) */
export function ProgressRing({ value, color, size = 44, stroke = 5, children }: { value: number; color: string; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tint(color, 22)} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colorVar(color)} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} className="transition-[stroke-dashoffset] duration-500" />
      </svg>
      <span className="absolute inset-0 grid place-items-center leading-none">{children}</span>
    </span>
  )
}
