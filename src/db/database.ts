import Dexie, { type Table } from 'dexie'

export interface Task {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  status: 'todo' | 'in_progress' | 'done'
  plannedDate: string // YYYY-MM-DD
  deadline: string | null // ISO datetime
  startTime: string | null   // "HH:MM"
  endTime: string | null     // "HH:MM"
  assignee: string | null    // 分配给谁（用户名）
  estimatedPomodoros: number
  completedPomodoros: number
  order: number
  createdAt: string
  updatedAt: string
}

export interface User {
  name: string              // 用户名（主键）
  displayName: string       // 显示名
  color: string             // 甘特图颜色 hex
  order: number
}

export interface DailyPlan {
  date: string
  taskIds: string[]
  note: string
}

class TodoDB extends Dexie {
  tasks!: Table<Task, string>
  users!: Table<User, string>
  dailyPlans!: Table<DailyPlan, string>

  constructor() {
    super('TodoAppDB')
    this.version(3).stores({
      tasks: 'id, plannedDate, status, priority, deadline, assignee',
      users: 'name',
      dailyPlans: 'date',
    })
  }
}

export const db = new TodoDB()

// ── Default users ──
export const DEFAULT_USERS: User[] = [
  { name: 'me', displayName: '我', color: '#007aff', order: 0 },
]

export async function ensureDefaultUsers() {
  const count = await db.users.count()
  if (count === 0) {
    await db.users.bulkAdd(DEFAULT_USERS)
  }
}

// ── User colors for Gantt ──
export const USER_COLORS = [
  '#007aff', '#ff3b30', '#34c759', '#ff9500', '#af52de',
  '#ff2d55', '#5856d6', '#00c7be', '#ffcc00', '#8e8e93',
]
