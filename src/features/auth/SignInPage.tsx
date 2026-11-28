import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { EmptyState, Field, PageHeader, PrimaryButton } from '@/components/ui'
import { useAuth } from '@/app/AuthProvider'
import { sendMagicLink } from '@/services/auth'
import { errorMessage } from '@/services/errors'
import { safeNext } from './safeNext'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignInPage() {
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const navigate = useNavigate()
  const auth = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  useEffect(() => { if (auth.status === 'signedIn') navigate(next, { replace: true }) }, [auth.status, navigate, next])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!EMAIL.test(clean)) { setError('Enter a valid email address.'); return }
    setError(null)
    setSending(true)
    try { await sendMagicLink(clean, next); setSentTo(clean) } catch (err) { setError(errorMessage(err)) } finally { setSending(false) }
  }

  if (sentTo) {
    return (
      <div>
        <PageHeader title="Sign in" back="/" />
        <EmptyState icon="send" title="Check your email" text={`We sent a sign-in link to ${sentTo}. Open it on this device to continue.`}
          action={<button className="text-link mx-auto mt-4" onClick={() => setSentTo(null)}>Use a different email</button>} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Sign in" subtitle="Join your fishing crew" back="/" />
      <form onSubmit={submit} className="narrow-form space-y-5" noValidate>
        <p className="text-sm text-[#61767b]">Enter your email and we’ll send you a link to sign in — no password needed. New here? The same link creates your account.</p>
        <Field label="Email" error={error ?? undefined}>
          <input type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <PrimaryButton type="submit" disabled={sending} className="w-full"><Icon name="send" size={18} />{sending ? 'Sending…' : 'Email me a sign-in link'}</PrimaryButton>
      </form>
    </div>
  )
}
