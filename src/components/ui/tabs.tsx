// Сегментований перемикач у стилі Primer (SegmentedControl):
// рамка навколо, вибраний сегмент — підсвічений акцентом з тонкою рамкою
import { cn } from '@/lib/utils'

function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: React.ReactNode }[]
  className?: string
}) {
  return (
    <div
      className={cn('bg-surface border-line grid h-9 w-full gap-1 rounded-[8px] border p-[3px]', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      {options.map((o) => {
        const on = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1 rounded-[6px] border text-[13px] transition-colors',
              on ? 'text-accent border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] font-semibold' : 'text-label-2 border-transparent',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
export { Segmented }
