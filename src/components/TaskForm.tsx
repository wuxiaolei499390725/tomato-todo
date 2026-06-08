import { useState } from 'react'
import type { Task } from '../db/database'
import { useUsers } from '../hooks/useTasks'
import { todayStr } from '../utils/date'

interface TaskFormProps {
  initial?: Partial<Task>
  onSave: (data: Partial<Task>) => void
  onClose: () => void
}

export default function TaskForm({ initial, onSave, onClose }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [priority, setPriority] = useState<Task['priority']>(initial?.priority || 'medium')
  const [deadline, setDeadline] = useState(initial?.deadline ? initial.deadline.slice(0, 16) : '')
  const [startTime, setStartTime] = useState(initial?.startTime || '')
  const [endTime, setEndTime] = useState(initial?.endTime || '')
  const [estimatedPomodoros, setEstimatedPomodoros] = useState(initial?.estimatedPomodoros || 0)
  const [plannedDate, setPlannedDate] = useState(initial?.plannedDate || todayStr())
  const [assignee, setAssignee] = useState(initial?.assignee || '')
  const [saving, setSaving] = useState(false)
  const { users } = useUsers()

  const canSave = title.trim().length > 0

  const handleSave = async () => {
    if (!canSave || saving) return
    setSaving(true)
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        startTime: startTime || null,
        endTime: endTime || null,
        estimatedPomodoros,
        assignee: assignee || null,
        plannedDate,
      })
      onClose()
    } catch {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col animate-slide-from-right">
      {/* Header */}
      <header className="flex items-center justify-between px-5 pt-safe pt-12 pb-3 border-b border-gray-100">
        <button onClick={onClose} className="text-blue-500 text-[17px] font-medium pressable py-2 px-1">
          取消
        </button>
        <h1 className="text-[17px] font-bold text-gray-900">
          {initial?.id ? '编辑任务' : '新建任务'}
        </h1>
        <button
          onClick={handleSave}
          disabled={!canSave || saving}
          className={`text-[17px] font-bold pressable py-2 px-1 ${
            canSave ? 'text-blue-500' : 'text-gray-300'
          }`}
        >
          {saving ? '保存中...' : '保存'}
        </button>
      </header>

      {/* Form fields */}
      <div className="flex-1 overflow-y-auto hide-scrollbar">
        {/* Title - largest, most prominent */}
        <div className="px-5 pt-6 pb-4">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="任务标题"
            autoFocus
            className="w-full text-[24px] font-bold text-gray-900 placeholder:text-gray-300 bg-transparent outline-none"
          />
          <p className="text-[12px] text-gray-400 mt-1 ml-0.5">
            写下你要完成的事情
          </p>
        </div>

        <div className="h-px bg-gray-100 mx-5" />

        {/* Description */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">📝 描述</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="添加更多细节（可选）"
            rows={3}
            className="w-full px-0 py-2 text-[15px] text-gray-700 placeholder:text-gray-300 bg-transparent outline-none resize-none border-b border-gray-100 focus:border-gray-300 transition-colors"
          />
        </div>

        {/* Priority */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-3">🎯 优先级</label>
          <div className="flex gap-3">
            {([
              { key: 'high' as const, label: '高', desc: '最重要', color: 'border-red-400 bg-red-50 text-red-700', dot: 'bg-red-500' },
              { key: 'medium' as const, label: '中', desc: '一般', color: 'border-blue-400 bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
              { key: 'low' as const, label: '低', desc: '不急', color: 'border-gray-300 bg-gray-50 text-gray-600', dot: 'bg-gray-400' },
            ]).map(p => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPriority(p.key)}
                className={`flex-1 py-3.5 rounded-xl border-2 transition-all pressable ${
                  priority === p.key ? p.color + ' shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-400'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  <span className={`w-3 h-3 rounded-full ${p.dot}`} />
                  <span className="text-[15px] font-bold">{p.label}</span>
                  <span className="text-[11px] opacity-60">{p.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="h-px bg-gray-100 mx-5" />

        {/* Assignee */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">👤 分配给</label>
          {users.length === 0 ? (
            <p className="text-[13px] text-gray-400 py-2">暂无用户，默认分配给自己</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAssignee('')}
                className={`px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all pressable ${
                  !assignee ? 'bg-blue-500 text-white shadow-sm' : 'bg-gray-100 text-gray-500'
                }`}
              >
                未分配
              </button>
              {users.map(u => (
                <button
                  key={u.name}
                  type="button"
                  onClick={() => setAssignee(u.name)}
                  className={`px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all pressable ${
                    assignee === u.name ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-500'
                  }`}
                  style={assignee === u.name ? { backgroundColor: u.color } : {}}
                >
                  {u.displayName}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Date */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">📅 计划日期</label>
          <input
            type="date"
            value={plannedDate}
            onChange={e => setPlannedDate(e.target.value)}
            className="w-full py-3 text-[15px] font-medium text-gray-700 bg-gray-50 rounded-xl px-4 outline-none focus:bg-gray-100 transition-colors"
          />
        </div>

        {/* Time range */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">⏱ 时间段</label>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="flex-1 py-3 text-[15px] font-medium text-gray-700 bg-gray-50 rounded-xl px-4 outline-none focus:bg-gray-100 transition-colors"
              placeholder="开始"
            />
            <span className="text-sm text-gray-400 font-medium">至</span>
            <input
              type="time"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              className="flex-1 py-3 text-[15px] font-medium text-gray-700 bg-gray-50 rounded-xl px-4 outline-none focus:bg-gray-100 transition-colors"
              placeholder="结束"
            />
          </div>
          {/* Quick presets */}
          <div className="flex gap-2 mt-2">
            {[
              { label: '🌅 上午', start: '08:00', end: '11:00' },
              { label: '☀️ 下午', start: '13:00', end: '17:00' },
              { label: '🌙 晚上', start: '19:00', end: '22:00' },
            ].map(p => (
              <button
                key={p.label}
                type="button"
                onClick={() => { setStartTime(p.start); setEndTime(p.end) }}
                className="flex-1 py-2 rounded-lg bg-gray-50 text-[11px] text-gray-500 font-medium pressable hover:bg-gray-100"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Deadline */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">⏰ 截止时间</label>
          <input
            type="datetime-local"
            value={deadline}
            onChange={e => setDeadline(e.target.value)}
            className="w-full py-3 text-[15px] font-medium text-gray-700 bg-gray-50 rounded-xl px-4 outline-none focus:bg-gray-100 transition-colors"
          />
          {deadline && (
            <button
              type="button"
              onClick={() => setDeadline('')}
              className="mt-1 text-[12px] text-red-400 pressable"
            >
              清除截止时间
            </button>
          )}
        </div>

        {/* Pomodoros */}
        <div className="px-5 py-4">
          <label className="block text-[12px] font-semibold text-gray-500 uppercase mb-2">🍅 预计番茄数</label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setEstimatedPomodoros(Math.max(0, estimatedPomodoros - 1))}
              className="w-12 h-12 rounded-xl bg-gray-100 text-gray-500 text-xl font-bold pressable flex items-center justify-center"
            >
              −
            </button>
            <span className="text-[32px] font-extrabold text-gray-900 min-w-[2ch] text-center">
              {estimatedPomodoros}
            </span>
            <button
              type="button"
              onClick={() => setEstimatedPomodoros(estimatedPomodoros + 1)}
              className="w-12 h-12 rounded-xl bg-red-100 text-red-500 text-xl font-bold pressable flex items-center justify-center"
            >
              +
            </button>
            <span className="text-sm text-gray-400">个番茄</span>
          </div>
        </div>

        {/* Save button at bottom for easy thumb reach */}
        <div className="px-5 py-4 pb-10">
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className={`w-full py-4 rounded-2xl text-[17px] font-bold pressable transition-all ${
              canSave
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            {saving ? '保存中...' : initial?.id ? '更新任务' : '创建任务'}
          </button>
        </div>
      </div>
    </div>
  )
}
