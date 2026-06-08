import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database'
import { todayStr } from '../utils/date'

// ── helpers ──
function daysAgo(n: number): string {
  const d = new Date(); d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function getWeekRange() {
  const dates: string[] = []
  for (let i = 6; i >= 0; i--) dates.push(daysAgo(i))
  return dates
}

function getMonthDays(): string[] {
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth() + 1
  const days = new Date(y, m, 0).getDate()
  const dates: string[] = []
  for (let d = 1; d <= days; d++) {
    dates.push(`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`)
  }
  return dates
}

function dayLabel(dateStr: string): string {
  const weekdays = ['日','一','二','三','四','五','六']
  const d = new Date(dateStr)
  return weekdays[d.getDay()]
}

export default function StatsPage() {
  const today = todayStr()

  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) || []

  // ── computed stats ──
  const stats = useMemo(() => {
    const tasks = allTasks
    const total = tasks.length
    const done = tasks.filter(t => t.status === 'done').length
    const todo = tasks.filter(t => t.status === 'todo').length
    const inProgress = tasks.filter(t => t.status === 'in_progress').length
    const totalRate = total > 0 ? Math.round((done / total) * 100) : 0

    // Priority distribution
    const highTotal = tasks.filter(t => t.priority === 'high').length
    const highDone = tasks.filter(t => t.priority === 'high' && t.status === 'done').length
    const midTotal = tasks.filter(t => t.priority === 'medium').length
    const midDone = tasks.filter(t => t.priority === 'medium' && t.status === 'done').length
    const lowTotal = tasks.filter(t => t.priority === 'low').length
    const lowDone = tasks.filter(t => t.priority === 'low' && t.status === 'done').length

    // Today
    const todayTasks = tasks.filter(t => t.plannedDate === today)
    const todayDone = todayTasks.filter(t => t.status === 'done').length
    const todayRate = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0

    // Streak
    let streak = 0
    for (let i = 0; i < 365; i++) {
      const d = daysAgo(i)
      const dayTasks = tasks.filter(t => t.plannedDate === d)
      if (dayTasks.length > 0 && dayTasks.every(t => t.status === 'done')) streak++
      else break
    }

    // Weekly bars
    const weekDates = getWeekRange()
    const weekData = weekDates.map(d => {
      const dayTasks = tasks.filter(t => t.plannedDate === d)
      return {
        date: d,
        label: dayLabel(d),
        total: dayTasks.length,
        done: dayTasks.filter(t => t.status === 'done').length,
        isToday: d === today,
      }
    })

    // Monthly trend
    const monthDates = getMonthDays()
    const monthData = monthDates.map(d => {
      const dayTasks = tasks.filter(t => t.plannedDate === d)
      return {
        date: d,
        total: dayTasks.length,
        done: dayTasks.filter(t => t.status === 'done').length,
        isToday: d === today,
      }
    }).filter(d => d.total > 0 || d.isToday)

    // Most productive day of week
    const dowCounts = [0,0,0,0,0,0,0]
    const dowDones = [0,0,0,0,0,0,0]
    tasks.filter(t => t.status === 'done').forEach(t => {
      const dow = new Date(t.plannedDate).getDay()
      dowCounts[dow]++
      dowDones[dow]++
    })
    const dowLabels = ['日','一','二','三','四','五','六']
    const maxDow = Math.max(...dowCounts, 1)
    const bestDow = dowCounts.indexOf(Math.max(...dowCounts))

    return {
      total, done, todo, inProgress, totalRate,
      highTotal, highDone, midTotal, midDone, lowTotal, lowDone,
      todayTasks: todayTasks.length, todayDone, todayRate,
      streak,
      weekData,
      monthData,
      dowCounts, dowLabels, maxDow, bestDow,
    }
  }, [allTasks, today])

  const maxWeekTotal = Math.max(...stats.weekData.map(d => d.total), 1)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-5 pt-safe pt-10 pb-4">
        <p className="text-[13px] font-medium text-gray-400 uppercase tracking-wide">数据统计</p>
        <h1 className="text-[28px] font-extrabold text-gray-900 tracking-tight mt-0.5">工作概览</h1>
      </header>

      <div className="flex-1 overflow-y-auto hide-scrollbar px-4 pb-4 space-y-4">
        {/* Big numbers */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">总任务</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{stats.total}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              已完成 {stats.done} · 进行中 {stats.inProgress}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">完成率</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{stats.totalRate}%</p>
            <div className="h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-green-500 rounded-full transition-all duration-700"
                style={{ width: `${stats.totalRate}%` }} />
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">今日进度</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">
              {stats.todayDone}<span className="text-lg text-gray-300">/{stats.todayTasks}</span>
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {stats.todayTasks > 0 ? `${stats.todayRate}% 完成` : '暂无任务'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">连续完成</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{stats.streak}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">天</p>
          </div>
        </div>

        {/* Weekly bar chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3">本周任务</p>
          <div className="flex items-end justify-between gap-1.5" style={{ height: 100 }}>
            {stats.weekData.map(d => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className="w-full flex flex-col items-center gap-0.5 justify-end" style={{ height: '100%' }}>
                  {/* Done part */}
                  {d.done > 0 && (
                    <div
                      className="w-full max-w-[28px] rounded-t-md bg-green-500 transition-all duration-500"
                      style={{ height: `${(d.done / maxWeekTotal) * 70}%`, minHeight: d.done > 0 ? 8 : 0 }}
                    />
                  )}
                  {/* Remaining part */}
                  {d.total - d.done > 0 && (
                    <div
                      className="w-full max-w-[28px] bg-gray-200 rounded-t-md transition-all duration-500"
                      style={{ height: `${((d.total - d.done) / maxWeekTotal) * 70}%`, minHeight: 4 }}
                    />
                  )}
                  {d.total === 0 && (
                    <div className="w-full max-w-[28px] bg-gray-100 rounded-md" style={{ height: 4 }} />
                  )}
                </div>
                <span className={`text-[10px] font-semibold mt-1 ${d.isToday ? 'text-gray-900' : 'text-gray-400'}`}>
                  {d.label}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-3 text-[10px] text-gray-400 justify-center">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-500" />已完成</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-gray-300" />待完成</span>
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3">优先级分布</p>
          <div className="space-y-3">
            {[
              { label: '高优先级', color: 'bg-red-500', total: stats.highTotal, done: stats.highDone },
              { label: '中优先级', color: 'bg-blue-500', total: stats.midTotal, done: stats.midDone },
              { label: '低优先级', color: 'bg-gray-300', total: stats.lowTotal, done: stats.lowDone },
            ].map(p => {
              const pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : 0
              return (
                <div key={p.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                      <span className={`w-2.5 h-2.5 rounded-full ${p.color}`} />
                      {p.label}
                    </span>
                    <span className="text-[11px] text-gray-400">{p.done}/{p.total} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${p.color} rounded-full transition-all duration-700`}
                      style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Best day */}
        {stats.total > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3">每日产出分布</p>
            <div className="flex items-end justify-between gap-1" style={{ height: 64 }}>
              {stats.dowCounts.map((count, i) => {
                const pct = stats.maxDow > 0 ? (count / stats.maxDow) * 100 : 0
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[9px] font-bold text-gray-600">{count || ''}</span>
                    <div className="w-full max-w-[24px] rounded-t-md bg-gray-900 transition-all duration-500"
                      style={{ height: `${pct}%`, minHeight: count > 0 ? 4 : 1, opacity: count > 0 ? 0.9 : 0.15 }} />
                    <span className={`text-[10px] font-semibold ${i === stats.bestDow ? 'text-gray-900' : 'text-gray-400'}`}>
                      {stats.dowLabels[i]}
                    </span>
                  </div>
                )
              })}
            </div>
            {stats.bestDow >= 0 && (
              <p className="text-center text-[11px] text-gray-400 mt-2">
                周{stats.dowLabels[stats.bestDow]}产出最高 · {stats.dowCounts[stats.bestDow]} 个任务完成
              </p>
            )}
          </div>
        )}

        {/* Monthly trend */}
        {stats.monthData.length > 5 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3">本月趋势</p>
            <div className="relative" style={{ height: 48 }}>
              <svg width="100%" height="48" className="overflow-visible">
                {/* Grid lines */}
                {[0, 0.5, 1].map(y => (
                  <line key={y} x1="0" x2="100%" y1={y * 44 + 2} y2={y * 44 + 2}
                    stroke="#f0f0f3" strokeWidth="1" strokeDasharray="4 2" />
                ))}
                {/* Data line */}
                {stats.monthData.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#007aff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={stats.monthData.map((d, i) => {
                      const x = (i / (stats.monthData.length - 1)) * 100
                      const maxD = Math.max(...stats.monthData.map(dd => dd.done), 1)
                      const y = 46 - (d.done / maxD) * 44
                      return `${x},${y}`
                    }).join(' ')}
                  />
                )}
                {/* Today dot */}
                {(() => {
                  const todayIdx = stats.monthData.findIndex(d => d.isToday)
                  if (todayIdx < 0) return null
                  const maxD = Math.max(...stats.monthData.map(dd => dd.done), 1)
                  const x = (todayIdx / (stats.monthData.length - 1)) * 100
                  const y = 46 - (stats.monthData[todayIdx].done / maxD) * 44
                  return (
                    <circle cx={`${x}%`} cy={y} r="4" fill="#007aff" stroke="white" strokeWidth="2" />
                  )
                })()}
              </svg>
            </div>
            <div className="flex justify-between mt-1 text-[9px] text-gray-300">
              <span>{stats.monthData[0]?.date?.slice(5)}</span>
              <span>今天</span>
              <span>{stats.monthData[stats.monthData.length-1]?.date?.slice(5)}</span>
            </div>
          </div>
        )}

        <div className="h-8" />
      </div>
    </div>
  )
}
