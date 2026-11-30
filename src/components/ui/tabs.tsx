// Сегментований перемикач (UISegmentedControl). Вибраний сегмент «їде» анімовано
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
  const i = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className={cn('bg-fill-3 relative grid h-8 w-full rounded-[9px] p-[2px]', className)} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      <div
        className="bg-segment absolute inset-y-[2px] left-[2px] rounded-[7px] shadow-[0_3px_8px_rgb(0_0_0/0.12),0_3px_1px_rgb(0_0_0/0.04)] transition-transform duration-200 ease-out"
        style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn('relative z-10 inline-flex items-center justify-center gap-1 text-footnote', value === o.value ? 'font-semibold' : 'font-medium')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
export { Segmented }
