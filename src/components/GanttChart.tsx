import type { Task } from '../db/database'

interface GanttChartProps {
  tasks: Task[]
  onTaskClick: (task: Task) => void
  onToggle: (task: Task) => void
}

const HOUR_START = 6
const HOUR_END = 22
const TOTAL_HOURS = HOUR_END - HOUR_START

const priorityStyle: Record<string, string> = {
  high: 'bg-red-500 border-red-300',
  medium: 'bg-blue-500 border-blue-300',
  low: 'bg-gray-400 border-gray-200',
}

function timeToFraction(time: string | null): number {
  if (!time) return 0
  const [h, m] = time.split(':').map(Number)
  return h + m / 60
}

export default function GanttChart({ tasks, onTaskClick, onToggle }: GanttChartProps) {
  const ganttTasks = tasks.filter(t => t.startTime)

  const rows: Task[][] = []
  for (const task of ganttTasks) {
    const start = timeToFraction(task.startTime)
    const end = timeToFraction(task.endTime || task.startTime!) + 0.25
    let placed = false
    for (const row of rows) {
      const overlaps = row.some(t => {
        const rs = timeToFraction(t.startTime)
        const re = timeToFraction(t.endTime || t.startTime!) + 0.25
        return start < re && end > rs
      })
      if (!overlaps) { row.push(task); placed = true; break }
    }
    if (!placed) rows.push([task])
  }

  const unscheduled = tasks.filter(t => !t.startTime)

  const ROW_H = 42
  const ROW_GAP = 4
  const HEADER_H = 24
  const ganttHeight = Math.max(160, rows.length * (ROW_H + ROW_GAP) + HEADER_H + 16)

  const hourLabels: string[] = []
  for (let h = HOUR_START; h <= HOUR_END; h++) hourLabels.push(`${h}:00`)

  const now = new Date()
  const nowFraction = now.getHours() + now.getMinutes() / 60
  const showNowLine = nowFraction >= HOUR_START && nowFraction <= HOUR_END
  const nowLeft = ((nowFraction - HOUR_START) / TOTAL_HOURS) * 100

  return (
    <div className="flex flex-col gap-4">
      {/* Chart */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="relative" style={{ height: ganttHeight }}>
          {/* Grid columns */}
          <div className="absolute inset-0 flex ml-14">
            {hourLabels.map((_, i) => (
              <div
                key={i}
                className="flex-1"
                style={{
                  borderRight: i % 2 === 0 ? '1px solid #e5e5ea' : '1px dashed #f0f0f3',
                }}
              />
            ))}
          </div>

          {/* Now line */}
          {showNowLine && (
            <div
              className="absolute top-0 bottom-0 w-px bg-red-400 z-10"
              style={{ left: `calc(${nowLeft}% + 3.5rem)` }}
            >
              <div className="w-2 h-2 rounded-full bg-red-500 -ml-[3px] -mt-1" />
            </div>
          )}

          {/* Hour labels */}
          <div className="absolute top-1 left-0 right-0 flex ml-14">
            {hourLabels.map((label, i) => (
              <div key={i} className="flex-1">
                {i % 2 === 0 && <span className="text-[9px] text-gray-400 pl-0.5">{label}</span>}
              </div>
            ))}
          </div>

          {/* Rows */}
          <div className="absolute top-5 left-0 right-0 bottom-1">
            {rows.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="absolute left-0 right-0"
                style={{ top: rowIdx * (ROW_H + ROW_GAP), height: ROW_H }}
              >
                {row.map(task => {
                  const start = timeToFraction(task.startTime)
                  const end = task.endTime ? timeToFraction(task.endTime) : start + 0.5
                  const left = ((start - HOUR_START) / TOTAL_HOURS) * 100
                  const width = Math.max(((end - start) / TOTAL_HOURS) * 100, 3)

                  return (
                    <button
                      key={task.id}
                      onClick={() => onTaskClick(task)}
                      onDoubleClick={() => onToggle(task)}
                      className={`absolute top-1 bottom-0 rounded-lg border shadow-sm
                        flex flex-col justify-center px-2.5 overflow-hidden pressable
                        ${priorityStyle[task.priority]}
                        ${task.status === 'done' ? 'opacity-40' : ''}`}
                      style={{ left: `calc(${left}% + 3.5rem)`, width: `calc(${width}% - 3.5rem)` }}
                    >
                      <span className="text-[10px] font-bold text-white truncate leading-tight">
                        {task.title}
                      </span>
                      <span className="text-[9px] text-white/70 truncate leading-tight">
                        {task.startTime}{task.endTime ? ` - ${task.endTime}` : ''}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Unscheduled */}
      {unscheduled.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h4 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2.5">⏳ 未安排时间</h4>
          <div className="space-y-1">
            {unscheduled.map(task => (
              <button
                key={task.id}
                onClick={() => onTaskClick(task)}
                className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-gray-50 pressable"
              >
                <button
                  onClick={e => { e.stopPropagation(); onToggle(task) }}
                  className={`w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                    task.status === 'done' ? 'bg-green-500 border-green-500' : 'border-gray-300'
                  }`}
                >
                  {task.status === 'done' && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <span className={`text-sm flex-1 text-left font-medium ${task.status === 'done' ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                  {task.title}
                </span>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  task.priority === 'high' ? 'bg-red-500' : task.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-300'
                }`} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
