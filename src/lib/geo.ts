import type { LngLat } from '@/types'

export type Bounds = { west: number; south: number; east: number; north: number }

/** Prototype map frame around the Waitematā (spec §9.3: default centre Auckland). */
export const AUCKLAND_BOUNDS: Bounds = { west: 174.6, south: -36.95, east: 174.95, north: -36.7 }
export const AUCKLAND_CENTER: LngLat = { lng: 174.7633, lat: -36.8485 }

export function isValidLngLat(p: LngLat): boolean {
  return Number.isFinite(p.lng) && Number.isFinite(p.lat) && p.lng >= -180 && p.lng <= 180 && p.lat >= -90 && p.lat <= 90
}

export function haversineKm(a: LngLat, b: LngLat): number {
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`
}

/** Linear projection to percentage coordinates; good enough for the placeholder map until MapLibre (P3). */
export function projectToCanvas(p: LngLat, b: Bounds): { x: number; y: number } {
  return { x: ((p.lng - b.west) / (b.east - b.west)) * 100, y: ((b.north - p.lat) / (b.north - b.south)) * 100 }
}

export function unprojectFromCanvas(xy: { x: number; y: number }, b: Bounds): LngLat {
  return { lng: b.west + (xy.x / 100) * (b.east - b.west), lat: b.north - (xy.y / 100) * (b.north - b.south) }
}
