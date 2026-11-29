import { describe, expect, it } from 'vitest'
import { toSpot, toSpotPin, toSpotPayload, toSpotError } from './spots'

describe('spots service mapping', () => {
  it('maps a spots_in_view row to a SpotPin with [lng, lat] order preserved', () => {
    expect(toSpotPin({ id: 's1', name: 'Wharf', area: 'North Shore', species: ['Snapper'], lng: 174.75, lat: -36.73, location_is_approximate: true, visibility: 'public', is_mine: false }))
      .toEqual({ id: 's1', name: 'Wharf', area: 'North Shore', species: ['Snapper'], location: { lng: 174.75, lat: -36.73 }, locationIsApproximate: true, visibility: 'public', isMine: false })
  })

  it('maps get_spot JSON to a Spot', () => {
    expect(toSpot({
      id: 's1', name: 'Wharf', area: 'North Shore', description: 'd', access_notes: null, safety_notes: 'PFD', visibility: 'private',
      location_visibility: 'approximate', status: 'published', lng: 174.7, lat: -36.8, location_is_approximate: false,
      species: ['Kahawai'], gear: ['Soft bait'], is_mine: true, created_at: '2026-11-30T00:00:00Z', updated_at: '2026-11-30T00:00:00Z',
    })).toEqual({
      id: 's1', name: 'Wharf', area: 'North Shore', description: 'd', accessNotes: null, safetyNotes: 'PFD', visibility: 'private',
      locationVisibility: 'approximate', status: 'published', location: { lng: 174.7, lat: -36.8 }, locationIsApproximate: false,
      species: ['Kahawai'], gear: ['Soft bait'], isMine: true, createdAt: '2026-11-30T00:00:00Z', updatedAt: '2026-11-30T00:00:00Z',
    })
  })

  it('builds the RPC payload with lng/lat and snake_case keys, omitting unset fields', () => {
    expect(toSpotPayload({ name: ' Ledge ', area: 'East Auckland', location: { lng: 174.8, lat: -36.9 }, species: ['Snapper'], gear: ['Pilchards'], visibility: 'public', locationVisibility: 'approximate', accessNotes: 'Track' }))
      .toEqual({ name: 'Ledge', area: 'East Auckland', lng: 174.8, lat: -36.9, species: ['Snapper'], gear: ['Pilchards'], visibility: 'public', location_visibility: 'approximate', access_notes: 'Track' })
    expect(toSpotPayload({ name: 'X' })).toEqual({ name: 'X' })
  })

  it('maps P0002 to SPOT_NOT_FOUND and 22023 to INVALID_LOCATION', () => {
    expect(toSpotError({ code: 'P0002', message: 'Spot not found' }).code).toBe('SPOT_NOT_FOUND')
    expect(toSpotError({ code: '22023', message: 'Invalid coordinates' }).code).toBe('INVALID_LOCATION')
    expect(toSpotError(new TypeError('Failed to fetch')).code).toBe('NETWORK_ERROR')
  })
})
