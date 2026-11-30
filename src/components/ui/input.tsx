// Поле вводу. iOS-стиль: заливка замість рамки
import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'placeholder:text-label-3 bg-fill-3 text-label flex h-11 w-full min-w-0 rounded-[10px] px-3 text-body outline-none focus:ring-2 focus:ring-ring',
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
