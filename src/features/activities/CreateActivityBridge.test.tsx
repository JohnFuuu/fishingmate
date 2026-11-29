import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { SIGNED_IN, TEST_PROFILE } from '@/test/profileMock'
import { getMyProfile } from '@/services/profiles'
import { getSpot, listSpotsInView } from '@/services/spots'
import { resetMockDb, setMockLatency } from '@/services/mock/db'
import { SEED } from '@/services/mock/seed'
import type { Spot, SpotPin } from '@/types'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), getMyProfile: vi.fn() }))
vi.mock('@/services/spots', async orig => ({ ...(await orig<typeof import('@/services/spots')>()), getSpot: vi.fn(), listSpotsInView: vi.fn() }))

const realSpot: Spot = {
  id: 'real-1', name: 'Real ledge', area: 'East Auckland', description: '', accessNotes: null, safetyNotes: null, visibility: 'public',
  locationVisibility: 'exact', status: 'published', location: { lng: 174.87, lat: -36.88 }, locationIsApproximate: false,
  species: [], gear: [], isMine: true, createdAt: '', updatedAt: '',
}
const pin = (s: Spot): SpotPin => ({ id: s.id, name: s.name, area: s.area, species: s.species, location: s.location, locationIsApproximate: false, visibility: s.visibility, isMine: s.isMine })

beforeEach(() => {
  resetMockDb(); setMockLatency(0)
  vi.mocked(getMyProfile).mockResolvedValue(TEST_PROFILE)
  vi.mocked(getSpot).mockReset(); vi.mocked(getSpot).mockResolvedValue(realSpot)
  vi.mocked(listSpotsInView).mockReset(); vi.mocked(listSpotsInView).mockResolvedValue([pin(realSpot)])
})

describe('activities bridge (until P4)', () => {
  it('lists real spots in the spot picker', async () => {
    renderApp('/activities/new', { auth: SIGNED_IN })
    expect(await screen.findByRole('radio', { name: /Real ledge/ })).toBeInTheDocument()
  })

  it('creates an activity at a real spot and links to it', async () => {
    renderApp(`/activities/new?spotId=${realSpot.id}`, { auth: SIGNED_IN })
    await screen.findByText('Real ledge')
    await userEvent.type(screen.getByLabelText('Activity name'), 'Ledge morning')
    await userEvent.click(screen.getByRole('button', { name: 'Create activity' }))
    expect(await screen.findByRole('heading', { name: 'Ledge morning' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Real ledge' })).toHaveAttribute('href', '/spots/real-1')
  })

  it('shows demo activity spots without a link', async () => {
    renderApp(`/activities/${SEED.activities.sunrise}`)
    expect(await screen.findByText('Murrays Bay Wharf')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Murrays Bay Wharf' })).not.toBeInTheDocument()
  })
})
