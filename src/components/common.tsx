// Дрібні спільні шматки інтерфейсу, зібрані з shadcn-примітивів
import { cn } from '@/lib/utils'
import { COLORS } from '@/lib/db'
import { WEEKDAYS_SHORT } from '@/lib/date'
import { Label } from './ui/label'

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

/** Ряд «чипів» для швидкого вибору значення */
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
            'h-8 rounded-full border px-3 text-sm transition-colors',
            o === value ? 'bg-primary text-primary-foreground border-primary' : 'bg-background',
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
    <div className="flex flex-wrap gap-2.5">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          onClick={() => onChange(c)}
          className={cn('size-8 rounded-full ring-offset-2 ring-offset-background', value === c && 'ring-2 ring-foreground')}
          style={{ background: c }}
        />
      ))}
    </div>
  )
}

export function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="flex gap-1.5">
      {WEEKDAYS_SHORT.map((d, i) => {
        const on = value.includes(i)
        return (
          <button
            key={d}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort())}
            className={cn(
              'h-9 flex-1 rounded-md border text-sm',
              on ? 'bg-primary text-primary-foreground border-primary' : 'bg-background',
            )}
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

/** Кружечок-чекбокс у стилі iOS */
export function CheckCircle({ checked, color, onClick, size = 28 }: { checked: boolean; color?: string; onClick: () => void; size?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={checked ? 'Зняти відмітку' : 'Відмітити'}
      className="grid shrink-0 place-items-center rounded-full border-2 transition-all active:scale-90"
      style={{ width: size, height: size, borderColor: color ?? 'var(--border)', background: checked ? color : 'transparent' }}
    >
      {checked && (
        <svg viewBox="0 0 24 24" className="size-[60%] text-white" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  )
}

export function EmptyState({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-8 py-16 text-center">
      <div className="text-5xl">{emoji}</div>
      <div className="font-semibold">{title}</div>
      <div className="text-muted-foreground text-sm">{text}</div>
    </div>
  )
}
