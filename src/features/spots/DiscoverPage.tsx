import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { MapCanvas } from '@/components/MapCanvas'
import { EmptyState, FishTag, PageHeader } from '@/components/ui'
import { AUCKLAND_CENTER, formatDistance, haversineKm } from '@/lib/geo'
import { listSpots } from '@/services/spots'
import { useActivities } from '@/features/activities/queries'
import { useNotifications } from '@/features/notifications/queries'
import { useSpecies } from './queries'
import { useAuth } from '@/app/AuthProvider'
import type { Spot } from '@/types'

const distance = (s: Spot) => formatDistance(haversineKm(AUCKLAND_CENTER, s.location))

export function DiscoverPage() {
  const [view, setView] = useState<'map' | 'list'>('map')
  const [query, setQuery] = useState('')
  const [fish, setFish] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const filter = { query, species: fish ?? undefined }
  const spots = useQuery({ queryKey: ['spots', filter], queryFn: () => listSpots(filter), placeholderData: keepPreviousData })
  const species = useSpecies()
  const activities = useActivities()
  const signedIn = useAuth().status === 'signedIn'
  const notifications = useNotifications()
  const unreadNotifications = signedIn && (notifications.data?.some(n => !n.readAt) ?? false)
  const selected = spots.data?.find(s => s.id === selectedId)
  const activityCount = activities.data?.length ?? 0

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
            <button aria-label="Map" aria-pressed={view === 'map'} className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}><Icon name="map" size={17} /><span>Map</span></button>
            <button aria-label="List" aria-pressed={view === 'list'} className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><Icon name="list" size={17} /><span>List</span></button>
          </div>
        </div>
        <div className="filter-scroll">
          {[null, ...(species.data?.slice(0, 4).map(s => s.commonName) ?? [])].map(x => (
            <button key={x ?? 'all'} aria-pressed={fish === x} onClick={() => setFish(x)} className={fish === x ? 'active' : ''}>{x ?? 'All'}</button>
          ))}
        </div>
        <AsyncState query={spots} loadingLabel="Loading spots…">
          {data => view === 'map' ? (
            <div className="relative mt-4 overflow-hidden rounded-[24px] border border-white shadow-sm">
              <MapCanvas pins={data.map(s => ({ id: s.id, name: s.name, location: s.location, isPrivate: s.visibility === 'private' }))} selectedId={selectedId} onSelect={setSelectedId} />
              {selected && (
                <div className="spot-preview">
                  <div className="flex justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2"><h3>{selected.name}</h3>{selected.visibility === 'private' && <Icon name="lock" size={14} className="text-[#65767b]" />}</div>
                      <p>{selected.area} · {distance(selected)}</p>
                    </div>
                    <button aria-label="Close preview" onClick={() => setSelectedId(null)}><Icon name="close" size={18} /></button>
                  </div>
                  <div className="mt-3 flex gap-2">{selected.species.map(f => <FishTag key={f}>{f}</FishTag>)}</div>
                  <Link to={`/spots/${selected.id}`} className="primary-btn mt-4 w-full">View spot details <Icon name="chevron" size={17} /></Link>
                </div>
              )}
            </div>
          ) : data.length ? (
            <div className="spot-grid">
              {data.map(s => (
                <Link key={s.id} to={`/spots/${s.id}`} className="spot-card text-left">
                  <div className="spot-thumb"><div className="mini-coast" /><span><Icon name={s.visibility === 'private' ? 'lock' : 'pin'} size={18} /></span></div>
                  <div className="p-4">
                    <div className="flex justify-between"><h3>{s.name}</h3><Icon name="chevron" size={17} /></div>
                    <p>{s.area} · {distance(s)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">{s.species.map(f => <FishTag key={f}>{f}</FishTag>)}</div>
                  </div>
                </Link>
              ))}
            </div>
          ) : <EmptyState title="No spots found" text="Try a different fish species or search area." />}
        </AsyncState>
        <Link to="/spots/new" className="floating-action"><Icon name="plus" size={20} /> Add spot</Link>
        {view === 'map' && activityCount > 0 && (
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
