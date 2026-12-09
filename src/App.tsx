// Каркас апки: три таби і нижня панель навігації, як у звичайних iOS-апках
import { useEffect, useState } from 'react'
// Іконки таббару — Phosphor у стилі fill: суцільні фігури, як SF Symbols у таббарах iOS.
// Обведені (outline) іконки з напівпрозорим кольором темнішають там, де лінії перетинаються
import { CalendarDots, ChartPieSlice, Flame } from '@phosphor-icons/react'
import { useData } from '@/lib/useData'
import { Dashboard } from '@/features/Dashboard'
import { Timeline } from '@/features/Timeline'
import { Habits } from '@/features/Habits'
import { cn } from '@/lib/utils'

type Tab = 'dashboard' | 'day' | 'habits'

const TABS: { id: Tab; label: string; icon: typeof Flame }[] = [
  { id: 'dashboard', label: 'Огляд', icon: ChartPieSlice },
  { id: 'day', label: 'День', icon: CalendarDots },
  { id: 'habits', label: 'Звички', icon: Flame },
]

export default function App() {
  const [tab, setTab] = useState<Tab>(() => (sessionStorage.getItem('tab') as Tab) || 'dashboard')
  const data = useData()

  useEffect(() => {
    sessionStorage.setItem('tab', tab)
    window.scrollTo(0, 0)
  }, [tab])

  // Темна тема — автоматично за налаштуваннями телефона
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  return (
    // vaul-drawer-wrapper — цей шар зменшується позаду відкритої шторки, як на iOS
    <div vaul-drawer-wrapper="" className="bg-bg min-h-dvh">
      <main className="mx-auto max-w-lg pb-28">
        {tab === 'dashboard' && <Dashboard data={data} />}
        {tab === 'day' && <Timeline data={data} />}
        {tab === 'habits' && <Habits data={data} />}
      </main>
      {/* Таббар: напівпрозорий з розмиттям, активна вкладка — акцентним кольором */}
      <nav className="bar-blur hairline-t pb-safe fixed inset-x-0 bottom-0 z-40">
        <div className="mx-auto flex h-[50px] max-w-lg">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              // pt-[7px]: відступ іконки від верхнього краю таббару, як у системних апках
              // неактивні — суцільний sys-gray, а не напівпрозорий label-2
              className={cn('flex flex-1 flex-col items-center justify-start gap-[2px] pt-[7px] text-[10px] font-medium', tab === id ? 'text-accent' : 'text-sys-gray')}
            >
              <Icon size={26} weight="fill" />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
