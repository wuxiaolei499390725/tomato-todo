interface DailyProgressProps {
  total: number
  done: number
}

export default function DailyProgress({ total, done }: DailyProgressProps) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">今日进度</span>
        <span className="text-sm font-bold text-gray-800">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            pct === 100 ? 'bg-green-500' : 'bg-gray-900'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between mt-2 text-[11px] text-gray-400">
        <span>✓ {done} 完成</span>
        <span>{total} 总计</span>
      </div>
    </div>
  )
}
