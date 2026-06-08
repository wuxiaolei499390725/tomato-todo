import { todayStr, getWeekDates } from '../utils/date'
import { useState } from 'react'

interface CalendarPickerProps {
  selected: string
  onChange: (date: string) => void
  datesWithTasks?: Set<string>
}

export default function CalendarPicker({ selected, onChange, datesWithTasks }: CalendarPickerProps) {
  const weekDates = getWeekDates()
  const today = todayStr()
  const [showMonth, setShowMonth] = useState(false)
  const [viewYear, setViewYear] = useState(new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(new Date().getMonth() + 1)

  // Build month calendar
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate()
  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay()

  const monthDates: string[] = []
  for (let i = 0; i < firstDayOfWeek; i++) monthDates.push('')
  for (let d = 1; d <= daysInMonth; d++) {
    monthDates.push(`${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  }

  return (
    <div>
      {/* Week strip */}
      <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-1">
        {weekDates.map(d => {
          const isSel = d === selected
          const isToday = d === today
          const hasTask = datesWithTasks?.has(d)
          return (
            <button
              key={d}
              onClick={() => onChange(d)}
              className={`flex-shrink-0 flex flex-col items-center w-12 py-2 rounded-xl text-xs transition-colors ${
                isSel ? 'bg-red-500 text-white' : isToday ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-600'
              }`}
            >
              <span className="text-[10px] opacity-70">
                {{ '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '0': '日' }[String(new Date(d).getDay())]}
              </span>
              <span className="font-bold mt-0.5">{new Date(d).getDate()}</span>
              {hasTask && <span className={`w-1 h-1 rounded-full mt-0.5 ${isSel ? 'bg-white' : 'bg-red-400'}`} />}
            </button>
          )
        })}
      </div>

      {/* Month toggle */}
      <button
        onClick={() => setShowMonth(!showMonth)}
        className="w-full mt-2 text-center text-xs text-gray-400 py-1"
      >
        {showMonth ? '收起月历 ▲' : '展开月历 ▼'}
      </button>

      {showMonth && (
        <div className="mt-2 p-3 bg-gray-50 rounded-xl">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-2">
            <button onClick={() => { if (viewMonth === 1) { setViewYear(viewYear - 1); setViewMonth(12) } else setViewMonth(viewMonth - 1) }}
              className="text-gray-500 px-2">◀</button>
            <span className="text-sm font-bold text-gray-700">{viewYear}年{viewMonth}月</span>
            <button onClick={() => { if (viewMonth === 12) { setViewYear(viewYear + 1); setViewMonth(1) } else setViewMonth(viewMonth + 1) }}
              className="text-gray-500 px-2">▶</button>
          </div>
          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {['一', '二', '三', '四', '五', '六', '日'].map(w => (
              <span key={w} className="text-[10px] text-gray-400 py-1">{w}</span>
            ))}
            {monthDates.map((d, i) => {
              if (!d) return <div key={`e-${i}`} />
              const isSel = d === selected
              const isToday = d === today
              const hasTask = datesWithTasks?.has(d)
              return (
                <button
                  key={d}
                  onClick={() => { onChange(d); setShowMonth(false) }}
                  className={`text-xs py-1 rounded-md transition-colors ${
                    isSel ? 'bg-red-500 text-white' : isToday ? 'bg-red-100 text-red-500 font-bold' : 'hover:bg-gray-100'
                  }`}
                >
                  {new Date(d).getDate()}
                  {hasTask && <span className="block w-1 h-1 mx-auto rounded-full bg-red-400 mt-0.5" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
