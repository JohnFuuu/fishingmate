import type { LngLat } from '@/types'

export type LocationErrorKind = 'denied' | 'unavailable'

/** Browser location (asks permission). Rejects with 'denied' or 'unavailable'. */
export function getCurrentLocation(): Promise<LngLat> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator) || !navigator.geolocation) { reject('unavailable' satisfies LocationErrorKind); return }
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lng: p.coords.longitude, lat: p.coords.latitude }),
      e => reject((e.code === 1 ? 'denied' : 'unavailable') satisfies LocationErrorKind),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  })
}
