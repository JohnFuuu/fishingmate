import type { AppNotification } from '@/types'
import { nowIso, run } from './mock/db'

export function listNotifications(): Promise<AppNotification[]> {
  return run('notifications.list', db =>
    db.notifications
      .filter(n => n.userId === db.viewerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ userId: _userId, ...n }) => n),
  )
}

export function markAllNotificationsRead(): Promise<void> {
  return run('notifications.markAllRead', db => {
    const now = nowIso()
    db.notifications.forEach(n => { if (n.userId === db.viewerId && !n.readAt) n.readAt = now })
  })
}
