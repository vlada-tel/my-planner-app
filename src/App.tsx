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
    <div className="mx-auto flex min-h-full max-w-lg flex-col">
      <main className="pt-safe flex-1 px-4 pb-28">
        {tab === 'dashboard' && <Dashboard data={data} />}
        {tab === 'day' && <Timeline data={data} />}
        {tab === 'habits' && <Habits data={data} />}
      </main>
      <nav className="bg-background/85 pb-safe fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-lg">
        <div className="mx-auto flex max-w-lg">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn('flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium', tab === id ? 'text-foreground' : 'text-muted-foreground')}
            >
              <Icon className="size-6" strokeWidth={tab === id ? 2.4 : 1.8} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
