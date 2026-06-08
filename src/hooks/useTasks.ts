import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Task, type User } from '../db/database'
import { v4 as uuid } from 'uuid'
import { todayStr } from '../utils/date'

export function useTasks(date?: string) {
  const targetDate = date || todayStr()

  const tasks = useLiveQuery(
    () => db.tasks.where('plannedDate').equals(targetDate).sortBy('order'),
    [targetDate]
  )

  const allTasks = useLiveQuery(() => db.tasks.orderBy('deadline').toArray(), [])

  const addTask = async (data: Partial<Task>) => {
    const now = new Date().toISOString()
    const count = await db.tasks.where('plannedDate').equals(data.plannedDate || todayStr()).count()
    const task: Task = {
      id: uuid(),
      title: data.title || '',
      description: data.description || '',
      priority: data.priority || 'medium',
      status: 'todo',
      plannedDate: data.plannedDate || todayStr(),
      deadline: data.deadline || null,
      startTime: data.startTime || null,
      endTime: data.endTime || null,
      assignee: data.assignee || null,
      estimatedPomodoros: data.estimatedPomodoros || 0,
      completedPomodoros: 0,
      order: count,
      createdAt: now,
      updatedAt: now,
    }
    await db.tasks.add(task)
    // Update daily plan
    const plan = await db.dailyPlans.get(task.plannedDate)
    if (plan) {
      await db.dailyPlans.update(task.plannedDate, { taskIds: [...plan.taskIds, task.id] })
    } else {
      await db.dailyPlans.put({ date: task.plannedDate, taskIds: [task.id], note: '' })
    }
    return task
  }

  const updateTask = async (id: string, data: Partial<Task>) => {
    await db.tasks.update(id, { ...data, updatedAt: new Date().toISOString() })
  }

  const deleteTask = async (id: string) => {
    await db.tasks.delete(id)
    // Also remove from daily plan
    const allPlans = await db.dailyPlans.toArray()
    for (const plan of allPlans) {
      if (plan.taskIds.includes(id)) {
        await db.dailyPlans.update(plan.date, { taskIds: plan.taskIds.filter(tid => tid !== id) })
      }
    }
  }

  const toggleStatus = async (task: Task) => {
    const next: Task['status'] = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo'
    await updateTask(task.id, { status: next })
  }

  const copyFromDate = async (fromDate: string, toDate: string) => {
    const fromTasks = await db.tasks.where('plannedDate').equals(fromDate).toArray()
    const now = new Date().toISOString()
    const existingCount = await db.tasks.where('plannedDate').equals(toDate).count()

    const newTasks: Task[] = fromTasks.map((t, i) => ({
      ...t,
      id: uuid(),
      plannedDate: toDate,
      status: 'todo' as const,
      completedPomodoros: 0,
      assignee: t.assignee,
      order: existingCount + i,
      createdAt: now,
      updatedAt: now,
    }))
    await db.tasks.bulkAdd(newTasks)

    const plan = await db.dailyPlans.get(toDate)
    const newIds = newTasks.map(t => t.id)
    if (plan) {
      await db.dailyPlans.update(toDate, { taskIds: [...plan.taskIds, ...newIds] })
    } else {
      await db.dailyPlans.put({ date: toDate, taskIds: newIds, note: '' })
    }
  }

  return { tasks, allTasks, addTask, updateTask, deleteTask, toggleStatus, copyFromDate }
}

export function useDailyPlan(date?: string) {
  const targetDate = date || todayStr()

  const plan = useLiveQuery(() => db.dailyPlans.get(targetDate), [targetDate])

  const updateNote = async (note: string) => {
    const existing = await db.dailyPlans.get(targetDate)
    if (existing) {
      await db.dailyPlans.update(targetDate, { note })
    } else {
      await db.dailyPlans.put({ date: targetDate, taskIds: [], note })
    }
  }

  return { plan, updateNote }
}

export function useUsers() {
  const users = useLiveQuery(() => db.users.orderBy('order').toArray(), []) || []

  const addUser = async (name: string, displayName: string, color: string) => {
    const count = await db.users.count()
    await db.users.put({ name, displayName, color, order: count })
  }

  const deleteUser = async (name: string) => {
    await db.users.delete(name)
    // Unassign tasks from this user
    const tasks = await db.tasks.where('assignee').equals(name).toArray()
    for (const t of tasks) {
      await db.tasks.update(t.id, { assignee: null })
    }
  }

  const updateUser = async (name: string, data: Partial<User>) => {
    await db.users.update(name, data)
  }

  return { users, addUser, deleteUser, updateUser }
}
