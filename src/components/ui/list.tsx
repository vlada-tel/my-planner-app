// Картка-список у стилі Primer: рамка 1px, заокруглення 8px,
// заголовок картки — рядок на сірішому фоні, роздільники на всю ширину
import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

function Section({
  header,
  headerRight,
  footer,
  children,
  className,
}: {
  header?: React.ReactNode
  headerRight?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('flex flex-col gap-1.5', className)}>
      <div className="bg-surface border-line overflow-hidden rounded-[8px] border">
        {header && (
          <div className="bg-subtle border-line flex items-baseline justify-between gap-2 border-b px-3 py-2.5">
            <h2 className="text-[14px] font-semibold">{header}</h2>
            {headerRight && <span className="text-label-2 text-[12px]">{headerRight}</span>}
          </div>
        )}
        {children}
      </div>
      {footer && <p className="text-label-2 px-1 text-[12px]">{footer}</p>}
    </section>
  )
}

/** Рядок списку. Роздільник малюється над кожним рядком, крім першого.
 *  inset лишився для сумісності, але в Primer лінії йдуть на всю ширину */
function Row({
  children,
  className,
  onClick,
  chevron,
  inset: _inset,
  ...rest
}: Omit<React.ComponentProps<'div'>, 'onClick'> & {
  onClick?: (e: React.MouseEvent) => void
  chevron?: boolean
  inset?: number
}) {
  return (
    <div
      {...rest}
      role={onClick ? 'button' : rest.role}
      onClick={onClick}
      className={cn(
        'border-muted-fill relative flex min-h-11 w-full items-center gap-2.5 border-t px-3 py-2 text-left text-[14px] first:border-t-0',
        onClick && 'cursor-pointer active:bg-fill-4',
        className,
      )}
    >
      {children}
      {chevron && <ChevronRight className="text-label-3 -mr-1 size-4 shrink-0" />}
    </div>
  )
}

/** Рядок «підпис зліва — значення справа» */
function FieldRow({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Row className={className}>
      <span className="text-label-2 shrink-0">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right font-semibold">{children}</div>
    </Row>
  )
}

export { Section, Row, FieldRow }
