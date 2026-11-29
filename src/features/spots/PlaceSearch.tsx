import { useState, type KeyboardEvent } from 'react'
import { Icon } from '@/components/Icon'
import { searchPlaces, type PlaceResult } from '@/services/geocode'

/**
 * Place search (OpenStreetMap Nominatim). Searches only when the user presses Enter or Search —
 * Nominatim's usage policy forbids search-as-you-type. Lives inside the spot form, so it never submits it.
 */
export function PlaceSearch({ onPick }: { onPick: (p: PlaceResult) => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PlaceResult[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'searching' | 'error'>('idle')

  async function search() {
    if (q.trim().length < 3 || status === 'searching') return
    setStatus('searching')
    try {
      setResults(await searchPlaces(q))
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); search() }
  }

  return (
    <div className="place-search">
      <div className="flex gap-2">
        <label className="search-box"><Icon name="search" size={18} /><input aria-label="Search for a place" value={q} onChange={e => { setQ(e.target.value); setResults(null) }} onKeyDown={onKeyDown} placeholder="Search a beach, wharf or suburb" /></label>
        <button type="button" className="secondary-btn px-4" onClick={search} disabled={q.trim().length < 3 || status === 'searching'}>Search</button>
      </div>
      {(results !== null || status !== 'idle') && (
        <div className="place-results">
          {status === 'searching' && <p>Searching…</p>}
          {status === 'error' && <p>Place search is unavailable — tap the map instead.</p>}
          {results?.length === 0 && status === 'idle' && <p>No places found in New Zealand.</p>}
          {results?.map(r => (
            <button type="button" key={`${r.location.lng},${r.location.lat}`} onClick={() => { onPick(r); setResults(null); setQ('') }}>{r.label}</button>
          ))}
          <small>Search by OpenStreetMap Nominatim</small>
        </div>
      )}
    </div>
  )
}
