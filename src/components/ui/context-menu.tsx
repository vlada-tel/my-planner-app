// Контекстне меню як на iOS (довге натискання): фон розмивається,
// сам елемент «піднімається» поверх, поруч з'являється матове меню з діями.
import * as React from 'react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

export interface MenuItem {
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  destructive?: boolean
  /** роздільник-«щілина» перед пунктом, як групи в меню iOS */
  gapBefore?: boolean
}

export function ContextMenu({
  anchor,
  preview,
  items,
  onClose,
}: {
  /** прямокутник елемента, по якому затиснули */
  anchor: DOMRect | null
  preview: React.ReactNode
  items: MenuItem[]
  onClose: () => void
}) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!anchor) return setShown(false)
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [anchor])

  if (!anchor) return null

  const vw = window.innerWidth
  const vh = window.innerHeight
  const menuW = Math.max(220, Math.min(260, vw - 32)) // мінімальна ширина меню — 220
  const menuH = items.length * 48 + items.filter((i) => i.gapBefore).length * 8
  // меню під елементом, якщо влазить; інакше над ним
  const below = anchor.bottom + 12 + menuH < vh - 24
  const top = below ? anchor.bottom + 12 : Math.max(16, anchor.top - 12 - menuH)
  // притискаємо до того краю, з якого боку екрана елемент
  const leftSide = anchor.left + anchor.width / 2 < vw / 2
  const left = leftSide ? Math.max(16, anchor.left) : Math.min(vw - 16 - menuW, anchor.right - menuW)

  const close = () => {
    setShown(false)
    setTimeout(onClose, 150)
  }

  return createPortal(
    <div className="fixed inset-0 z-50" onClick={close} onContextMenu={(e) => e.preventDefault()}>
      <div
        className={cn('absolute inset-0 transition-opacity duration-200', shown ? 'opacity-100' : 'opacity-0')}
        style={{ background: 'var(--overlay)', WebkitBackdropFilter: 'blur(14px)', backdropFilter: 'blur(14px)' }}
      />
      {/* «піднятий» елемент */}
      <div
        className="pointer-events-none absolute transition-transform duration-200 ease-out"
        style={{ top: anchor.top, left: anchor.left, width: anchor.width, height: anchor.height, transform: shown ? 'scale(1.04)' : 'scale(1)' }}
      >
        {preview}
      </div>
      {/* меню */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'bar-blur absolute overflow-hidden rounded-[14px] shadow-[0_10px_40px_rgb(0_0_0/0.25)] transition-[opacity,transform] duration-200 ease-out',
          shown ? 'scale-100 opacity-100' : 'scale-90 opacity-0',
        )}
        style={{ top, left, width: menuW, transformOrigin: `${leftSide ? 'left' : 'right'} ${below ? 'top' : 'bottom'}` }}
      >
        {items.map((it, i) => (
          <React.Fragment key={i}>
            {it.gapBefore && <div className="bg-fill-3 h-2" />}
            <button
              type="button"
              onClick={() => {
                close()
                setTimeout(it.onSelect, 160)
              }}
              className={cn(
                'active:bg-fill-3 flex h-12 w-full items-center justify-between gap-3 px-4 text-left text-body',
                i > 0 && !it.gapBefore && 'hairline-t',
                it.destructive ? 'text-sys-red' : 'text-label',
              )}
            >
              <span>{it.label}</span>
              {it.icon && <span className="shrink-0 [&_svg]:size-5">{it.icon}</span>}
            </button>
          </React.Fragment>
        ))}
      </div>
    </div>,
    document.body,
  )
}
