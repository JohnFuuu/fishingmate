import { useEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { Icon } from '@/components/Icon'
import type { IconName } from '@/components/icons'
import { Avatar } from '@/components/Avatar'
import { useConversations } from '@/features/messages/queries'
import { useMyProfile } from '@/features/profile/queries'
import { useAuth } from './AuthProvider'

const NAV: { to: string; icon: IconName; label: string; match: (p: string) => boolean }[] = [
  { to: '/', icon: 'compass', label: 'Discover', match: p => p === '/' || p.startsWith('/spots') },
  { to: '/activities', icon: 'calendar', label: 'Activities', match: p => p.startsWith('/activities') },
  { to: '/messages', icon: 'message', label: 'Messages', match: p => p.startsWith('/messages') },
  { to: '/profile', icon: 'user', label: 'Profile', match: p => ['/profile', '/friends', '/notifications'].some(x => p.startsWith(x)) },
]

export function AppShell() {
  const { pathname, search } = useLocation()
  const auth = useAuth()
  const profile = useMyProfile()
  const signedIn = auth.status === 'signedIn'
  const conversations = useConversations()
  const unread = signedIn ? conversations.data?.reduce((n, c) => n + c.unreadCount, 0) ?? 0 : 0

  useEffect(() => { window.scrollTo?.({ top: 0 }) }, [pathname])

  // Every signed-in user needs a profile (username) before using the app, even on public pages.
  const needsOnboarding = signedIn && profile.isSuccess && profile.data === null && !['/onboarding', '/auth/callback', '/sign-in'].includes(pathname)

  const badge = (to: string) => (to === '/messages' && unread > 0 ? <i aria-label={`${unread} unread`}>{unread}</i> : null)
  const cls = (match: (p: string) => boolean) => (match(pathname) ? 'active' : '')

  return (
    <div className="app-shell">
      <aside className="desktop-nav">
        <div className="brand"><span><Icon name="wave" size={22} /></span><b>FishingMate</b></div>
        <nav aria-label="Main">
          {NAV.map(n => <NavLink key={n.to} to={n.to} className={cls(n.match)}><Icon name={n.icon} /><span>{n.label}</span>{badge(n.to)}</NavLink>)}
        </nav>
        {signedIn && profile.data ? (
          <Link to="/profile" className="nav-profile"><Avatar name={profile.data.displayName} size="sm" /><span><strong>{profile.data.displayName}</strong><small>{profile.data.homeArea}</small></span></Link>
        ) : auth.status === 'signedOut' ? (
          <Link to="/sign-in" className="nav-profile"><span><strong>Sign in</strong><small>Join activities and chat</small></span></Link>
        ) : null}
      </aside>
      <main>{needsOnboarding ? <Navigate to={`/onboarding?next=${encodeURIComponent(pathname + search)}`} replace /> : <Outlet />}</main>
      <nav className="mobile-nav" aria-label="Main">
        {NAV.map(n => <NavLink key={n.to} to={n.to} className={cls(n.match)}><span className="relative"><Icon name={n.icon} />{badge(n.to)}</span><small>{n.label}</small></NavLink>)}
      </nav>
    </div>
  )
}
