import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AsyncState } from '@/components/AsyncState'
import { Field, PageHeader, PrimaryButton } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { AUCKLAND_AREAS } from '@/lib/validation'
import { errorMessage } from '@/services/errors'
import type { Profile } from '@/types'
import { useMyProfile, useUpdateProfile } from './queries'

export function EditProfilePage() {
  const profile = useMyProfile()
  return (
    <div>
      <PageHeader title="Edit profile" back="/profile" />
      <AsyncState query={profile}>{p => (p ? <EditForm profile={p} /> : null)}</AsyncState>
    </div>
  )
}

function EditForm({ profile }: { profile: Profile }) {
  const navigate = useNavigate()
  const toast = useToast()
  const update = useUpdateProfile()
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [homeArea, setHomeArea] = useState(profile.homeArea ?? AUCKLAND_AREAS[0])
  const [bio, setBio] = useState(profile.bio ?? '')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!displayName.trim()) { setError('Enter a display name.'); return }
    setError(null)
    try {
      await update.mutateAsync({ displayName: displayName.trim(), homeArea, bio: bio.trim() })
      toast('Profile saved')
      navigate('/profile')
    } catch (err) {
      toast(errorMessage(err))
    }
  }

  return (
    <form onSubmit={submit} className="narrow-form space-y-5" noValidate>
      <p className="field-help">Username: @{profile.username}</p>
      <Field label="Display name" error={error ?? undefined}><input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={50} /></Field>
      <Field label="Home area"><select value={homeArea} onChange={e => setHomeArea(e.target.value)}>{AUCKLAND_AREAS.map(a => <option key={a}>{a}</option>)}</select></Field>
      <Field label="About you (optional)"><textarea rows={3} value={bio} onChange={e => setBio(e.target.value)} maxLength={280} placeholder="What do you like to catch?" /></Field>
      <PrimaryButton type="submit" disabled={update.isPending} className="w-full">{update.isPending ? 'Saving…' : 'Save'}</PrimaryButton>
    </form>
  )
}
