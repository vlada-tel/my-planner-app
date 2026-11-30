// Sheet із shadcn/ui (на базі Radix Dialog) — шторка знизу, як на iOS
import * as React from 'react'
import * as SheetPrimitive from '@radix-ui/react-dialog'
import { XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const Sheet = SheetPrimitive.Root
const SheetTrigger = SheetPrimitive.Trigger
const SheetClose = SheetPrimitive.Close

function SheetContent({ className, children, ...props }: React.ComponentProps<typeof SheetPrimitive.Content>) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
      <SheetPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'bg-background fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col gap-4 rounded-t-2xl border-t p-4 pb-safe shadow-lg outline-none',
          className,
        )}
        {...props}
      >
        <div className="bg-muted mx-auto -mt-1 h-1.5 w-10 shrink-0 rounded-full" />
        {children}
        <SheetPrimitive.Close className="absolute top-3 right-3 rounded-full p-1.5 opacity-70 hover:opacity-100">
          <XIcon className="size-5" />
          <span className="sr-only">Закрити</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}
function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1 pr-8', className)} {...props} />
}
function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title className={cn('text-foreground text-lg font-semibold', className)} {...props} />
}
function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('-mx-4 flex flex-col gap-4 overflow-y-auto px-4', className)} {...props} />
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetBody }
