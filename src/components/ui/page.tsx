// Сторінка в стилі макета F (Primer): шапка на сірішому фоні з рамкою знизу,
// зліва заголовок і підзаголовок, справа квадратні кнопки-іконки.
// Шапка «липка» (sticky): при скролі лишається зверху.
// 📖 sticky — елемент їде разом зі сторінкою, а дійшовши до краю, «прилипає»
import * as React from 'react'
import { cn } from '@/lib/utils'

function Page({
  title,
  subtitle,
  actions,
  below,
  children,
}: {
  title: string
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  /** те, що стоїть у шапці під заголовком (фільтри, перемикач днів) */
  below?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col">
      <header className="pt-safe bg-subtle hairline-b sticky top-0 z-30">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-[22px] leading-7 font-semibold">{title}</h1>
            {subtitle && <div className="text-label-2 truncate text-[12px]">{subtitle}</div>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        {below && <div className="px-4 pb-3.5">{below}</div>}
      </header>
      <div className="flex flex-col gap-3 px-4 pt-3.5">{children}</div>
    </div>
  )
}

/** Квадратна кнопка-іконка 32×32 у шапці. primary — синя (головна дія, наприклад «+») */
function NavIcon({ className, primary, ...props }: React.ComponentProps<'button'> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        'grid size-8 place-items-center rounded-[8px] border active:opacity-60 [&_svg]:size-4',
        primary ? 'bg-prim border-[rgb(var(--ink)/0.12)] text-white' : 'bg-btn border-line text-label',
        className,
      )}
      {...props}
    />
  )
}

export { Page, NavIcon }
