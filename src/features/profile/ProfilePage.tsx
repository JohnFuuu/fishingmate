import { Link, useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { AsyncState } from '@/components/AsyncState'
import { PageHeader } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { signOut } from '@/services/auth'
import { errorMessage } from '@/services/errors'
import { useNotifications } from '@/features/notifications/queries'
import { useMyProfile, useProfileStats } from './queries'
import { useMySpotCount } from '@/features/spots/queries'
import { useAuth } from '@/app/AuthProvider'

export function ProfilePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const profile = useMyProfile()
  const stats = useProfileStats()
  const spotCount = useMySpotCount(useAuth().status === 'signedIn')
  const unread = useNotifications().data?.filter(n => !n.readAt).length ?? 0

  async function handleSignOut() {
    // Leave the protected page first, otherwise its guard redirects to sign-in when the session ends.
    navigate('/', { replace: true })
    try { await signOut(); toast('Signed out') } catch (e) { toast(errorMessage(e)) }
  }

  return (
    <div>
      <PageHeader title="Profile" />
      <div className="page-pad max-w-3xl">
        <AsyncState query={profile}>
          {p => p && (
            <div className="profile-hero">
              <Avatar name={p.displayName} size="lg" />
              <div><h2>{p.displayName}</h2><p>@{p.username}{p.homeArea ? ` · ${p.homeArea}` : ''}</p>{p.bio && <span>{p.bio}</span>}</div>
              <Link to="/profile/edit" className="small-outline">Edit</Link>
            </div>
          )}
        </AsyncState>
        <div className="stats" title="Activities and friends are demo numbers until they are connected">
          <div><b>{spotCount.data ?? '–'}</b><span>Spots</span></div>
          <div><b>{stats.data?.activities ?? '–'}</b><span>Activities (demo)</span></div>
          <div><b>{stats.data?.friends ?? '–'}</b><span>Friends (demo)</span></div>
        </div>
        <div className="menu-card">
          <Link to="/friends"><span className="menu-icon"><Icon name="users" /></span><span><strong>Friends</strong><small>Requests and your fishing crew</small></span><Icon name="chevron" /></Link>
          <Link to="/notifications"><span className="menu-icon"><Icon name="bell" /></span><span><strong>Notifications</strong><small>Activity updates and invites</small></span>{unread > 0 && <i className="menu-badge">{unread}</i>}<Icon name="chevron" /></Link>
          <button disabled><span className="menu-icon"><Icon name="lock" /></span><span><strong>Privacy</strong><small>Spot visibility and permissions · coming soon</small></span><Icon name="chevron" /></button>
          <button onClick={handleSignOut} aria-label="Sign out"><span className="menu-icon"><Icon name="user" /></span><span><strong>Sign out</strong><small>You can sign back in with your email</small></span></button>
        </div>
        <div className="safety-card"><Icon name="alert" /><div><strong>Fish safe, come home safe</strong><p>Always check the marine forecast and tell someone your plan.</p></div></div>
      </div>
    </div>
  )
}
