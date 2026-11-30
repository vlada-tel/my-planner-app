// Progress із shadcn/ui (без radix, той самий вигляд)
import { cn } from '@/lib/utils'

function Progress({ value = 0, className, indicatorClassName }: { value?: number; className?: string; indicatorClassName?: string }) {
  return (
    <div className={cn('bg-primary/15 relative h-2 w-full overflow-hidden rounded-full', className)}>
      <div className={cn('bg-primary h-full transition-all', indicatorClassName)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}
export { Progress }
