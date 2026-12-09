// «Годинник» апки. На телефоні PWA може висіти відкритою годинами і днями:
// без цього лінія «зараз» стояла б на місці, а після півночі «сьогодні» лишалось би вчорашнім.
// Оновлюємося раз на 30 секунд і щоразу, коли апку повертають на екран.
// 📖 useSyncExternalStore — спосіб підписати React на щось «зовнішнє» (тут — на час)
import { useSyncExternalStore } from 'react'

let stamp = Math.floor(Date.now() / 30000)
const listeners = new Set<() => void>()

function bump() {
  const s = Math.floor(Date.now() / 30000)
  if (s !== stamp) {
    stamp = s
    listeners.forEach((l) => l())
  }
}

setInterval(bump, 5000)
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && bump())
window.addEventListener('focus', bump)

export function useNow() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => stamp,
  )
}
