// Списки «inset grouped», як у Налаштуваннях iOS: секція з заголовком,
// білі заокруглені групи рядків і тонкі роздільники з відступом зліва
import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

function Section({ header, footer, children, className }: { header?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-1.5', className)}>
      {header && <h2 className="text-label-2 px-4 text-footnote uppercase">{header}</h2>}
      <div className="bg-surface overflow-hidden rounded-[10px]">{children}</div>
      {footer && <p className="text-label-2 px-4 text-footnote">{footer}</p>}
    </section>
  )
}

/** Рядок списку. Роздільник малюється над кожним рядком, крім першого */
function Row({
  children,
  className,
  onClick,
  chevron,
  inset = 16,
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
        'relative flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left',
        'before:bg-separator before:absolute before:top-0 before:right-0 before:left-[var(--inset)] before:h-px before:origin-top before:scale-y-50 first:before:hidden',
        onClick && 'cursor-pointer active:bg-fill-4',
        className,
      )}
      style={{ ['--inset' as string]: `${inset}px` }}
    >
      {children}
      {chevron && <ChevronRight className="text-label-3 -mr-1 size-5 shrink-0" />}
    </div>
  )
}

/** Рядок «підпис зліва — значення справа» */
function FieldRow({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Row className={className}>
      <span className="shrink-0">{label}</span>
      <div className="text-label-2 flex min-w-0 flex-1 items-center justify-end gap-2 text-right">{children}</div>
    </Row>
  )
}

export { Section, Row, FieldRow }
