import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { formatDatePill, formatTime } from '@/lib/dates'
import type { ActivitySummary } from '@/types'

export function spotsLeftLabel(a: ActivitySummary): string {
  if (a.spotsLeft == null) return 'Open'
  if (a.spotsLeft === 0) return 'Full'
  return `${a.spotsLeft} spot${a.spotsLeft === 1 ? '' : 's'} left`
}

export function ActivityCard({ activity: a, onToggleJoin, busy }: { activity: ActivitySummary; onToggleJoin: () => void; busy: boolean }) {
  const full = a.spotsLeft === 0
  return (
    <article className="activity-card">
      <Link to={`/activities/${a.id}`} className="block">
        <div className="flex items-start justify-between gap-3">
          <span className="date-pill">{formatDatePill(a.startsAt)}</span>
          <span className={`capacity ${a.spotsLeft === 1 ? 'urgent' : ''}`}>{spotsLeftLabel(a)}</span>
        </div>
        <h3>{a.title}</h3>
        <div className="meta-row"><Icon name="calendar" size={16} />{formatTime(a.startsAt)}<span>·</span>{a.spot.area}</div>
        {!a.spotVisible && <div className="private-note"><Icon name="lock" size={14} />Exact location visible after joining</div>}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex -space-x-2">{a.members.slice(0, 3).map(m => <Avatar key={m.userId} name={m.displayName} size="sm" />)}</div>
            <span className="ml-2 text-xs text-[#6b7a80]">{a.memberCount}{a.maxParticipants ? `/${a.maxParticipants}` : ''} going</span>
          </div>
          <Icon name="chevron" className="text-[#8a999d]" size={18} />
        </div>
      </Link>
      {a.viewerIsHost ? (
        <span className="join-btn joined">Hosting</span>
      ) : (
        <button disabled={busy || (!a.viewerIsMember && full)} onClick={onToggleJoin} className={`join-btn ${a.viewerIsMember ? 'joined' : ''}`}>
          {a.viewerIsMember ? 'Going ✓' : full ? 'Full' : 'Join'}
        </button>
      )}
    </article>
  )
}
