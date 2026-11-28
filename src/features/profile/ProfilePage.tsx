import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { AsyncState } from '@/components/AsyncState'
import { PageHeader } from '@/components/ui'
import { useNotifications } from '@/features/notifications/queries'
import { useCurrentProfile, useProfileStats } from './queries'

export function ProfilePage() {
  const profile = useCurrentProfile()
  const stats = useProfileStats()
  const unread = useNotifications().data?.filter(n => !n.readAt).length ?? 0
  return (
    <div>
      <PageHeader title="Profile" />
      <div className="page-pad max-w-3xl">
        <AsyncState query={profile}>
          {p => (
            <div className="profile-hero">
              <Avatar name={p.displayName} size="lg" />
              <div><h2>{p.displayName}</h2><p>{p.homeArea}, Auckland</p>{p.bio && <span>{p.bio}</span>}</div>
              {/* Profile editing arrives with auth in P2. */}
              <button className="small-outline" disabled>Edit</button>
            </div>
          )}
        </AsyncState>
        <div className="stats">
          <div><b>{stats.data?.spots ?? '–'}</b><span>Spots</span></div>
          <div><b>{stats.data?.activities ?? '–'}</b><span>Activities</span></div>
          <div><b>{stats.data?.friends ?? '–'}</b><span>Friends</span></div>
        </div>
        <div className="menu-card">
          <Link to="/friends"><span className="menu-icon"><Icon name="users" /></span><span><strong>Friends</strong><small>Requests and your fishing crew</small></span><Icon name="chevron" /></Link>
          <Link to="/notifications"><span className="menu-icon"><Icon name="bell" /></span><span><strong>Notifications</strong><small>Activity updates and invites</small></span>{unread > 0 && <i className="menu-badge">{unread}</i>}<Icon name="chevron" /></Link>
          <button disabled><span className="menu-icon"><Icon name="lock" /></span><span><strong>Privacy</strong><small>Spot visibility and permissions · coming soon</small></span><Icon name="chevron" /></button>
          <button disabled><span className="menu-icon"><Icon name="settings" /></span><span><strong>Preferences</strong><small>Units, alerts and appearance · coming soon</small></span><Icon name="chevron" /></button>
        </div>
        <div className="safety-card"><Icon name="alert" /><div><strong>Fish safe, come home safe</strong><p>Always check the marine forecast and tell someone your plan.</p></div></div>
      </div>
    </div>
  )
}
