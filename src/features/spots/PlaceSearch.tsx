import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { searchPlaces, type PlaceResult } from '@/services/geocode'

/** Debounced place search (OpenStreetMap Nominatim). Calls onPick with the chosen place. */
export function PlaceSearch({ onPick }: { onPick: (p: PlaceResult) => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PlaceResult[]>([])
  const [status, setStatus] = useState<'idle' | 'searching' | 'error'>('idle')

  useEffect(() => {
    if (q.trim().length < 3) { setResults([]); return }
    let cancelled = false
    const t = window.setTimeout(async () => {
      setStatus('searching')
      try {
        const r = await searchPlaces(q)
        if (!cancelled) { setResults(r); setStatus('idle') }
      } catch {
        if (!cancelled) setStatus('error')
      }
    }, 500)
    return () => { cancelled = true; window.clearTimeout(t) }
  }, [q])

  return (
    <div className="place-search">
      <label className="search-box"><Icon name="search" size={18} /><input aria-label="Search for a place" value={q} onChange={e => setQ(e.target.value)} placeholder="Search a beach, wharf or suburb" /></label>
      {(results.length > 0 || status !== 'idle') && (
        <div className="place-results">
          {status === 'searching' && <p>Searching…</p>}
          {status === 'error' && <p>Place search is unavailable — tap the map instead.</p>}
          {results.map(r => (
            <button type="button" key={`${r.location.lng},${r.location.lat}`} onClick={() => { onPick(r); setResults([]); setQ('') }}>{r.label}</button>
          ))}
          <small>Search by OpenStreetMap Nominatim</small>
        </div>
      )}
    </div>
  )
}
