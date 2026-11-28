import { supabase } from './supabase'

export type AuthState =
  | { status: 'loading'; userId: null; email: null }
  | { status: 'signedOut'; userId: null; email: null }
  | { status: 'signedIn'; userId: string; email: string | null }

export const LOADING: AuthState = { status: 'loading', userId: null, email: null }
export const SIGNED_OUT: AuthState = { status: 'signedOut', userId: null, email: null }

/** Calls `onChange` with the current auth state now and on every change. Returns an unsubscribe function. */
export function subscribeToAuth(onChange: (s: AuthState) => void): () => void {
  const emit = (session: { user: { id: string; email?: string } } | null) =>
    onChange(session ? { status: 'signedIn', userId: session.user.id, email: session.user.email ?? null } : SIGNED_OUT)
  supabase.auth.getSession().then(({ data }) => emit(data.session)).catch(() => emit(null))
  const { data } = supabase.auth.onAuthStateChange((_event, session) => emit(session))
  return () => data.subscription.unsubscribe()
}

/** Emails a magic link (also creates the account on first use). The link returns to /auth/callback?next=… */
export async function sendMagicLink(email: string, next: string): Promise<void> {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
  const emailRedirectTo = `${window.location.origin}${base}auth/callback?next=${encodeURIComponent(next)}`
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo, shouldCreateUser: true } })
  if (error) throw error
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
