import type { LngLat } from '@/types'

export type PlaceResult = { label: string; location: LngLat }

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
let lastRequest = 0

/**
 * Place search via OpenStreetMap Nominatim (NZ only, biased to Auckland). Only the typed text is sent.
 * Usage policy: ≤ 1 request/second and visible attribution — callers debounce, and we space requests here.
 */
export async function searchPlaces(raw: string): Promise<PlaceResult[]> {
  const q = raw.trim()
  if (q.length < 3) return []
  const wait = lastRequest + 1000 - Date.now()
  if (wait > 0) await new Promise(r => setTimeout(r, wait))
  lastRequest = Date.now()
  const url = new URL(ENDPOINT)
  url.search = new URLSearchParams({ q, format: 'jsonv2', countrycodes: 'nz', viewbox: '174.4,-36.5,175.3,-37.2', limit: '5', 'accept-language': 'en' }).toString()
  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Place search is unavailable right now.')
  const rows = (await res.json()) as { display_name: string; lon: string; lat: string }[]
  return rows.map(r => ({ label: r.display_name, location: { lng: Number(r.lon), lat: Number(r.lat) } }))
}
