import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EmptyState } from '@/components/ui'
import { useAuth } from '@/app/AuthProvider'
import { safeNext } from './safeNext'

/** Landing page for magic links. supabase-js reads the tokens from the URL; we wait for the session then move on. */
export function AuthCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const auth = useAuth()
  const next = safeNext(params.get('next'))
  const [linkError] = useState(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1))
    return hash.get('error_description') ?? params.get('error_description')
  })
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => { if (auth.status === 'signedIn') navigate(next, { replace: true }) }, [auth.status, navigate, next])
  useEffect(() => { const t = window.setTimeout(() => setTimedOut(true), 8000); return () => window.clearTimeout(t) }, [])

  if (linkError || (timedOut && auth.status !== 'signedIn')) {
    return <EmptyState icon="alert" title="This sign-in link didn’t work" text={linkError ?? 'It may have expired or already been used. Request a new one.'}
      action={<Link to={`/sign-in?next=${encodeURIComponent(next)}`} className="retry-btn inline-block">Get a new link</Link>} />
  }
  return <div className="loading-state" role="status"><span className="spinner" />Signing you in…</div>
}
