import type { Task } from '../db/database'
import { formatTime, isOverdue } from '../utils/date'

const priorityDots: Record<string, string> = {
  high: 'bg-red-500',
  medium: 'bg-blue-500',
  low: 'bg-gray-300',
}

interface TaskCardProps {
  task: Task
  onToggle: () => void
  onClick: () => void
  onDelete: () => void
}

export default function TaskCard({ task, onToggle, onClick, onDelete }: TaskCardProps) {
  const isDone = task.status === 'done'
  const overdue = task.deadline && isOverdue(task.deadline) && !isDone

  return (
    <div
      onClick={onClick}
      className={`group flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white border pressable
        ${isDone ? 'border-gray-100 opacity-50' : 'border-gray-100 shadow-sm'}
        ${overdue ? 'border-red-200 bg-red-50/30' : ''}
        animate-in`}
    >
      {/* Check circle */}
      <button
        onClick={e => { e.stopPropagation(); onToggle() }}
        className={`w-[22px] h-[22px] rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all duration-200 ${
          isDone
            ? 'bg-green-500 border-green-500 scale-100'
            : 'border-gray-300 hover:border-blue-400 hover:scale-110'
        }`}
      >
        {isDone && (
          <svg className="w-3 h-3 text-white check-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          {/* Priority dot */}
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${priorityDots[task.priority]}`} />
          <p className={`text-[14px] font-medium truncate leading-snug ${
            isDone ? 'text-gray-400 line-through' : 'text-gray-800'
          }`}>
            {task.title}
          </p>
        </div>
        <div className="flex items-center gap-2.5 mt-1 ml-[7px]">
          {task.startTime && (
            <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
              {task.startTime}{task.endTime ? ` - ${task.endTime}` : ''}
            </span>
          )}
          {task.deadline && (
            <span className={`text-[11px] flex items-center gap-0.5 ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
              ⏰ {formatTime(task.deadline)}
            </span>
          )}
          {task.estimatedPomodoros > 0 && (
            <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
              🍅 {task.completedPomodoros}/{task.estimatedPomodoros}
            </span>
          )}
          {overdue && (
            <span className="text-[10px] font-bold text-red-500 bg-red-100 px-1.5 py-0.5 rounded-md">过期</span>
          )}
        </div>
      </div>

      {/* Delete — show on hover (touch: always subtle) */}
      <button
        onClick={e => { e.stopPropagation(); onDelete() }}
        className="w-7 h-7 rounded-full flex items-center justify-center text-gray-300 hover:text-red-400 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
