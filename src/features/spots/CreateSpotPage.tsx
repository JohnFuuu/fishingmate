import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { MapCanvas } from '@/components/MapCanvas'
import { Field, PageHeader, PrimaryButton } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { errorMessage } from '@/services/errors'
import type { LngLat, SpotVisibility } from '@/types'
import { useCreateSpot, useSpecies } from './queries'

const AREAS = ['North Shore', 'East Auckland', 'West Auckland', 'Central Auckland', 'Waitematā Harbour', 'South Auckland']

export function CreateSpotPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const species = useSpecies()
  const create = useCreateSpot()
  const [name, setName] = useState('')
  const [area, setArea] = useState(AREAS[0])
  const [description, setDescription] = useState('')
  const [accessNotes, setAccessNotes] = useState('')
  const [fish, setFish] = useState<string[]>([])
  const [visibility, setVisibility] = useState<SpotVisibility>('private')
  const [location, setLocation] = useState<LngLat | null>(null)
  const [errors, setErrors] = useState<{ name?: string; location?: string }>({})

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next = { name: name.trim() ? undefined : 'Give this spot a name.', location: location ? undefined : 'Tap the map to place a pin.' }
    setErrors(next)
    if (next.name || next.location || !location) return
    try {
      const spot = await create.mutateAsync({ name, area, description, accessNotes, species: fish, visibility, location })
      toast('Spot created — ready to plan an activity')
      navigate(`/activities/new?spotId=${spot.id}`)
    } catch (err) {
      toast(errorMessage(err))
    }
  }

  const toggleFish = (f: string) => setFish(xs => (xs.includes(f) ? xs.filter(x => x !== f) : [...xs, f]))

  return (
    <div>
      <PageHeader title="Create a spot" subtitle="Save a place for your next trip" back="/" />
      <form onSubmit={submit} className="form-layout" noValidate>
        <div>
          <span className="field-label">1. Choose a location</span>
          <div className="relative overflow-hidden rounded-2xl">
            <MapCanvas compact onPlace={p => { setLocation(p); setErrors(x => ({ ...x, location: undefined })) }} placed={location} />
            {!location && <span className="place-hint pointer-events-none"><Icon name="pin" />Tap map to place pin</span>}
          </div>
          <p className="field-help">{location ? `Pin placed · ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : 'You can adjust this later.'}</p>
          {errors.location && <p className="field-error" role="alert">{errors.location}</p>}
        </div>
        <div className="space-y-5">
          <span className="field-label">2. Add spot details</span>
          <Field label="Spot name" error={errors.name}><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My harbour ledge" /></Field>
          <Field label="Area"><select value={area} onChange={e => setArea(e.target.value)}>{AREAS.map(a => <option key={a}>{a}</option>)}</select></Field>
          <div>
            <span className="field-label">Fish here</span>
            <div className="filter-scroll">
              {species.data?.map(s => <button type="button" key={s.id} aria-pressed={fish.includes(s.commonName)} className={fish.includes(s.commonName) ? 'active' : ''} onClick={() => toggleFish(s.commonName)}>{s.commonName}</button>)}
            </div>
          </div>
          <Field label="Notes (optional)"><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Gear tips, best tide, or a useful landmark…" rows={3} /></Field>
          <Field label="Access & safety (optional)"><textarea value={accessNotes} onChange={e => setAccessNotes(e.target.value)} placeholder="Parking, tracks, hazards…" rows={2} /></Field>
          <div>
            <span className="field-label">Visibility</span>
            <div className="choice-grid">
              {(['private', 'public'] as const).map(x => (
                <button type="button" key={x} aria-pressed={visibility === x} onClick={() => setVisibility(x)} className={`choice ${visibility === x ? 'active' : ''}`}>
                  <Icon name={x === 'private' ? 'lock' : 'eye'} size={20} />
                  <span><strong>{x === 'private' ? 'Private' : 'Public'}</strong><small>{x === 'private' ? 'Only you and activity members' : 'Visible in Discover'}</small></span>
                </button>
              ))}
            </div>
            {visibility === 'public' && <div className="warning coral"><Icon name="eye" size={18} /><span>Your exact spot location will be visible to everyone using FishingMate.</span></div>}
          </div>
          <PrimaryButton type="submit" disabled={create.isPending} className="w-full">{create.isPending ? 'Saving…' : 'Save spot & continue'}</PrimaryButton>
        </div>
      </form>
    </div>
  )
}
