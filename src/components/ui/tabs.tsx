// Сегментований перемикач у стилі shadcn Tabs (TabsList + TabsTrigger)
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
    <div className={cn('bg-muted text-muted-foreground inline-flex h-9 w-full items-center rounded-lg p-[3px]', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium transition-all',
            value === o.value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
export { Segmented }
