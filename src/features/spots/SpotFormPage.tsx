import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { SpotMap } from '@/components/map/SpotMap'
import { Field, PageHeader, PrimaryButton } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { NotFoundPage } from '@/app/NotFoundPage'
import { getCurrentLocation } from '@/lib/geolocation'
import { AUCKLAND_AREAS } from '@/lib/validation'
import { errorMessage } from '@/services/errors'
import type { LngLat, LocationVisibility, Spot, SpotVisibility } from '@/types'
import { useCreateSpot, useSpecies, useSpot, useUpdateSpot } from './queries'
import { PlaceSearch } from './PlaceSearch'

const notFound = <NotFoundPage title="Spot not found" text="This spot doesn’t exist or isn’t yours to edit." />

export function CreateSpotPage() {
  return <SpotForm />
}

export function EditSpotPage() {
  const { spotId = '' } = useParams()
  const spot = useSpot(spotId)
  return <AsyncState query={spot} notFound={notFound}>{s => (s.isMine ? <SpotForm spot={s} /> : notFound)}</AsyncState>
}

const splitGear = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean)

function SpotForm({ spot }: { spot?: Spot }) {
  const navigate = useNavigate()
  const toast = useToast()
  const species = useSpecies()
  const create = useCreateSpot()
  const update = useUpdateSpot(spot?.id ?? '')
  const [name, setName] = useState(spot?.name ?? '')
  const [area, setArea] = useState<string>(spot?.area ?? AUCKLAND_AREAS[0])
  const [description, setDescription] = useState(spot?.description ?? '')
  const [accessNotes, setAccessNotes] = useState(spot?.accessNotes ?? '')
  const [gear, setGear] = useState(spot?.gear.join(', ') ?? '')
  const [fish, setFish] = useState<string[]>(spot?.species ?? [])
  const [visibility, setVisibility] = useState<SpotVisibility>(spot?.visibility ?? 'private')
  const [locationVisibility, setLocationVisibility] = useState<LocationVisibility>(spot?.locationVisibility ?? 'exact')
  const [location, setLocation] = useState<LngLat | null>(spot?.location ?? null)
  const [focus, setFocus] = useState<{ location: LngLat } | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const [mapFailed, setMapFailed] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; location?: string }>({})
  const saving = create.isPending || update.isPending

  const place = (p: LngLat) => { setLocation(p); setErrors(x => ({ ...x, location: undefined })) }

  async function useMyLocation() {
    setLocError(null)
    try {
      const p = await getCurrentLocation()
      place(p)
      setFocus({ location: p })
    } catch (kind) {
      setLocError(kind === 'denied' ? 'Location is off — tap the map to place your spot.' : 'Couldn’t find your location — tap the map instead.')
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const next = { name: name.trim() ? undefined : 'Give this spot a name.', location: location ? undefined : 'Tap the map to place your spot.' }
    setErrors(next)
    if (next.name || next.location || !location) return
    const input = { name, area, description, accessNotes, location, species: fish, gear: splitGear(gear), visibility, locationVisibility }
    try {
      if (spot) {
        await update.mutateAsync(input)
        toast('Spot updated')
        navigate(`/spots/${spot.id}`)
      } else {
        const id = await create.mutateAsync(input)
        toast('Spot saved')
        navigate(`/spots/${id}`)
      }
    } catch (err) {
      toast(errorMessage(err))
    }
  }

  const toggleFish = (f: string) => setFish(xs => (xs.includes(f) ? xs.filter(x => x !== f) : [...xs, f]))

  return (
    <div>
      <PageHeader title={spot ? 'Edit spot' : 'Flag a spot'} subtitle={spot ? spot.name : 'Drop a pin where you fish'} back={spot ? `/spots/${spot.id}` : '/'} />
      <form onSubmit={submit} className="form-layout" noValidate>
        <div>
          <span className="field-label">1. Where is it?</span>
          <PlaceSearch onPick={p => { place(p.location); setFocus({ location: p.location }) }} />
          <div className="relative mt-3 overflow-hidden rounded-2xl">
            <SpotMap placing placed={location} onPlace={place} focus={focus} center={spot?.location} zoom={spot ? 14 : undefined}
              className="h-72 lg:h-[420px]" label="Map for placing your spot" onError={() => setMapFailed(true)} />
            {!location && !mapFailed && <span className="place-hint pointer-events-none"><Icon name="pin" />Tap the map to drop a pin</span>}
            {mapFailed && <div className="map-notice" role="status">Map unavailable — search for a place or use your location to set the pin.</div>}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="field-help">{location ? `Pin placed · ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} · drag to adjust` : 'Zoom in for accuracy.'}</p>
            <button type="button" className="text-link" onClick={useMyLocation}><Icon name="compass" size={15} />Use my location</button>
          </div>
          {locError && <p className="field-error" role="status">{locError}</p>}
          {errors.location && <p className="field-error" role="alert">{errors.location}</p>}
        </div>
        <div className="space-y-5">
          <span className="field-label">2. About this spot</span>
          <Field label="Spot name" error={errors.name}><input value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder="e.g. Rocks below the lookout" /></Field>
          <Field label="Area"><select value={area} onChange={e => setArea(e.target.value)}>{[...new Set([...AUCKLAND_AREAS, area])].map(a => <option key={a}>{a}</option>)}</select></Field>
          <div>
            <span className="field-label">Fish here</span>
            <div className="filter-scroll flex-wrap">
              {species.data?.map(s => <button type="button" key={s.id} aria-pressed={fish.includes(s.commonName)} className={fish.includes(s.commonName) ? 'active' : ''} onClick={() => toggleFish(s.commonName)}>{s.commonName}</button>)}
            </div>
          </div>
          <Field label="Gear tips (optional)"><input value={gear} onChange={e => setGear(e.target.value)} placeholder="e.g. Soft bait, pilchards, 4kg line" /></Field>
          <Field label="Notes (optional)"><textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} placeholder="Best tide, what's working, a useful landmark…" rows={3} /></Field>
          <Field label="Access & safety (optional)"><textarea value={accessNotes} onChange={e => setAccessNotes(e.target.value)} maxLength={1000} placeholder="Parking, tracks, hazards…" rows={2} /></Field>
          <div>
            <span className="field-label">Who can see it?</span>
            <div className="choice-grid">
              {(['private', 'public'] as const).map(x => (
                <button type="button" key={x} aria-pressed={visibility === x} onClick={() => setVisibility(x)} className={`choice ${visibility === x ? 'active' : ''}`}>
                  <Icon name={x === 'private' ? 'lock' : 'eye'} size={20} />
                  <span><strong>{x === 'private' ? 'Private' : 'Public'}</strong><small>{x === 'private' ? 'Only you (and crews you invite later)' : 'Everyone on FishingMate'}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="field-label">How precise for others?</span>
            <div className="choice-grid">
              {(['exact', 'approximate'] as const).map(x => (
                <button type="button" key={x} aria-pressed={locationVisibility === x} onClick={() => setLocationVisibility(x)} className={`choice ${locationVisibility === x ? 'active' : ''}`}>
                  <Icon name={x === 'exact' ? 'pin' : 'compass'} size={20} />
                  <span><strong>{x === 'exact' ? 'Exact pin' : 'Approximate (~1 km)'}</strong><small>{x === 'exact' ? 'Show the precise spot' : 'Show only the general area'}</small></span>
                </button>
              ))}
            </div>
            {visibility === 'public' && locationVisibility === 'exact' && <div className="warning coral"><Icon name="eye" size={18} /><span>The exact location will be visible to everyone using FishingMate. Choose “Approximate” to share only the general area.</span></div>}
          </div>
          <PrimaryButton type="submit" disabled={saving} className="w-full">{saving ? 'Saving…' : 'Save spot'}</PrimaryButton>
        </div>
      </form>
    </div>
  )
}
