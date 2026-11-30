// Кнопки в стилі iOS. Базується на Button із shadcn/ui (cva-варіанти),
// але варіанти як у SwiftUI: filled, tinted, gray, plain.
import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-[opacity,transform] select-none active:opacity-60 disabled:pointer-events-none disabled:opacity-35 [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-[18px] outline-none',
  {
    variants: {
      variant: {
        filled: 'bg-accent text-white',
        tinted: 'bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] text-accent',
        gray: 'bg-fill-3 text-label',
        plain: 'text-accent',
        destructive: 'bg-[color-mix(in_srgb,var(--sys-red)_15%,transparent)] text-sys-red',
      },
      size: {
        sm: 'h-8 rounded-full px-3.5 text-subhead',
        md: 'h-11 rounded-xl px-4 text-body',
        lg: 'h-[50px] rounded-xl px-5 text-body',
        icon: 'size-9 rounded-full',
        bar: 'h-11 px-0 text-body font-normal', // текстові кнопки в навбарі
      },
    },
    defaultVariants: { variant: 'filled', size: 'md' },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp data-slot="button" type="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
