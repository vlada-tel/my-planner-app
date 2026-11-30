// Каркас апки: три таби і нижня панель навігації, як у звичайних iOS-апках
import { useEffect, useState } from 'react'
import { CalendarClock, Flame, LayoutDashboard } from 'lucide-react'
import { useData } from '@/lib/useData'
import { Dashboard } from '@/features/Dashboard'
import { Timeline } from '@/features/Timeline'
import { Habits } from '@/features/Habits'
import { cn } from '@/lib/utils'

type Tab = 'dashboard' | 'day' | 'habits'

const TABS: { id: Tab; label: string; icon: typeof Flame }[] = [
  { id: 'dashboard', label: 'Огляд', icon: LayoutDashboard },
  { id: 'day', label: 'День', icon: CalendarClock },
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
        <div className="mx-auto flex h-[49px] max-w-lg">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn('flex flex-1 flex-col items-center justify-center gap-[3px] text-[10px] font-medium', tab === id ? 'text-accent' : 'text-label-2')}
            >
              <Icon className="size-[25px]" strokeWidth={tab === id ? 2.2 : 1.7} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
