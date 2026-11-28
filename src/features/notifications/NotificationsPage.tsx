import { useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import type { IconName } from '@/components/icons'
import { AsyncState } from '@/components/AsyncState'
import { EmptyState, PageHeader } from '@/components/ui'
import { formatRelative } from '@/lib/dates'
import type { NotificationType } from '@/types'
import { useMarkAllRead, useNotifications } from './queries'

const STYLE: Record<NotificationType, [IconName, string]> = {
  activity_invite: ['users', 'coral'],
  friend_request: ['user', 'teal'],
  friend_request_result: ['user', 'teal'],
  activity_member_joined: ['users', 'teal'],
  activity_member_left: ['users', 'sand'],
  activity_cancelled: ['alert', 'coral'],
  activity_todo_changed: ['check', 'sand'],
  activity_reminder: ['wave', 'teal'],
}

export function NotificationsPage() {
  const navigate = useNavigate()
  const notifications = useNotifications()
  const markAll = useMarkAllRead()
  const anyUnread = notifications.data?.some(n => !n.readAt)
  return (
    <div>
      <PageHeader title="Notifications" subtitle="What’s happening with your crew" back="/profile" action={anyUnread ? <button onClick={() => markAll.mutate()} disabled={markAll.isPending} className="text-link">Mark all read</button> : undefined} />
      <div className="page-pad max-w-3xl">
        <AsyncState query={notifications} isEmpty={d => d.length === 0} empty={<EmptyState icon="bell" title="You’re all caught up" text="Invites, friend requests and activity updates show up here." />}>
          {list => (
            <div className="notification-list">
              {list.map(n => {
                const [icon, tone] = STYLE[n.type]
                return (
                  <button key={n.id} aria-disabled={!n.payload.href} onClick={() => n.payload.href && navigate(n.payload.href)} className={n.readAt ? '' : 'unread'}>
                    <span className={`notif-icon ${tone}`}><Icon name={icon} /></span>
                    <span><strong>{n.payload.text}</strong><small>{formatRelative(n.createdAt)}</small></span>
                    {!n.readAt && <i aria-label="Unread" />}
                  </button>
                )
              })}
            </div>
          )}
        </AsyncState>
      </div>
    </div>
  )
}
