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
          className={cn('bg-bg border-line fixed inset-x-0 bottom-0 z-50 flex h-[94dvh] flex-col rounded-t-[14px] border-t outline-none', className)}
        >
          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/** Панель шторки: зліва дія (Скасувати/Назад), по центру назва, справа головна дія.
 *  Якщо зліва нічого нема — назва стоїть зліва, як у макеті («Нова подія  ✕») */
function SheetBar({ left, title, right }: { left?: React.ReactNode; title: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="border-line relative flex h-14 shrink-0 items-center justify-between border-b px-4">
      <div className="bg-label-4 absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full" />
      {left ? (
        <>
          <div className="z-10 min-w-16">{left}</div>
          <Drawer.Title className="absolute inset-x-24 truncate text-center text-[16px] font-semibold">{title}</Drawer.Title>
        </>
      ) : (
        <Drawer.Title className="min-w-0 truncate text-[17px] font-semibold">{title}</Drawer.Title>
      )}
      <div className="z-10 flex min-w-16 justify-end">{right}</div>
    </div>
  )
}

/** Нижня панель шторки з двома кнопками: «Скасувати» і головна дія */
function SheetFooter({ onCancel, onSubmit, submitLabel, disabled }: { onCancel: () => void; onSubmit: () => void; submitLabel: string; disabled?: boolean }) {
  return (
    <div className="pb-safe border-line grid shrink-0 grid-cols-[1fr_2fr] gap-2.5 border-t px-4 pt-3">
      <button type="button" onClick={onCancel} className="bg-btn h-12 rounded-[12px] text-[16px] font-semibold active:opacity-60">
        Скасувати
      </button>
      <button type="button" onClick={onSubmit} disabled={disabled} className="bg-prim h-12 rounded-[12px] text-[16px] font-semibold text-white active:opacity-60 disabled:opacity-40">
        {submitLabel}
      </button>
    </div>
  )
}

/** Кнопка-хрестик «закрити» для правого краю панелі */
function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Закрити" className="text-label-2 grid size-8 place-items-center active:opacity-50">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('pb-safe flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4', className)} {...props} />
}

function BarButton({ strong, className, ...props }: React.ComponentProps<'button'> & { strong?: boolean }) {
  return (
    <button
      type="button"
      className={cn('text-accent text-[15px] active:opacity-50 disabled:opacity-30', strong && 'font-semibold', className)}
      {...props}
    />
  )
}

export { Sheet, SheetBar, SheetBody, SheetFooter, CloseButton, BarButton }
