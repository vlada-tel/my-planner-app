// Вибір емодзі: шторка-панель поверх форми, як у макеті «Вибір емодзі».
// Зверху вкладки категорій (перша — «Всі»), нижче «Недавні» і сітка.
// Пошуку нема свідомо — так попросили в макеті.
// 📖 Portal (портал) — React малює панель не там, де стоїть кнопка,
// а всередині шторки, щоб панель накрила всю шторку
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { CloseButton } from '@/components/ui/sheet'
import { tint } from '@/lib/colors'

const CATS: { icon: string; name: string; list: string }[] = [
  { icon: '💪', name: 'Спорт', list: '🏋️ 🏃 🚶 🧘 🚴 🏊 🤸 ⛹️ 🥊 🎾 🏓 ⚽ 🏀 🧗 🛹 ⛷️ 🏄 🤾 🧎 💪 🦵 🦶 🫀 🫁 ⏱️ 🎯 🏆 🥇 📏 ⚖️ 🔥 💦' },
  { icon: '🍎', name: 'Їжа', list: '🍎 🥑 🥦 🥕 🍌 🍓 🫐 🥗 🥣 🍳 🥚 🐟 🍗 🍚 🍝 🥛 🧃 ☕ 🍵 💧 🫖 🥤 🍫 🍰' },
  { icon: '✨', name: 'Догляд', list: '✨ 🧴 🧼 🪥 🛁 🚿 💆 💅 💄 🪞 🧖 🌸 🧽 🦷 👁️ 💤 🛌 😴 🌙 🌅 ☀️ 🧠 🫧 🌿' },
  { icon: '📚', name: 'Навчання', list: '📚 📖 📝 ✍️ 💻 🎨 🖌️ 🎧 🎹 🎸 🗣️ 🌍 🧮 🔬 📐 🎓 💡 🧩 📊 📈 🗂️ 📅 ⏰ 🎬' },
  { icon: '🌿', name: 'Дім', list: '🌿 🪴 🧹 🧺 🍽️ 🛒 🐶 🐱 🏠 🛏️ 🧸 🪟 🗑️ 🔧 🧾 💰 💳 📦 🚗 🚌 ✈️ 🌳 🌊 ⛰️' },
  { icon: '😀', name: 'Настрій', list: '😀 😊 🥰 😌 😎 🤩 🥳 😤 😢 🙏 ❤️ 💜 💙 💚 🧡 💛 🤍 ⭐ 🌈 🎉 🎁 🕯️ ☮️ 💫' },
]
const RECENT_KEY = 'recentEmoji'
const getRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
  } catch {
    return []
  }
}

/** Кнопка-плитка з емодзі. Тап — відкриває панель вибору всередині шторки */
export function EmojiButton({ value, color, onChange, size = 44 }: { value: string; color: string; onChange: (v: string) => void; size?: number }) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  return (
    <>
      <button
        type="button"
        aria-label="Обрати емодзі"
        onClick={(e) => setHost((e.currentTarget.closest('[data-vaul-drawer]') as HTMLElement) ?? document.body)}
        className="grid shrink-0 place-items-center rounded-[8px] border active:opacity-60"
        style={{ width: size, height: size, background: tint(color, 20), borderColor: tint(color, 55), fontSize: size * 0.55 }}
      >
        {value}
      </button>
      {host && createPortal(<EmojiPanel value={value} onPick={(v) => { onChange(v); setHost(null) }} onClose={() => setHost(null)} />, host)}
    </>
  )
}

function EmojiPanel({ value, onPick, onClose }: { value: string; onPick: (v: string) => void; onClose: () => void }) {
  const [cat, setCat] = useState(-1) // -1 = «Всі»
  const [recent] = useState(getRecent)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const pick = (e: string) => {
    localStorage.setItem(RECENT_KEY, JSON.stringify([e, ...getRecent().filter((x) => x !== e)].slice(0, 8)))
    onPick(e)
  }
  const shown = cat === -1 ? CATS : [CATS[cat]]
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end" onPointerDown={(e) => e.stopPropagation()}>
      <div className="absolute inset-0 bg-[var(--overlay)]" onClick={onClose} />
      <div className="bg-bg border-line relative flex h-[86%] flex-col rounded-t-[14px] border-t">
        <div className="border-line flex h-14 shrink-0 items-center justify-between border-b px-4">
          <span className="text-[17px] font-semibold">Емодзі</span>
          <CloseButton onClick={onClose} />
        </div>
        <div className="px-4 pt-3">
          <div className="bg-surface border-line grid grid-cols-7 gap-1 rounded-[8px] border p-[3px]">
            {[{ icon: 'Всі' }, ...CATS].map((c, i) => {
              const on = cat === i - 1
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCat(i - 1)}
                  className={cn(
                    'h-9 rounded-[6px] border text-[17px]',
                    on ? 'text-accent border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] text-[13px] font-semibold' : 'border-transparent',
                    i === 0 && 'text-[13px] font-semibold',
                  )}
                >
                  {c.icon}
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pt-2 pb-8">
          {cat === -1 && recent.length > 0 && <Group title="Недавні" list={recent} value={value} onPick={pick} />}
          {shown.map((c) => (
            <Group key={c.name} title={c.name} list={c.list.split(' ')} value={value} onPick={pick} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Group({ title, list, value, onPick }: { title: string; list: string[]; value: string; onPick: (e: string) => void }) {
  return (
    <div className="pt-3">
      <div className="text-label-2 pb-1.5 text-[11px] font-semibold tracking-wide uppercase">{title}</div>
      <div className="grid grid-cols-8 gap-1">
        {list.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onPick(e)}
            className={cn('grid aspect-square place-items-center rounded-[8px] border text-[24px] active:bg-fill-3', e === value ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_15%,transparent)]' : 'border-transparent')}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
