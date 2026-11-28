import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Field, PageHeader, PrimaryButton } from '@/components/ui'
import { AUCKLAND_AREAS, normalizeUsername, validateUsername } from '@/lib/validation'
import { ServiceError, errorMessage } from '@/services/errors'
import { useCreateProfile } from '@/features/profile/queries'
import { safeNext } from './safeNext'

export function OnboardingPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const create = useCreateProfile()
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [homeArea, setHomeArea] = useState<string>(AUCKLAND_AREAS[0])
  const [errors, setErrors] = useState<{ username?: string; displayName?: string; form?: string }>({})

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next = {
      username: validateUsername(username) ?? undefined,
      displayName: displayName.trim() ? undefined : 'Enter a display name.',
    }
    setErrors(next)
    if (next.username || next.displayName) return
    try {
      await create.mutateAsync({ username: normalizeUsername(username), displayName: displayName.trim(), homeArea })
      navigate(safeNext(params.get('next')), { replace: true })
    } catch (err) {
      if (err instanceof ServiceError && err.code === 'USERNAME_TAKEN') setErrors({ username: err.message })
      else setErrors({ form: errorMessage(err) })
    }
  }

  return (
    <div>
      <PageHeader title="Welcome to FishingMate" subtitle="Set up your profile" />
      <form onSubmit={submit} className="narrow-form space-y-5" noValidate>
        <Field label="Username" error={errors.username}>
          <input value={username} onChange={e => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" placeholder="e.g. mia_fishes" />
        </Field>
        <p className="field-help">Friends find you by this. 3–20 letters, numbers or underscores.</p>
        <Field label="Display name" error={errors.displayName}>
          <input value={displayName} onChange={e => setDisplayName(e.target.value)} autoComplete="name" maxLength={50} placeholder="e.g. Mia Chen" />
        </Field>
        <Field label="Home area">
          <select value={homeArea} onChange={e => setHomeArea(e.target.value)}>{AUCKLAND_AREAS.map(a => <option key={a}>{a}</option>)}</select>
        </Field>
        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
        <PrimaryButton type="submit" disabled={create.isPending} className="w-full">{create.isPending ? 'Saving…' : 'Create profile'}</PrimaryButton>
      </form>
    </div>
  )
}
