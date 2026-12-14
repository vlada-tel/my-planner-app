// Поле вводу в стилі Primer: рамка 1px, заокруглення 8px
import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'placeholder:text-label-3 bg-surface border-line text-label flex h-11 w-full min-w-0 rounded-[8px] border px-3 text-[16px] outline-none focus:border-accent focus:ring-2 focus:ring-ring',
        className,
      )}
      {...props}
    />
  )
}

/** Поле всередині рядка списку: прозоре, без заливки */
function BareInput({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn('placeholder:text-label-3 min-w-0 flex-1 bg-transparent text-body outline-none', className)} {...props} />
}

export { Input, BareInput }
