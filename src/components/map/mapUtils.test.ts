import { describe, expect, it } from 'vitest'
import { clampBounds, pinsToGeoJSON, REGION_BOUNDS, DEFAULT_STYLE_URL, mapStyleUrl } from './mapUtils'

describe('clampBounds', () => {
  it('keeps an Auckland viewport as is', () => {
    const b = { west: 174.6, south: -36.95, east: 174.95, north: -36.7 }
    expect(clampBounds(b)).toEqual(b)
  })
  it('trims a world-sized box to the supported region', () => {
    expect(clampBounds({ west: -500, south: -100, east: 500, north: 100 })).toEqual(REGION_BOUNDS)
  })
  it('returns null when the viewport is entirely outside the region', () => {
    expect(clampBounds({ west: 174.7, south: -41.4, east: 174.9, north: -41.2 })).toBeNull() // Wellington
  })
})

describe('pinsToGeoJSON', () => {
  it('emits [lng, lat] points with display properties', () => {
    const fc = pinsToGeoJSON([{ id: 's1', name: 'Wharf', location: { lng: 174.75, lat: -36.73 }, isPrivate: true, isApproximate: false, isMine: true }])
    expect(fc).toEqual({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', id: 0, geometry: { type: 'Point', coordinates: [174.75, -36.73] }, properties: { id: 's1', name: 'Wharf', private: true, approximate: false, mine: true } }],
    })
  })
})

describe('mapStyleUrl', () => {
  it('defaults to OpenFreeMap liberty', () => {
    expect(DEFAULT_STYLE_URL).toBe('https://tiles.openfreemap.org/styles/liberty')
    expect(mapStyleUrl({})).toBe(DEFAULT_STYLE_URL)
    expect(mapStyleUrl({ VITE_MAP_STYLE_URL: 'https://example.test/style.json' })).toBe('https://example.test/style.json')
  })
})
