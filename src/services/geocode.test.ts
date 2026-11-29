import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchPlaces } from './geocode'

afterEach(() => vi.unstubAllGlobals())

describe('searchPlaces', () => {
  it('queries Nominatim for NZ places near Auckland and maps results to [lng, lat]', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ display_name: 'Takapuna Beach, Auckland, New Zealand', lon: '174.77', lat: '-36.79' }])))
    vi.stubGlobal('fetch', fetchMock)
    const res = await searchPlaces('  takapuna ')
    expect(res).toEqual([{ label: 'Takapuna Beach, Auckland, New Zealand', location: { lng: 174.77, lat: -36.79 } }])
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]))
    expect(url.origin + url.pathname).toBe('https://nominatim.openstreetmap.org/search')
    expect(url.searchParams.get('q')).toBe('takapuna')
    expect(url.searchParams.get('countrycodes')).toBe('nz')
    expect(url.searchParams.get('limit')).toBe('5')
  })

  it('skips queries shorter than 3 characters', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect(await searchPlaces('ab')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
