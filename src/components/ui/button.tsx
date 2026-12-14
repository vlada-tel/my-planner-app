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
        filled: 'bg-prim text-white border border-[rgb(var(--ink)/0.12)]',
        tinted: 'bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] text-accent',
        gray: 'bg-btn text-label border border-line',
        plain: 'text-accent',
        destructive: 'bg-[color-mix(in_srgb,var(--sys-red)_15%,transparent)] text-sys-red',
      },
      size: {
        sm: 'h-8 rounded-[6px] px-3 text-[13px]',
        md: 'h-10 rounded-[8px] px-4 text-[14px]',
        lg: 'h-12 rounded-[12px] px-5 text-[16px]',
        icon: 'size-8 rounded-[8px]',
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
