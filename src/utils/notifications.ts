export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const result = await Notification.requestPermission()
  return result === 'granted'
}

export function sendNotification(title: string, options?: NotificationOptions) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  new Notification(title, {
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    ...options,
  })
}

export function scheduleReminder(taskId: string, title: string, deadline: string, minutesBefore: number) {
  const deadlineTime = new Date(deadline).getTime()
  const remindAt = deadlineTime - minutesBefore * 60 * 1000
  const delay = remindAt - Date.now()
  if (delay <= 0) return

  setTimeout(() => {
    sendNotification('⏰ 任务即将到期', {
      body: `"${title}" 将在 ${minutesBefore} 分钟后到期`,
      tag: `reminder-${taskId}`,
    })
  }, delay)
}
