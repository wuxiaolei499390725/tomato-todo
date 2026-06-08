import { useState, useEffect } from 'react'
import { useTasks, useDailyPlan } from '../hooks/useTasks'
import type { Task } from '../db/database'
import { todayStr, formatDate } from '../utils/date'
import TaskForm from '../components/TaskForm'
import CalendarPicker from '../components/CalendarPicker'
import GanttChart from '../components/GanttChart'

export default function PlanPage() {
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const { tasks, addTask, updateTask, deleteTask, toggleStatus, copyFromDate } = useTasks(selectedDate)
  const { plan, updateNote } = useDailyPlan(selectedDate)
  const { tasks: allTasksData } = useTasks()

  const [note, setNote] = useState(plan?.note || '')
  const [showCopyMenu, setShowCopyMenu] = useState(false)
  const [viewMode, setViewMode] = useState<'gantt' | 'list'>('gantt')

  useEffect(() => { setNote(plan?.note || '') }, [plan?.note])

  const datesWithTasks = new Set<string>()
  if (allTasksData) allTasksData.forEach(t => datesWithTasks.add(t.plannedDate))

  const taskList = tasks || []
  const doneCount = taskList.filter(t => t.status === 'done').length
  const scheduledCount = taskList.filter(t => t.startTime).length
  const isToday = selectedDate === todayStr()

  const handleSave = async (data: Partial<Task>) => {
    if (editingTask) {
      await updateTask(editingTask.id, data)
    } else {
      await addTask({ ...data, plannedDate: selectedDate })
    }
    // Form will close itself
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定删除吗？')) await deleteTask(id)
  }

  const handleSaveNote = async () => { await updateNote(note) }

  const handleCopyFromYesterday = async () => {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() - 1)
    const yesterday = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await copyFromDate(yesterday, selectedDate)
    setShowCopyMenu(false)
  }

  const handleQuickTime = (task: Task, preset: 'morning' | 'afternoon' | 'evening') => {
    const presets = { morning: ['08:00', '11:00'], afternoon: ['13:00', '17:00'], evening: ['19:00', '22:00'] }
    const [start, end] = presets[preset]
    updateTask(task.id, { startTime: start, endTime: end })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-5 pt-safe pt-10 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-gray-400 uppercase tracking-wide">每日计划</p>
            <h1 className="text-[28px] font-extrabold text-gray-900 tracking-tight mt-0.5">
              {formatDate(selectedDate)}
            </h1>
          </div>
          {taskList.length > 0 && (
            <div className="flex items-center gap-0.5 bg-gray-100 rounded-xl p-0.5">
              <button
                onClick={() => setViewMode('gantt')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'gantt' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400'
                }`}
              >
                📊
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'list' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400'
                }`}
              >
                📋
              </button>
            </div>
          )}
        </div>

        {/* Stats pills */}
        {taskList.length > 0 && (
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[11px] text-gray-500">{doneCount}/{taskList.length} 完成</span>
            {scheduledCount > 0 && (
              <span className="text-[11px] text-gray-400">{scheduledCount} 已安排时间</span>
            )}
          </div>
        )}
      </header>

      {/* Calendar */}
      <div className="px-4">
        <CalendarPicker selected={selectedDate} onChange={setSelectedDate} datesWithTasks={datesWithTasks} />
      </div>

      {/* Toolbar */}
      <div className="px-4 mt-2.5 flex items-center gap-2">
        <button
          onClick={() => setShowCopyMenu(!showCopyMenu)}
          className="text-xs font-semibold text-gray-500 py-2 px-4 bg-gray-100 rounded-xl pressable"
        >
          📋 复制前一天
        </button>
        {isToday && (
          <button
            onClick={() => { setEditingTask(null); setShowForm(true) }}
            className="text-xs font-semibold py-2 px-4 bg-gray-900 text-white rounded-xl pressable ml-auto"
          >
            ＋ 添加
          </button>
        )}
      </div>

      {showCopyMenu && (
        <div className="px-4 mt-2">
          <div className="bg-blue-50 rounded-2xl p-3 flex items-center gap-2">
            <span className="text-xs text-blue-700 font-medium flex-1">
              复制前一天计划到 {formatDate(selectedDate)}？
            </span>
            <button onClick={() => setShowCopyMenu(false)} className="text-xs px-3 py-1.5 text-gray-500 pressable">取消</button>
            <button onClick={handleCopyFromYesterday} className="text-xs px-4 py-1.5 bg-blue-500 text-white rounded-xl font-bold pressable">确认</button>
          </div>
        </div>
      )}

      {/* Note */}
      <div className="px-4 mt-2.5">
        <input
          value={note}
          onChange={e => setNote(e.target.value)}
          onBlur={handleSaveNote}
          placeholder="写点备注…"
          className="w-full px-4 py-2.5 bg-yellow-50/80 border border-yellow-100 rounded-2xl text-xs font-medium placeholder:text-gray-300 focus:outline-none focus:border-yellow-300 transition-all"
        />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto hide-scrollbar px-4 mt-3 pb-4">
        {taskList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-3">
              <span className="text-2xl">📅</span>
            </div>
            <p className="text-sm font-semibold text-gray-400">还没有计划</p>
            <p className="text-xs text-gray-300 mt-1">设置任务时间段后在横道图中展示</p>
          </div>
        ) : viewMode === 'gantt' ? (
          <GanttChart
            tasks={taskList}
            onTaskClick={task => { setEditingTask(task); setShowForm(true) }}
            onToggle={toggleStatus}
          />
        ) : (
          <div className="space-y-1.5">
            {taskList.map(task => (
              <div
                key={task.id}
                onClick={() => { setEditingTask(task); setShowForm(true) }}
                className={`flex items-center gap-2.5 p-3 rounded-xl border pressable ${
                  task.status === 'done' ? 'bg-gray-50/50 border-gray-100' : 'bg-white border-gray-100 shadow-sm'
                }`}
              >
                <button
                  onClick={e => { e.stopPropagation(); toggleStatus(task) }}
                  className={`w-[20px] h-[20px] rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                    task.status === 'done' ? 'bg-green-500 border-green-500' : 'border-gray-300'
                  }`}
                >
                  {task.status === 'done' && (
                    <svg className="w-2.5 h-2.5 text-white check-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${task.status === 'done' ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {task.title}
                  </p>
                  {task.startTime && (
                    <p className="text-[11px] text-gray-400 mt-0.5">{task.startTime} - {task.endTime || '?'}</p>
                  )}
                </div>
                {!task.startTime && (
                  <div className="flex gap-0.5">
                    {([
                      { key: 'morning' as const, icon: '🌅' },
                      { key: 'afternoon' as const, icon: '☀️' },
                      { key: 'evening' as const, icon: '🌙' },
                    ]).map(p => (
                      <button
                        key={p.key}
                        onClick={e => { e.stopPropagation(); handleQuickTime(task, p.key) }}
                        className="w-7 h-7 rounded-lg bg-gray-100 text-sm pressable flex items-center justify-center"
                        title={`快速设为${p.key === 'morning' ? '上午' : p.key === 'afternoon' ? '下午' : '晚上'}`}
                      >
                        {p.icon}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={e => { e.stopPropagation(); handleDelete(task.id) }}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-gray-300 hover:text-red-400"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      {taskList.length > 0 && viewMode === 'gantt' && (
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between text-[10px] text-gray-400 bg-gray-50 rounded-xl px-3 py-2">
            <div className="flex items-center gap-3">
              <span>🕐 6:00–22:00</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2 rounded-sm bg-red-500" />高</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2 rounded-sm bg-blue-500" />中</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2 rounded-sm bg-green-500" />低</span>
            </div>
            <span>{scheduledCount}/{taskList.length} 已安排</span>
          </div>
        </div>
      )}

      {showForm && (
        <TaskForm
          initial={editingTask || { plannedDate: selectedDate }}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingTask(null) }}
        />
      )}
    </div>
  )
}
