import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { SpotMap } from '@/components/map/SpotMap'
import { AUCKLAND_VIEW, clampBounds, REGION_BOUNDS, type MapPin } from '@/components/map/mapUtils'
import { EmptyState, FishTag, PageHeader } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { AUCKLAND_CENTER, formatDistance, haversineKm, type Bounds } from '@/lib/geo'
import { getCurrentLocation } from '@/lib/geolocation'
import type { LngLat, SpotPin } from '@/types'
import { useActivities } from '@/features/activities/queries'
import { useNotifications } from '@/features/notifications/queries'
import { useAuth } from '@/app/AuthProvider'
import { useSpecies, useSpotsInView } from './queries'

const toMapPin = (s: SpotPin): MapPin => ({ id: s.id, name: s.name, location: s.location, isPrivate: s.visibility === 'private', isApproximate: s.locationIsApproximate, isMine: s.isMine })

export function DiscoverPage() {
  const toast = useToast()
  const [view, setView] = useState<'map' | 'list'>('map')
  const [mapFailed, setMapFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [fish, setFish] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [bounds, setBounds] = useState<Bounds>(AUCKLAND_VIEW)
  const [me, setMe] = useState<LngLat | null>(null)
  const [focus, setFocus] = useState<{ location: LngLat } | null>(null)

  // Without a working map there's no viewport to pan, so the list covers the whole region (still capped at 200).
  const clamped = mapFailed ? REGION_BOUNDS : clampBounds(bounds)
  const spots = useSpotsInView(clamped ? { bounds: clamped, species: fish ?? undefined, query } : null)
  const species = useSpecies()
  const activities = useActivities()
  const signedIn = useAuth().status === 'signedIn'
  const notifications = useNotifications()
  const unreadNotifications = signedIn && (notifications.data?.some(n => !n.readAt) ?? false)
  const pins = useMemo(() => (spots.data ?? []).map(toMapPin), [spots.data])
  const selected = spots.data?.find(s => s.id === selectedId)
  const activityCount = activities.data?.length ?? 0
  const showMap = view === 'map' && !mapFailed
  const distance = (s: SpotPin) => formatDistance(haversineKm(me ?? AUCKLAND_CENTER, s.location))

  async function locate() {
    try {
      const p = await getCurrentLocation()
      setMe(p)
      setFocus({ location: p })
    } catch (kind) {
      toast(kind === 'denied' ? 'Location is off — allow it in your browser settings to centre the map on you.' : 'Couldn’t find your location.')
    }
  }

  const list = (data: SpotPin[]) => data.length ? (
    <div className="spot-grid">
      {data.map(s => (
        <Link key={s.id} to={`/spots/${s.id}`} className="spot-card text-left">
          <div className="spot-thumb"><div className="mini-coast" /><span><Icon name={s.visibility === 'private' ? 'lock' : 'pin'} size={18} /></span></div>
          <div className="p-4">
            <div className="flex justify-between"><h3>{s.name}</h3><Icon name="chevron" size={17} /></div>
            <p>{s.area} · {distance(s)}{s.locationIsApproximate ? ' · approx.' : ''}</p>
            <div className="mt-3 flex flex-wrap gap-2">{s.species.map(f => <FishTag key={f}>{f}</FishTag>)}</div>
          </div>
        </Link>
      ))}
    </div>
  ) : (
    <EmptyState icon="pin" title="Be the first to add a spot" text={query || fish ? 'No spots match here. Try another search or zoom out.' : 'No spots in this area yet. Know a good one?'}
      action={<Link to="/spots/new" className="retry-btn inline-block">Add a spot</Link>} />
  )

  return (
    <div>
      <PageHeader
        title="Find your next cast"
        subtitle="Auckland, New Zealand"
        action={signedIn
          ? <Link to="/notifications" aria-label="Notifications" className="icon-btn relative"><Icon name="bell" />{unreadNotifications && <i className="notification-dot" />}</Link>
          : <Link to="/sign-in" className="small-outline">Sign in</Link>}
      />
      <div className="px-4 lg:px-8">
        <div className="search-row">
          <label className="search-box"><Icon name="search" size={19} /><input aria-label="Search spots or areas" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search spots or areas" /></label>
          <div className="segmented" role="group" aria-label="View">
            <button aria-label="Map" aria-pressed={showMap} className={showMap ? 'active' : ''} disabled={mapFailed} onClick={() => setView('map')}><Icon name="map" size={17} /><span>Map</span></button>
            <button aria-label="List" aria-pressed={!showMap} className={!showMap ? 'active' : ''} onClick={() => setView('list')}><Icon name="list" size={17} /><span>List</span></button>
          </div>
        </div>
        <div className="filter-scroll">
          {[null, ...(species.data?.slice(0, 6).map(s => s.commonName) ?? [])].map(x => (
            <button key={x ?? 'all'} aria-pressed={fish === x} onClick={() => setFish(x)} className={fish === x ? 'active' : ''}>{x ?? 'All'}</button>
          ))}
        </div>
        {mapFailed && <div className="warning" role="status"><Icon name="alert" size={18} /><span>Map unavailable on this device or connection — showing the list instead.</span></div>}
        {showMap && (
          <div className="relative mt-4 overflow-hidden rounded-[24px] border border-white shadow-sm">
            <SpotMap pins={pins} selectedId={selectedId} onSelect={setSelectedId} onViewChange={setBounds} focus={focus} onError={() => setMapFailed(true)}
              className="h-[390px] lg:h-[calc(100vh-188px)] lg:min-h-[520px]" />
            <button className="locate-btn" aria-label="Locate me" onClick={locate}><span className="h-3 w-3 rounded-full border-[3px] border-[#147b78]" /></button>
            {!clamped && <div className="map-notice" role="status">FishingMate covers the Auckland region for now.</div>}
            {spots.isError && <div className="map-notice" role="alert">Couldn’t load spots. <button className="text-link inline" onClick={() => spots.refetch()}>Retry</button></div>}
            {clamped && spots.isSuccess && spots.data.length === 0 && !query && !fish && (
              <div className="map-notice" role="status">No spots here yet — <Link to="/spots/new" className="text-link inline">be the first to add one</Link>.</div>
            )}
            {selected && (
              <div className="spot-preview">
                <div className="flex justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2"><h3>{selected.name}</h3>{selected.visibility === 'private' && <Icon name="lock" size={14} className="text-[#65767b]" />}</div>
                    <p>{selected.area} · {distance(selected)}{selected.locationIsApproximate ? ' · approximate location' : ''}</p>
                  </div>
                  <button aria-label="Close preview" onClick={() => setSelectedId(null)}><Icon name="close" size={18} /></button>
                </div>
                <div className="mt-3 flex gap-2">{selected.species.map(f => <FishTag key={f}>{f}</FishTag>)}</div>
                <Link to={`/spots/${selected.id}`} className="primary-btn mt-4 w-full">View spot details <Icon name="chevron" size={17} /></Link>
              </div>
            )}
          </div>
        )}
        {!showMap && (clamped
          ? <AsyncState query={spots} loadingLabel="Loading spots…">{list}</AsyncState>
          : <EmptyState icon="map" title="Outside the Auckland region" text="FishingMate covers the Auckland region for now." />)}
        <Link to="/spots/new" className="floating-action"><Icon name="plus" size={20} /> Add spot</Link>
        {showMap && activityCount > 0 && (
          <Link to="/activities" className="nearby-banner">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#daf2ed] text-[#12746f]"><Icon name="users" size={18} /></span>
            <span><strong>{activityCount} public activit{activityCount === 1 ? 'y' : 'ies'} nearby</strong><small>See who’s heading out</small></span>
            <Icon name="chevron" size={18} />
          </Link>
        )}
      </div>
    </div>
  )
}
