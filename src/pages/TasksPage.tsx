import { useState, useMemo } from 'react'
import { useTasks } from '../hooks/useTasks'
import type { Task } from '../db/database'
import TaskCard from '../components/TaskCard'
import TaskForm from '../components/TaskForm'
import { isOverdue } from '../utils/date'

type Filter = 'all' | 'todo' | 'in_progress' | 'done' | 'overdue'

const filters: { key: Filter; label: string; icon: string }[] = [
  { key: 'all', label: '全部', icon: '📋' },
  { key: 'todo', label: '待办', icon: '○' },
  { key: 'in_progress', label: '进行中', icon: '▶' },
  { key: 'done', label: '已完成', icon: '✓' },
  { key: 'overdue', label: '已过期', icon: '⚠' },
]

export default function TasksPage() {
  const { allTasks, addTask, updateTask, deleteTask, toggleStatus } = useTasks()
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const taskList = allTasks || []

  const filtered = useMemo(() => {
    let result = taskList

    if (filter === 'todo') result = result.filter(t => t.status === 'todo')
    else if (filter === 'in_progress') result = result.filter(t => t.status === 'in_progress')
    else if (filter === 'done') result = result.filter(t => t.status === 'done')
    else if (filter === 'overdue') result = result.filter(t => t.status !== 'done' && isOverdue(t.deadline))

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
    }

    const priorityOrder = { high: 0, medium: 1, low: 2 }
    result.sort((a, b) => {
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) return priorityOrder[a.priority] - priorityOrder[b.priority]
      if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      if (a.deadline) return -1
      if (b.deadline) return 1
      return 0
    })

    return result
  }, [taskList, filter, search])

  const handleSave = async (data: Partial<Task>) => {
    if (editingTask) {
      await updateTask(editingTask.id, data)
    } else {
      await addTask(data)
    }
    // Form will close itself
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定删除吗？')) await deleteTask(id)
  }

  const counts = useMemo(() => ({
    all: taskList.length,
    todo: taskList.filter(t => t.status === 'todo').length,
    in_progress: taskList.filter(t => t.status === 'in_progress').length,
    done: taskList.filter(t => t.status === 'done').length,
    overdue: taskList.filter(t => t.status !== 'done' && isOverdue(t.deadline)).length,
  }), [taskList])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-5 pt-safe pt-10 pb-4">
        <p className="text-[13px] font-medium text-gray-400 uppercase tracking-wide">任务管理</p>
        <h1 className="text-[28px] font-extrabold text-gray-900 tracking-tight mt-0.5">全部任务</h1>
      </header>

      {/* Search */}
      <div className="px-4">
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="搜索任务..."
            className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-2xl text-sm font-medium placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 mt-2.5 flex gap-1.5 overflow-x-auto hide-scrollbar">
        {filters.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex-shrink-0 flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-semibold transition-all pressable ${
              filter === f.key
                ? 'bg-gray-900 text-white shadow-md shadow-gray-900/10'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            <span>{f.icon}</span>
            <span>{f.label}</span>
            {counts[f.key] > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                filter === f.key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {counts[f.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto hide-scrollbar px-4 mt-3 pb-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-3">
              <span className="text-2xl">
                {filter === 'done' ? '🎉' : search ? '🔍' : '📭'}
              </span>
            </div>
            <p className="text-sm font-semibold text-gray-400">
              {search ? '没有匹配的任务' : filter === 'done' ? '还没有完成的任务' : '没有任务'}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {filtered.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={() => toggleStatus(task)}
                onClick={() => { setEditingTask(task); setShowForm(true) }}
                onDelete={() => handleDelete(task.id)}
              />
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <TaskForm
          initial={editingTask || undefined}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingTask(null) }}
        />
      )}
    </div>
  )
}
