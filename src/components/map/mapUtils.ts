import type { FeatureCollection, Point } from 'geojson'
import type { Bounds } from '@/lib/geo'
import type { LngLat } from '@/types'

export const DEFAULT_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

export function mapStyleUrl(env: { VITE_MAP_STYLE_URL?: string } = import.meta.env): string {
  return env.VITE_MAP_STYLE_URL || DEFAULT_STYLE_URL
}

/** Wider Auckland region the app serves for now (spec §1: Auckland only). Queries never go beyond it. */
export const REGION_BOUNDS: Bounds = { west: 173.9, south: -37.6, east: 175.9, north: -35.9 }
export const AUCKLAND_VIEW: Bounds = { west: 174.55, south: -37.0, east: 175.0, north: -36.6 }
export const DEFAULT_ZOOM = 10

/** Intersect a viewport with the supported region; null if they don't overlap. */
export function clampBounds(b: Bounds): Bounds | null {
  const r = {
    west: Math.max(b.west, REGION_BOUNDS.west),
    south: Math.max(b.south, REGION_BOUNDS.south),
    east: Math.min(b.east, REGION_BOUNDS.east),
    north: Math.min(b.north, REGION_BOUNDS.north),
  }
  return r.west < r.east && r.south < r.north ? r : null
}

export type MapPin = { id: string; name: string; location: LngLat; isPrivate: boolean; isApproximate: boolean; isMine: boolean }

export function pinsToGeoJSON(pins: MapPin[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: pins.map((p, i) => ({
      type: 'Feature',
      id: i,
      geometry: { type: 'Point', coordinates: [p.location.lng, p.location.lat] },
      properties: { id: p.id, name: p.name, private: p.isPrivate, approximate: p.isApproximate, mine: p.isMine },
    })),
  }
}

export function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
