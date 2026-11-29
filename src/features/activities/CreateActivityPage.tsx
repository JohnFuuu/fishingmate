import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { EmptyState, Field, PageHeader, PrimaryButton } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { aucklandLocalToUtc, toAucklandDateInput } from '@/lib/dates'
import { ServiceError, errorMessage } from '@/services/errors'
import type { ActivityVisibility } from '@/types'
import { useSpot, useSpotsInView } from '@/features/spots/queries'
import { REGION_BOUNDS } from '@/components/map/mapUtils'
import { useCreateActivity } from './queries'

const VISIBILITIES: { value: ActivityVisibility; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'friends', label: 'Friends' },
  { value: 'invite_only', label: 'Invite only' },
]

const tomorrow = () => toAucklandDateInput(new Date(Date.now() + 86_400_000).toISOString())

export function CreateActivityPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const spots = useSpotsInView({ bounds: REGION_BOUNDS })
  const preselected = useSpot(params.get('spotId') ?? '')
  const create = useCreateActivity()
  const [step, setStep] = useState<1 | 2>(params.get('spotId') ? 2 : 1)
  const [spotId, setSpotId] = useState(params.get('spotId') ?? '')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(tomorrow)
  const [startTime, setStartTime] = useState('06:00')
  const [endTime, setEndTime] = useState('09:00')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<ActivityVisibility>('public')
  const [max, setMax] = useState(5)
  const [errors, setErrors] = useState<{ title?: string; time?: string }>({})
  const spot = spots.data?.find(s => s.id === spotId) ?? (preselected.data?.id === spotId ? preselected.data : undefined)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next: typeof errors = {}
    if (!title.trim()) next.title = 'Give your activity a name.'
    let startsAt = '', endsAt = ''
    try {
      startsAt = aucklandLocalToUtc(date, startTime)
      endsAt = aucklandLocalToUtc(date, endTime)
      if (endsAt <= startsAt) next.time = 'The end time must be after the start time.'
      else if (new Date(startsAt).getTime() < Date.now()) next.time = 'Choose a start time in the future.'
    } catch { next.time = 'Enter a valid date and time.' }
    setErrors(next)
    if (next.title || next.time) return
    try {
      const a = await create.mutateAsync({ spotId, title, description, startsAt, endsAt, visibility, maxParticipants: max, spot: spot && { id: spot.id, name: spot.name, area: spot.area, visibility: spot.visibility } })
      toast('Activity created — your crew can now join')
      navigate(`/activities/${a.id}`)
    } catch (err) {
      if (err instanceof ServiceError && err.code === 'INVALID_TIME_RANGE') setErrors({ time: err.message })
      else toast(errorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader title="Create activity" subtitle={`Step ${step} of 2`} back={step === 2 ? () => setStep(1) : '/activities'} />
      <div className="progress"><i className="active" /><i className={step === 2 ? 'active' : ''} /></div>
      {step === 1 ? (
        <div className="narrow-form">
          <div className="section-title"><div><span>START WITH A SPOT</span><h2>Where are you fishing?</h2></div></div>
          <AsyncState query={spots} isEmpty={d => d.length === 0} empty={<EmptyState icon="pin" title="No spots yet" text="Create a spot first — every activity happens somewhere." />}>
            {list => (
              <div className="select-spots" role="radiogroup" aria-label="Spot">
                {list.map(s => (
                  <button key={s.id} role="radio" aria-checked={spotId === s.id} onClick={() => setSpotId(s.id)} className={spotId === s.id ? 'active' : ''}>
                    <div className="spot-icon"><Icon name={s.visibility === 'private' ? 'lock' : 'pin'} size={18} /></div>
                    <span><strong>{s.name}</strong><small>{s.area} · {s.visibility === 'private' ? 'Private' : 'Public'}</small></span>
                    <span className="radio" />
                  </button>
                ))}
              </div>
            )}
          </AsyncState>
          <Link to="/spots/new" className="secondary-btn mt-3 w-full"><Icon name="plus" size={18} />Create a new spot</Link>
          <PrimaryButton disabled={!spotId} onClick={() => setStep(2)} className="mt-6 w-full">Continue</PrimaryButton>
        </div>
      ) : (
        <form onSubmit={submit} className="narrow-form space-y-5" noValidate>
          <div className="selected-spot">
            <Icon name="pin" />
            <span><small>SELECTED SPOT</small><strong>{spot?.name ?? (spots.isPending || preselected.isPending ? 'Loading…' : 'Spot unavailable')}</strong></span>
            <button type="button" onClick={() => setStep(1)}>Change</button>
          </div>
          <Field label="Activity name" error={errors.title}><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Saturday sunrise session" /></Field>
          <Field label="Date"><input type="date" value={date} min={toAucklandDateInput(new Date().toISOString())} onChange={e => setDate(e.target.value)} /></Field>
          <div className="two-fields">
            <Field label="Start"><input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} /></Field>
            <Field label="End"><input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} /></Field>
          </div>
          {errors.time && <p className="field-error" role="alert">{errors.time}</p>}
          <p className="field-help">Times are Auckland local time.</p>
          <Field label="What’s the plan?"><textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Share meetup details, skill level, or what to bring…" /></Field>
          <div>
            <span className="field-label">Who can see this?</span>
            <div className="visibility-tabs">
              {VISIBILITIES.map(v => <button type="button" aria-pressed={visibility === v.value} onClick={() => setVisibility(v.value)} className={visibility === v.value ? 'active' : ''} key={v.value}>{v.label}</button>)}
            </div>
            {visibility === 'public' && spot?.visibility === 'private' && <div className="warning mt-3"><Icon name="lock" size={17} /><span>Only the general area is shown until someone joins.</span></div>}
          </div>
          <Field label="Maximum people">
            <div className="stepper">
              <button type="button" aria-label="Fewer people" onClick={() => setMax(Math.max(2, max - 1))}>−</button>
              <b>{max}</b>
              <button type="button" aria-label="More people" onClick={() => setMax(Math.min(12, max + 1))}>+</button>
            </div>
          </Field>
          <PrimaryButton type="submit" disabled={create.isPending || !spot} className="w-full">{create.isPending ? 'Creating…' : 'Create activity'}</PrimaryButton>
        </form>
      )}
    </div>
  )
}
