// Сторінка з великим заголовком, як у нативних iOS-апках:
// при скролі великий заголовок ховається, а зверху з'являється маленький на розмитому фоні
import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

function Page({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setCollapsed(!e.isIntersecting), { rootMargin: '-52px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div className="flex flex-col">
      {/* компактний навбар */}
      <div className={cn('pt-safe fixed inset-x-0 top-0 z-30 transition-colors', collapsed ? 'bar-blur hairline-b' : 'bg-bg')}>
        <div className="mx-auto flex h-11 max-w-lg items-center justify-end px-4">
          <span className={cn('absolute inset-x-20 truncate text-center text-body font-semibold transition-opacity', collapsed ? 'opacity-100' : 'opacity-0')}>
            {title}
          </span>
          <div className="text-accent z-10 flex items-center gap-4">{actions}</div>
        </div>
      </div>
      <div className="pt-safe" />
      <div className="h-11" />
      {/* великий заголовок */}
      <div className="px-4 pb-2">
        <h1 ref={ref} className="text-large-title font-bold tracking-[0.01em]">
          {title}
        </h1>
        {subtitle && <div className="text-label-2 text-subhead">{subtitle}</div>}
      </div>
      <div className="flex flex-col gap-6 px-4 pt-2">{children}</div>
    </div>
  )
}

/** Іконка-кнопка в навбарі */
function NavIcon({ className, ...props }: React.ComponentProps<'button'>) {
  return <button type="button" className={cn('text-accent grid size-8 place-items-center active:opacity-50 [&_svg]:size-[22px]', className)} {...props} />
}

export { Page, NavIcon }
