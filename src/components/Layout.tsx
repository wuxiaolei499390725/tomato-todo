import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

const tabs = [
  { to: '/', label: '今日', icon: '☀️' },
  { to: '/plan', label: '计划', icon: '📅' },
  { to: '/stats', label: '统计', icon: '📊' },
  { to: '/tasks', label: '任务', icon: '📋' },
]

// iOS-style slide direction tracking
let prevIdx = 0
const routeOrder = ['/', '/plan', '/stats', '/tasks']

export default function Layout() {
  const location = useLocation()
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('right')

  useEffect(() => {
    const curIdx = routeOrder.indexOf(location.pathname)
    setSlideDir(curIdx >= prevIdx ? 'right' : 'left')
    prevIdx = curIdx
  }, [location.pathname])

  const slideClass = slideDir === 'right'
    ? 'animate-slide-from-right'
    : 'animate-slide-from-left'

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto bg-[#f5f5f7] relative overflow-hidden">
      {/* Page content */}
      <div
        key={location.pathname}
        className={`flex-1 overflow-hidden ${slideClass}`}
      >
        <Outlet />
      </div>

      {/* Floating tab bar */}
      <nav className="relative z-50 px-3 pb-safe">
        <div className="glass rounded-2xl shadow-lg border border-white/60 flex items-center px-1 py-1">
          {tabs.map(tab => {
            const isActive = tab.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(tab.to)

            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className="flex-1 flex flex-col items-center justify-center gap-1 min-h-[52px] relative pressable"
              >
                {isActive && (
                  <div className="absolute inset-1 bg-gray-100/80 rounded-xl transition-all duration-200" />
                )}
                <span className="text-lg relative z-10">{tab.icon}</span>
                <span className={`text-[10px] font-semibold relative z-10 transition-colors duration-200 ${
                  isActive ? 'text-gray-800' : 'text-gray-400'
                }`}>
                  {tab.label}
                </span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
