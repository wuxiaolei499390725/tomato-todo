import { useState, useMemo, useEffect, useRef } from 'react'
import { useTasks, useUsers } from '../hooks/useTasks'
import { ensureDefaultUsers, type Task, type User } from '../db/database'
import { todayStr, getWeekDates } from '../utils/date'
import TaskForm from '../components/TaskForm'

// ── Time config ──
const HOUR_START = 6
const HOUR_END = 22
const TOTAL_HOURS = HOUR_END - HOUR_START
const ROW_HEIGHT = 52
const TIME_COL_W = 44

function timeToX(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return ((h - HOUR_START + m / 60) / TOTAL_HOURS) * 100
}

export default function TodayPage() {
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [showUserEditor, setShowUserEditor] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const isToday = selectedDate === todayStr()

  const { tasks, addTask, updateTask, toggleStatus } = useTasks(selectedDate)
  const { users, addUser, deleteUser } = useUsers()
  const { tasks: allTasksData } = useTasks()

  // Ensure default user exists
  useEffect(() => { ensureDefaultUsers() }, [])

  const taskList = tasks || []

  // Group tasks by assignee (user rows) + unassigned
  const userRows = useMemo(() => {
    const map = new Map<string | '__unassigned__', Task[]>()
    // Initialize all user rows
    for (const u of users) map.set(u.name, [])
    map.set('__unassigned__', [])

    for (const t of taskList) {
      const key = t.assignee && users.find(u => u.name === t.assignee) ? t.assignee : '__unassigned__'
      const arr = map.get(key) || []
      arr.push(t)
      if (!map.has(key) && key !== '__unassigned__') map.set(key, arr)
    }
    return map
  }, [taskList, users])

  // Build ordered row list: each user + unassigned (only if they have tasks)
  const rows: { key: string; user: User | null; tasks: Task[]; label: string; color: string }[] = []
  for (const u of users) {
    const t = userRows.get(u.name) || []
    if (t.length > 0 || isToday) {
      rows.push({ key: u.name, user: u, tasks: t, label: u.displayName, color: u.color })
    }
  }
  // Unassigned
  const unassigned = userRows.get('__unassigned__') || []
  if (unassigned.length > 0 || users.length === 0) {
    rows.push({ key: '__unassigned__', user: null, tasks: unassigned, label: '未分配', color: '#8e8e93' })
  }

  // Dates with tasks
  const datesWithTasks = useMemo(() => {
    const s = new Set<string>()
    allTasksData?.forEach(t => s.add(t.plannedDate))
    return s
  }, [allTasksData])

  // Scroll to current time
  useEffect(() => {
    if (isToday && scrollRef.current) {
      const now = new Date()
      const nowX = ((now.getHours() - HOUR_START + now.getMinutes() / 60) / TOTAL_HOURS) * 100
      const totalW = scrollRef.current.scrollWidth
      const viewW = scrollRef.current.clientWidth
      setTimeout(() => {
        scrollRef.current?.scrollTo({ left: Math.max(0, (nowX / 100) * totalW - viewW / 2), behavior: 'smooth' })
      }, 400)
    }
  }, [isToday, selectedDate])

  const weekDates = getWeekDates()
  const todayStr_val = todayStr()
  const doneCount = taskList.filter(t => t.status === 'done').length

  const handleSave = async (data: Partial<Task>) => {
    if (editingTask) await updateTask(editingTask.id, data)
    else await addTask({ ...data, plannedDate: selectedDate })
  }

  const handleToggle = async (task: Task) => { await toggleStatus(task) }

  const handleAddUser = async () => {
    const name = newUserName.trim()
    if (!name) return
    const colors = ['#007aff','#ff3b30','#34c759','#ff9500','#af52de','#5856d6','#ff2d55','#00c7be']
    const color = colors[users.length % colors.length]
    await addUser(name, name, color)
    setNewUserName('')
    setShowUserEditor(false)
  }

  const totalWidth = TOTAL_HOURS * 64 // px

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ── Header ── */}
      <header className="bg-white border-b border-gray-200 px-4 pt-safe pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-extrabold text-gray-900 tracking-tight">
              {new Date(selectedDate).getDate()}
              <span className="text-[22px] font-bold text-gray-600 ml-2">
                {['日','一','二','三','四','五','六'][new Date(selectedDate).getDay()]}
              </span>
            </h1>
            <p className="text-[12px] text-gray-400">{selectedDate.slice(0,7)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUserEditor(!showUserEditor)}
              className="px-3 py-1.5 rounded-full text-[12px] font-semibold bg-gray-100 text-gray-600 pressable flex items-center gap-1"
            >
              👥 {users.length}
            </button>
            {!isToday && (
              <button onClick={() => setSelectedDate(todayStr())}
                className="px-4 py-1.5 rounded-full text-[13px] font-semibold bg-red-50 text-red-500 pressable">
                今天
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 mt-1 pb-2 text-[11px] text-gray-400">
          <span>{taskList.length}个任务</span>
          {doneCount > 0 && <span className="text-green-600 font-medium">{doneCount}完成</span>}
        </div>
      </header>

      {/* ── Week strip ── */}
      <div className="bg-white border-b border-gray-100 px-2 py-1">
        <div className="flex">
          {weekDates.map(d => {
            const date = new Date(d); const sel = d === selectedDate
            const isT = d === todayStr_val; const hasT = datesWithTasks.has(d)
            return (
              <button key={d} onClick={() => setSelectedDate(d)}
                className={`flex-1 flex flex-col items-center py-1.5 rounded-xl transition-all pressable mx-0.5 ${
                  sel ? 'bg-red-500 shadow-md shadow-red-200' : 'hover:bg-gray-50'
                }`}>
                <span className={`text-[9px] font-semibold uppercase ${sel ? 'text-white/70' : 'text-gray-400'}`}>
                  {['日','一','二','三','四','五','六'][date.getDay()]}
                </span>
                <span className={`text-[13px] font-bold mt-0.5 ${sel ? 'text-white' : isT ? 'text-red-500' : 'text-gray-800'}`}>
                  {date.getDate()}
                </span>
                <span className={`w-1 h-1 rounded-full mt-0.5 ${hasT ? (sel ? 'bg-white' : 'bg-red-400') : 'bg-transparent'}`} />
              </button>
            )
          })}
        </div>
      </div>

      {/* ── User editor (expandable) ── */}
      {showUserEditor && (
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 animate-in">
          <p className="text-[10px] font-semibold text-gray-400 uppercase mb-2">团队成员</p>
          <div className="flex flex-wrap gap-2 mb-2">
            {users.map(u => (
              <span key={u.name} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold text-white"
                style={{ backgroundColor: u.color }}>
                {u.displayName}
                {users.length > 1 && (
                  <button onClick={() => deleteUser(u.name)} className="text-white/70 hover:text-white ml-0.5">×</button>
                )}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text" value={newUserName} onChange={e => setNewUserName(e.target.value)}
              placeholder="输入姓名" className="flex-1 px-3 py-2 rounded-lg text-[12px] border border-gray-200 outline-none focus:border-blue-400"
              onKeyDown={e => e.key === 'Enter' && handleAddUser()}
            />
            <button onClick={handleAddUser}
              className="px-4 py-2 rounded-lg bg-blue-500 text-white text-[12px] font-bold pressable">
              添加
            </button>
          </div>
        </div>
      )}

      {/* ── Multi-user Gantt ── */}
      <div ref={scrollRef} className="flex-1 overflow-auto hide-scrollbar">
        <div style={{ minWidth: totalWidth + 60 }}>
          {/* Hour header */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-200 flex">
            <div className="flex-shrink-0" style={{ width: TIME_COL_W + 16 }} />
            <div className="flex-1 flex relative" style={{ height: 28 }}>
              {Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => {
                const hour = HOUR_START + i
                return (
                  <div key={hour} className="flex-1 relative">
                    {i % 2 === 0 && (
                      <span className="absolute -left-2 top-1 text-[10px] font-medium text-gray-400">
                        {String(hour).padStart(2,'0')}:00
                      </span>
                    )}
                    {i % 2 === 0 && <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-200" />}
                  </div>
                )
              })}
            </div>
          </div>

          {/* User rows */}
          {rows.map((row) => (
            <div key={row.key} className="flex border-b border-gray-50 hover:bg-gray-50/30 transition-colors">
              {/* User label */}
              <div className="flex-shrink-0 flex items-center gap-2 py-2" style={{ width: TIME_COL_W + 16 }}>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 ml-3" style={{ backgroundColor: row.color }} />
                <span className="text-[11px] font-semibold text-gray-600 truncate">{row.label}</span>
              </div>

              {/* Timeline */}
              <div className="flex-1 relative" style={{ height: ROW_HEIGHT }}>
                {/* Hour grid lines */}
                {Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => (
                  <div key={i} className="absolute top-0 bottom-0 w-px bg-gray-100"
                    style={{ left: `${(i / TOTAL_HOURS) * 100}%` }} />
                ))}

                {/* Now line */}
                {isToday && (() => {
                  const now = new Date()
                  const x = ((now.getHours() - HOUR_START + now.getMinutes() / 60) / TOTAL_HOURS) * 100
                  if (x < 0 || x > 100) return null
                  return (
                    <div className="absolute top-0 bottom-0 z-20 pointer-events-none" style={{ left: `${x}%` }}>
                      <div className="w-px h-full bg-red-400" />
                    </div>
                  )
                })()}

                {/* Task blocks */}
                {row.tasks.filter(t => t.startTime).map(task => {
                  const left = timeToX(task.startTime!)
                  const right = task.endTime ? timeToX(task.endTime) : left + 4
                  const width = Math.max(right - left, 3)
                  const isDone = task.status === 'done'

                  return (
                    <button
                      key={task.id}
                      onClick={() => { setEditingTask(task); setShowForm(true) }}
                      className={`absolute top-2 bottom-2 rounded-md border border-white/30
                        flex flex-col justify-center px-2 overflow-hidden pressable
                        text-white ${isDone ? 'opacity-40' : 'shadow-sm'}`}
                      style={{
                        left: `${left}%`,
                        width: `${width}%`,
                        backgroundColor: row.color,
                      }}
                    >
                      <span className={`text-[10px] font-bold truncate leading-tight ${isDone ? 'line-through' : ''}`}>
                        {task.title}
                      </span>
                      <span className="text-[8px] text-white/70 truncate leading-tight">
                        {task.startTime}{task.endTime ? `-${task.endTime}` : ''}
                      </span>
                    </button>
                  )
                })}

                {/* Unscheduled dots */}
                {row.tasks.filter(t => !t.startTime).length > 0 && (
                  <div className="absolute top-1/2 -translate-y-1/2 right-2 flex items-center gap-1">
                    {row.tasks.filter(t => !t.startTime).map(task => (
                      <button
                        key={task.id}
                        onClick={() => handleToggle(task)}
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          task.status === 'done' ? 'bg-green-500 border-green-500' : 'border-gray-300'
                        }`}
                        title={task.title}
                      >
                        {task.status === 'done' && <span className="text-white text-[8px]">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Unscheduled task list */}
        {taskList.filter(t => !t.startTime).length > 0 && (
          <div className="px-4 py-3 border-t border-gray-200">
            <p className="text-[10px] font-semibold text-gray-400 uppercase mb-2">未排时间</p>
            <div className="flex flex-wrap gap-1.5">
              {taskList.filter(t => !t.startTime).map(task => {
                const user = task.assignee ? users.find(u => u.name === task.assignee) : null
                const color = user?.color || '#8e8e93'
                return (
                  <button
                    key={task.id}
                    onClick={() => { setEditingTask(task); setShowForm(true) }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium pressable ${
                      task.status === 'done' ? 'bg-gray-100 text-gray-400 line-through' : 'text-white'
                    }`}
                    style={task.status !== 'done' ? { backgroundColor: color } : {}}
                  >
                    {task.title}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom bar ── */}
      <div className="px-4 py-2 border-t border-gray-100 flex items-center gap-2">
        <button
          onClick={() => { setEditingTask(null); setShowForm(true) }}
          className="flex-1 py-3 rounded-2xl bg-gray-900 text-white font-semibold text-[15px] pressable shadow-lg shadow-gray-900/10"
        >
          ＋ 新建任务
        </button>
      </div>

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
