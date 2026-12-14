// Довге натискання (як на iOS): тримаєш ~0.45 с — спрацьовує дія.
// Якщо палець поїхав (скрол), натискання скасовується.
// Після довгого натискання звичайний «клік» гаситься, щоб не відкрилось ще щось.
import { useRef } from 'react'

export function useLongPress(onLongPress: (el: HTMLElement) => void, onClick?: () => void, ms = 450) {
  const timer = useRef<number | null>(null)
  const fired = useRef(false)
  const start = useRef<{ x: number; y: number } | null>(null)

  const clear = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = null
  }

  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false
      start.current = { x: e.clientX, y: e.clientY }
      const el = e.currentTarget as HTMLElement
      clear()
      timer.current = window.setTimeout(() => {
        fired.current = true
        navigator.vibrate?.(10) // на Android легка вібрація; iOS ігнорує
        onLongPress(el)
      }, ms)
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear()
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: (e: React.MouseEvent) => {
      if (fired.current) {
        e.preventDefault()
        e.stopPropagation()
        fired.current = false
        return
      }
      onClick?.()
    },
  }
}
