import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { resetMockDb, setMockFailure, setMockLatency } from '@/services/mock/db'
import { SEED } from '@/services/mock/seed'
import { getMyProfile } from '@/services/profiles'
import { SIGNED_IN, TEST_PROFILE } from '@/test/profileMock'
import { getSpot, listSpotsInView } from '@/services/spots'
import type { Spot } from '@/types'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), getMyProfile: vi.fn() }))
vi.mock('@/services/spots', async orig => ({ ...(await orig<typeof import('@/services/spots')>()), getSpot: vi.fn(), listSpotsInView: vi.fn() }))

const wharf: Spot = {
  id: SEED.spots.murraysBay, name: 'Murrays Bay Wharf', area: 'North Shore', description: '', accessNotes: null, safetyNotes: null, visibility: 'public',
  locationVisibility: 'exact', status: 'published', location: { lng: 174.7569, lat: -36.7297 }, locationIsApproximate: false,
  species: [], gear: [], isMine: false, createdAt: '', updatedAt: '',
}

beforeEach(() => {
  resetMockDb(); setMockLatency(0); setMockFailure(null)
  vi.mocked(getMyProfile).mockReset()
  vi.mocked(getMyProfile).mockResolvedValue(TEST_PROFILE)
  vi.mocked(getSpot).mockResolvedValue(wharf)
  vi.mocked(listSpotsInView).mockResolvedValue([])
})

describe('routing', () => {
  it('opens the activity named in the URL', async () => {
    renderApp(`/activities/${SEED.activities.afterWork}`)
    expect(await screen.findByRole('heading', { name: 'After-work harbour cast' })).toBeInTheDocument()
  })

  it('shows not found for an unknown activity id', async () => {
    renderApp('/activities/does-not-exist')
    expect(await screen.findAllByText('Activity not found')).not.toHaveLength(0)
  })

  it('shows a 404 page for unknown paths', async () => {
    renderApp('/nope')
    expect(await screen.findAllByText('Page not found')).not.toHaveLength(0)
  })

  it('updates places left after joining from the list', async () => {
    renderApp('/activities', { auth: SIGNED_IN })
    const card = (await screen.findByRole('heading', { name: 'After-work harbour cast' })).closest('article')!
    expect(within(card).getByText('1 spot left')).toBeInTheDocument()
    await userEvent.click(within(card).getByRole('button', { name: 'Join' }))
    expect(await within(card).findByText('Full')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Going ✓' })).toBeInTheDocument()
  })

  it('shows Retry when the service fails and recovers', async () => {
    setMockFailure(op => op === 'activities.list')
    renderApp('/activities')
    const retry = await screen.findByRole('button', { name: 'Retry' })
    setMockFailure(null)
    await userEvent.click(retry)
    expect(await screen.findByRole('heading', { name: 'Sunrise snapper session' })).toBeInTheDocument()
  })

  it('creates an activity with the chosen times and opens it', async () => {
    const { router } = renderApp(`/activities/new?spotId=${SEED.spots.murraysBay}`, { auth: SIGNED_IN })
    await screen.findByText('Murrays Bay Wharf')
    await userEvent.type(screen.getByLabelText('Activity name'), 'Dawn patrol')
    await userEvent.type(screen.getByLabelText('What’s the plan?'), 'Meet at the ramp')
    await userEvent.click(screen.getByRole('button', { name: 'Create activity' }))
    expect(await screen.findByRole('heading', { name: 'Dawn patrol' })).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/activities\/[0-9a-f-]{36}$/)
    expect(screen.getByText('Meet at the ramp')).toBeInTheDocument()
    expect(screen.getByText(/6:00 AM – 9:00 AM/)).toBeInTheDocument()
  })

  it('rejects an end time before the start time', async () => {
    renderApp(`/activities/new?spotId=${SEED.spots.murraysBay}`, { auth: SIGNED_IN })
    await screen.findByText('Murrays Bay Wharf')
    await userEvent.type(screen.getByLabelText('Activity name'), 'Backwards')
    const end = screen.getByLabelText('End')
    await userEvent.clear(end)
    await userEvent.type(end, '05:00')
    await userEvent.click(screen.getByRole('button', { name: 'Create activity' }))
    expect(await screen.findByText('The end time must be after the start time.')).toBeInTheDocument()
  })

  it('hides the checklist from non-members', async () => {
    renderApp(`/activities/${SEED.activities.sunrise}`)
    expect(await screen.findByText(/Join this activity to see/)).toBeInTheDocument()
    expect(screen.queryByText('Bring burley and bait')).not.toBeInTheDocument()
  })
})
