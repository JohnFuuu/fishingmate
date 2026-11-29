import { useEffect } from 'react'
import type { SpotMapProps } from '@/components/map/SpotMap'
import { AUCKLAND_VIEW } from '@/components/map/mapUtils'

/** Test control: set `fakeMap.fail = true` to simulate a map that can't render. */
export const fakeMap = { fail: false, placeAt: { lng: 174.7633, lat: -36.8485 } }

/** jsdom has no WebGL, so tests render this stand-in with the same props as SpotMap. */
export function SpotMap({ pins = [], onSelect, onViewChange, placing, placed, onPlace, focus, onError, label = 'Map of fishing spots' }: SpotMapProps) {
  useEffect(() => {
    if (fakeMap.fail) onError?.()
    else onViewChange?.(AUCKLAND_VIEW)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div role="region" aria-label={label} data-focus={focus ? `${focus.location.lng},${focus.location.lat}` : ''}>
      {pins.map(p => <button type="button" key={p.id} onClick={() => onSelect?.(p.id)}>{`Pin: ${p.name}`}</button>)}
      {placing && <button type="button" onClick={() => onPlace?.(fakeMap.placeAt)}>Tap map</button>}
      {placed && <span>{`Placed at ${placed.lat.toFixed(4)}, ${placed.lng.toFixed(4)}`}</span>}
    </div>
  )
}
