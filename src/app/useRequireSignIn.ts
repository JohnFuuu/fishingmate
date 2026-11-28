import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from './AuthProvider'

/** Returns `ensure()`: true if signed in, otherwise sends the user to sign-in (returning here afterwards) and returns false. */
export function useRequireSignIn(): () => boolean {
  const { status } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return useCallback(() => {
    if (status === 'signedIn') return true
    navigate(`/sign-in?next=${encodeURIComponent(pathname + search)}`)
    return false
  }, [status, navigate, pathname, search])
}
