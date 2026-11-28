import { Navigate, Outlet, useLocation } from 'react-router'
import { AsyncState } from '@/components/AsyncState'
import { useMyProfile } from '@/features/profile/queries'
import { useAuth } from './AuthProvider'
import { safeNext } from '@/features/auth/safeNext'

const Spinner = () => <div className="loading-state" role="status"><span className="spinner" />Loading…</div>

/** Signed-in routes. Signed out → /sign-in; signed in without a profile → /onboarding. Both keep `next`. */
export function RequireAuth() {
  const auth = useAuth()
  const { pathname, search } = useLocation()
  const profile = useMyProfile()
  const next = encodeURIComponent(pathname + search)
  if (auth.status === 'loading') return <Spinner />
  if (auth.status === 'signedOut') return <Navigate to={`/sign-in?next=${next}`} replace />
  return (
    <AsyncState query={profile}>
      {p => (p ? <Outlet /> : <Navigate to={`/onboarding?next=${next}`} replace />)}
    </AsyncState>
  )
}

/** Onboarding needs a session but not a profile; users who already have one move on. */
export function RequireSessionOnly() {
  const auth = useAuth()
  const { pathname, search } = useLocation()
  const profile = useMyProfile()
  const next = safeNext(new URLSearchParams(search).get('next'))
  if (auth.status === 'loading') return <Spinner />
  if (auth.status === 'signedOut') return <Navigate to={`/sign-in?next=${encodeURIComponent(next === '/' ? pathname : next)}`} replace />
  return <AsyncState query={profile}>{p => (p ? <Navigate to={next} replace /> : <Outlet />)}</AsyncState>
}
