// Шторка знизу на базі vaul (саме на ньому зроблений Drawer у shadcn/ui).
// Як на iOS: тягнеш вниз — закривається, сторінка позаду зменшується,
// зверху панель «Скасувати — Заголовок — Готово».
import * as React from 'react'
import { Drawer } from 'vaul'
import { cn } from '@/lib/utils'

function Sheet({
  open,
  onOpenChange,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-[var(--overlay)]" />
        <Drawer.Content
          aria-describedby={undefined}
          className={cn('bg-bg fixed inset-x-0 bottom-0 z-50 flex h-[94dvh] flex-col rounded-t-[12px] outline-none', className)}
        >
          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/** Панель шторки: зліва дія (Скасувати/Назад), по центру назва, справа головна дія */
function SheetBar({ left, title, right }: { left?: React.ReactNode; title: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="relative flex h-14 shrink-0 items-center justify-between px-4">
      <div className="bg-label-4 absolute top-1.5 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full" />
      <div className="z-10 min-w-16">{left}</div>
      <Drawer.Title className="absolute inset-x-24 truncate text-center text-body font-semibold">{title}</Drawer.Title>
      <div className="z-10 flex min-w-16 justify-end">{right}</div>
    </div>
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('pb-safe flex flex-1 flex-col gap-6 overflow-y-auto px-4 pt-2', className)} {...props} />
}

function BarButton({ strong, className, ...props }: React.ComponentProps<'button'> & { strong?: boolean }) {
  return (
    <button
      type="button"
      className={cn('text-accent text-body active:opacity-50 disabled:opacity-30', strong && 'font-semibold', className)}
      {...props}
    />
  )
}

export { Sheet, SheetBar, SheetBody, BarButton }
