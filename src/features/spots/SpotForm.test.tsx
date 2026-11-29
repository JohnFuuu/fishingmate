import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { fakeMap } from '@/test/FakeSpotMap'
import { SIGNED_IN, TEST_PROFILE } from '@/test/profileMock'
import { getMyProfile } from '@/services/profiles'
import { createSpot, getSpot, listSpecies, updateSpot } from '@/services/spots'
import { searchPlaces } from '@/services/geocode'
import type { Spot } from '@/types'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), getMyProfile: vi.fn() }))
vi.mock('@/services/spots', async orig => ({ ...(await orig<typeof import('@/services/spots')>()), createSpot: vi.fn(), updateSpot: vi.fn(), getSpot: vi.fn(), listSpecies: vi.fn() }))
vi.mock('@/services/geocode', () => ({ searchPlaces: vi.fn() }))

const spot = (extra: Partial<Spot> = {}): Spot => ({
  id: 's1', name: 'My ledge', area: 'East Auckland', description: 'Low tide', accessNotes: 'Track', safetyNotes: null, visibility: 'private',
  locationVisibility: 'exact', status: 'published', location: { lng: 174.8712, lat: -36.8892 }, locationIsApproximate: false,
  species: ['Snapper'], gear: ['Pilchards'], isMine: true, createdAt: '2026-11-30T00:00:00Z', updatedAt: '2026-11-30T00:00:00Z', ...extra,
})

const realGeo = navigator.geolocation
function denyGeolocation() {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (_ok: unknown, err: (e: { code: number }) => void) => err({ code: 1 }) } })
}

beforeEach(() => {
  vi.mocked(getMyProfile).mockReset(); vi.mocked(getMyProfile).mockResolvedValue(TEST_PROFILE)
  vi.mocked(createSpot).mockReset(); vi.mocked(updateSpot).mockReset(); vi.mocked(getSpot).mockReset(); vi.mocked(searchPlaces).mockReset()
  vi.mocked(listSpecies).mockResolvedValue(['Snapper', 'Kahawai'].map((n, i) => ({ id: String(i), commonName: n, scientificName: null, active: true })))
})
afterEach(() => { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: realGeo }) })

describe('flag a spot', () => {
  it('requires a pin and a name', async () => {
    renderApp('/spots/new', { auth: SIGNED_IN })
    await userEvent.click(await screen.findByRole('button', { name: 'Save spot' }))
    expect(await screen.findByText('Give this spot a name.')).toBeInTheDocument()
    expect(screen.getByText('Tap the map to place your spot.')).toBeInTheDocument()
    expect(createSpot).not.toHaveBeenCalled()
  })

  it('saves location, details, species, gear and visibility, then opens the spot', async () => {
    vi.mocked(createSpot).mockResolvedValue('new-id')
    vi.mocked(getSpot).mockResolvedValue(spot({ id: 'new-id', name: 'Dawn ledge' }))
    const { router } = renderApp('/spots/new', { auth: SIGNED_IN })
    await userEvent.click(await screen.findByRole('button', { name: 'Tap map' }))
    expect(screen.getByText(/Pin placed · -36.8485, 174.7633/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Spot name'), 'Dawn ledge')
    await userEvent.click(screen.getByRole('button', { name: 'Kahawai' }))
    await userEvent.type(screen.getByLabelText('Gear tips (optional)'), 'Soft bait, pilchards')
    await userEvent.click(screen.getByRole('button', { name: /Approximate/ }))
    await userEvent.click(screen.getByRole('button', { name: /Public/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Save spot' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/spots/new-id'))
    expect(createSpot).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Dawn ledge', location: { lng: 174.7633, lat: -36.8485 }, species: ['Kahawai'], gear: ['Soft bait', 'pilchards'],
      visibility: 'public', locationVisibility: 'approximate',
    }))
  })

  it('explains when location permission is denied and keeps manual placing', async () => {
    denyGeolocation()
    renderApp('/spots/new', { auth: SIGNED_IN })
    await userEvent.click(await screen.findByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText('Location is off — tap the map to place your spot.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tap map' })).toBeInTheDocument()
  })

  it('offers search and location when the map cannot render', async () => {
    fakeMap.fail = true
    renderApp('/spots/new', { auth: SIGNED_IN })
    expect(await screen.findByText(/Map unavailable — search for a place or use your location/)).toBeInTheDocument()
  })

  it('moves the map and drops the pin on a searched place', async () => {
    vi.mocked(searchPlaces).mockResolvedValue([{ label: 'Takapuna Beach, Auckland', location: { lng: 174.77, lat: -36.79 } }])
    renderApp('/spots/new', { auth: SIGNED_IN })
    await userEvent.type(await screen.findByLabelText('Search for a place'), 'takapuna')
    await new Promise(r => setTimeout(r, 700))
    expect(searchPlaces).not.toHaveBeenCalled() // no search-as-you-type (Nominatim policy)
    await userEvent.type(screen.getByLabelText('Search for a place'), '{Enter}')
    await userEvent.click(await screen.findByRole('button', { name: 'Takapuna Beach, Auckland' }))
    expect(createSpot).not.toHaveBeenCalled() // Enter in the search box must not submit the spot form
    expect(screen.getByText(/Pin placed · -36.7900, 174.7700/)).toBeInTheDocument()
    expect(searchPlaces).toHaveBeenCalledTimes(1)
  })
})

describe('edit a spot', () => {
  it('pre-fills and saves changes for the owner', async () => {
    vi.mocked(getSpot).mockResolvedValue(spot())
    vi.mocked(updateSpot).mockResolvedValue()
    const { router } = renderApp('/spots/s1/edit', { auth: SIGNED_IN })
    const name = await screen.findByLabelText('Spot name')
    expect(name).toHaveValue('My ledge')
    expect(screen.getByLabelText('Gear tips (optional)')).toHaveValue('Pilchards')
    await userEvent.clear(name)
    await userEvent.type(name, 'Renamed ledge')
    await userEvent.click(screen.getByRole('button', { name: 'Save spot' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/spots/s1'))
    expect(updateSpot).toHaveBeenCalledWith('s1', expect.objectContaining({ name: 'Renamed ledge', location: { lng: 174.8712, lat: -36.8892 } }))
  })

  it('is not available to non-owners', async () => {
    vi.mocked(getSpot).mockResolvedValue(spot({ isMine: false, visibility: 'public' }))
    renderApp('/spots/s1/edit', { auth: SIGNED_IN })
    expect(await screen.findAllByText('Spot not found')).not.toHaveLength(0)
  })
})

describe('spot details', () => {
  it('shows details and an Edit link only to the owner', async () => {
    vi.mocked(getSpot).mockResolvedValue(spot())
    renderApp('/spots/s1', { auth: SIGNED_IN })
    expect(await screen.findByRole('heading', { name: 'My ledge' })).toBeInTheDocument()
    expect(screen.getByText('Pilchards')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/spots/s1/edit')
  })

  it('hides Edit from others and notes approximate locations', async () => {
    vi.mocked(getSpot).mockResolvedValue(spot({ isMine: false, visibility: 'public', locationVisibility: 'approximate', locationIsApproximate: true }))
    renderApp('/spots/s1')
    expect(await screen.findByRole('heading', { name: 'My ledge' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.getByText(/Approximate location \(~1 km\)/)).toBeInTheDocument()
  })

  it('shows not found for hidden spots', async () => {
    const { ServiceError } = await import('@/services/errors')
    vi.mocked(getSpot).mockImplementation(async () => { throw new ServiceError('SPOT_NOT_FOUND', 'nope') })
    renderApp('/spots/hidden')
    expect(await screen.findAllByText('Spot not found')).not.toHaveLength(0)
    const region = screen.queryByRole('region')
    expect(region && within(region).queryByRole('button')).toBeFalsy()
  })
})
