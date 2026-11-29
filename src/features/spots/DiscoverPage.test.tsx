import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { fakeMap } from '@/test/FakeSpotMap'
import { listSpotsInView, listSpecies } from '@/services/spots'
import { AUCKLAND_VIEW, REGION_BOUNDS } from '@/components/map/mapUtils'
import type { SpotPin } from '@/types'

vi.mock('@/services/spots', async orig => ({ ...(await orig<typeof import('@/services/spots')>()), listSpotsInView: vi.fn(), listSpecies: vi.fn() }))

const pin = (id: string, name: string, extra: Partial<SpotPin> = {}): SpotPin => ({
  id, name, area: 'North Shore', species: ['Snapper'], location: { lng: 174.75, lat: -36.73 }, locationIsApproximate: false, visibility: 'public', isMine: false, ...extra,
})

beforeEach(() => {
  vi.mocked(listSpotsInView).mockReset()
  vi.mocked(listSpotsInView).mockResolvedValue([pin('s1', 'Murrays Bay Wharf'), pin('s2', 'Musick Point', { species: ['Kahawai'] })])
  vi.mocked(listSpecies).mockResolvedValue(['Snapper', 'Kahawai'].map((n, i) => ({ id: String(i), commonName: n, scientificName: null, active: true })))
})

describe('Discover', () => {
  it('loads spots for the visible map area and previews a selected pin', async () => {
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Pin: Murrays Bay Wharf' }))
    expect(screen.getByRole('link', { name: /View spot details/ })).toHaveAttribute('href', '/spots/s1')
    expect(listSpotsInView).toHaveBeenCalledWith(expect.objectContaining({ bounds: AUCKLAND_VIEW }))
  })

  it('passes the species filter and search text to the query', async () => {
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Kahawai' }))
    await userEvent.type(screen.getByLabelText('Search spots or areas'), 'musick')
    await vi.waitFor(() => expect(listSpotsInView).toHaveBeenLastCalledWith(expect.objectContaining({ species: 'Kahawai', query: 'musick' })))
  })

  it('shows the same spots in list view', async () => {
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'List' }))
    expect(await screen.findByRole('link', { name: /Musick Point/ })).toHaveAttribute('href', '/spots/s2')
  })

  it('falls back to the list when the map cannot render', async () => {
    fakeMap.fail = true
    renderApp('/')
    expect(await screen.findByText(/Map unavailable/)).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Murrays Bay Wharf/ })).toBeInTheDocument()
    // Without a map to pan, the list covers the whole region rather than a fixed central box.
    expect(listSpotsInView).toHaveBeenLastCalledWith(expect.objectContaining({ bounds: REGION_BOUNDS }))
  })

  it('invites the first spot when the area is empty', async () => {
    vi.mocked(listSpotsInView).mockResolvedValue([])
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'List' }))
    expect(await screen.findByText('Be the first to add a spot')).toBeInTheDocument()
  })
})
