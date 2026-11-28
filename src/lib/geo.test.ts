import { describe, expect, it } from 'vitest'
import { AUCKLAND_BOUNDS, AUCKLAND_CENTER, haversineKm, isValidLngLat, projectToCanvas, unprojectFromCanvas, formatDistance } from './geo'

describe('geo', () => {
  it('measures CBD → Devonport as a few km', () => {
    const d = haversineKm(AUCKLAND_CENTER, { lng: 174.7971, lat: -36.8297 })
    expect(d).toBeGreaterThan(2)
    expect(d).toBeLessThan(5)
  })
  it('validates WGS84 ranges', () => {
    expect(isValidLngLat({ lng: 174.7, lat: -36.8 })).toBe(true)
    expect(isValidLngLat({ lng: 181, lat: 0 })).toBe(false)
    expect(isValidLngLat({ lng: 0, lat: -91 })).toBe(false)
    expect(isValidLngLat({ lng: Number.NaN, lat: 0 })).toBe(false)
  })
  it('projects and unprojects within bounds', () => {
    const p = { lng: 174.75, lat: -36.85 }
    const xy = projectToCanvas(p, AUCKLAND_BOUNDS)
    expect(xy.x).toBeGreaterThanOrEqual(0)
    expect(xy.x).toBeLessThanOrEqual(100)
    const back = unprojectFromCanvas(xy, AUCKLAND_BOUNDS)
    expect(back.lng).toBeCloseTo(p.lng, 6)
    expect(back.lat).toBeCloseTo(p.lat, 6)
  })
  it('puts north at the top', () => {
    const north = projectToCanvas({ lng: 174.75, lat: AUCKLAND_BOUNDS.north }, AUCKLAND_BOUNDS)
    expect(north.y).toBe(0)
  })
  it('formats distance', () => {
    expect(formatDistance(4.234)).toBe('4.2 km')
    expect(formatDistance(12.4)).toBe('12 km')
    expect(formatDistance(0.3)).toBe('300 m')
  })
})
