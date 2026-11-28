import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { SIGNED_IN, TEST_PROFILE } from '@/test/profileMock'
import { getMyProfile } from '@/services/profiles'
import { resetMockDb, setMockLatency } from '@/services/mock/db'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), getMyProfile: vi.fn() }))

beforeEach(() => {
  resetMockDb(); setMockLatency(0)
  vi.mocked(getMyProfile).mockReset()
  vi.mocked(getMyProfile).mockResolvedValue(TEST_PROFILE)
})

describe('signed-out visitors', () => {
  it('can browse activities', async () => {
    renderApp('/activities')
    expect(await screen.findByRole('heading', { name: 'Sunrise snapper session' })).toBeInTheDocument()
  })

  it.each(['/profile', '/messages', '/friends', '/notifications', '/spots/new', '/activities/new'])('are sent to sign-in from %s', async path => {
    const { router } = renderApp(path)
    expect(await screen.findByRole('button', { name: 'Email me a sign-in link' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(path)
  })

  it('are sent to sign-in when pressing Join', async () => {
    const { router } = renderApp('/activities')
    const card = (await screen.findByRole('heading', { name: 'After-work harbour cast' })).closest('article')!
    await userEvent.click(within(card).getByRole('button', { name: 'Join' }))
    await screen.findByRole('button', { name: 'Email me a sign-in link' })
    expect(router.state.location.search).toBe('?next=%2Factivities')
  })

  it('see a Sign in link instead of a profile in the shell', async () => {
    renderApp('/')
    expect((await screen.findAllByRole('link', { name: 'Sign in' })).length).toBeGreaterThan(0)
    expect(screen.queryByText('Jamie Walker')).not.toBeInTheDocument()
  })
})

describe('signed-in users', () => {
  it('without a profile are sent to onboarding', async () => {
    vi.mocked(getMyProfile).mockResolvedValue(null)
    const { router } = renderApp('/messages', { auth: SIGNED_IN })
    expect(await screen.findByRole('button', { name: 'Create profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe('/messages')
  })

  it.each(['/', '/activities'])('without a profile are sent to onboarding from public page %s', async path => {
    vi.mocked(getMyProfile).mockResolvedValue(null)
    const { router } = renderApp(path, { auth: SIGNED_IN })
    expect(await screen.findByRole('button', { name: 'Create profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('with a profile reach protected pages and see their name', async () => {
    renderApp('/messages', { auth: SIGNED_IN })
    expect(await screen.findByRole('heading', { name: 'Messages' })).toBeInTheDocument()
    expect((await screen.findAllByText('Jamie Walker')).length).toBeGreaterThan(0)
  })

  it('who already have a profile skip onboarding', async () => {
    const { router } = renderApp('/onboarding?next=%2Factivities', { auth: SIGNED_IN })
    await screen.findByRole('heading', { name: 'Activities' })
    expect(router.state.location.pathname).toBe('/activities')
  })

  it.each(['//evil.com', 'https://evil.com', '/sign-in'])('who already have a profile ignore unsafe next=%s on onboarding', async next => {
    const { router } = renderApp(`/onboarding?next=${encodeURIComponent(next)}`, { auth: SIGNED_IN })
    await screen.findByRole('heading', { name: 'Find your next cast' })
    expect(router.state.location.pathname).toBe('/')
  })

  it('see a retry screen when the profile fails to load', async () => {
    vi.mocked(getMyProfile).mockImplementation(async () => { throw new TypeError('Failed to fetch') })
    renderApp('/messages', { auth: SIGNED_IN })
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})
