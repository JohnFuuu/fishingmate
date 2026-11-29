import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { getMyProfile, updateMyProfile } from '@/services/profiles'
import { signOut } from '@/services/auth'
import { getMySpotCount } from '@/services/spots'
import type { Profile } from '@/types'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), getMyProfile: vi.fn(), updateMyProfile: vi.fn() }))
vi.mock('@/services/spots', async orig => ({ ...(await orig<typeof import('@/services/spots')>()), getMySpotCount: vi.fn(async () => 7) }))
vi.mock('@/services/auth', async orig => ({ ...(await orig<typeof import('@/services/auth')>()), signOut: vi.fn() }))

const signedIn = { status: 'signedIn' as const, userId: 'u1', email: 'mia@example.com' }
let profile: Profile

beforeEach(() => {
  profile = { userId: 'u1', username: 'mia', displayName: 'Mia Chen', avatarUrl: null, bio: 'Rock fisher', regionCode: 'NZ-AUK', homeArea: 'North Shore' }
  vi.mocked(getMyProfile).mockReset()
  vi.mocked(getMyProfile).mockImplementation(async () => profile)
  vi.mocked(updateMyProfile).mockReset()
  vi.mocked(signOut).mockReset()
})

describe('profile', () => {
  it('shows the signed-in user’s real profile', async () => {
    renderApp('/profile', { auth: signedIn })
    expect(await screen.findByRole('heading', { name: 'Mia Chen' })).toBeInTheDocument()
    expect(screen.getByText(/@mia/)).toBeInTheDocument()
    expect(screen.getByText('Rock fisher')).toBeInTheDocument()
  })

  it('shows the real number of spots I created', async () => {
    renderApp('/profile', { auth: signedIn })
    const stat = (await screen.findByText('Spots')).parentElement!
    await vi.waitFor(() => expect(stat).toHaveTextContent('7'))
    expect(getMySpotCount).toHaveBeenCalled()
  })

  it('signs out', async () => {
    vi.mocked(signOut).mockResolvedValue()
    renderApp('/profile', { auth: signedIn })
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
  })

  it('edits display name, area and bio', async () => {
    vi.mocked(updateMyProfile).mockImplementation(async patch => { profile = { ...profile, ...patch }; return profile })
    const { router } = renderApp('/profile/edit', { auth: signedIn })
    const name = await screen.findByLabelText('Display name')
    expect(name).toHaveValue('Mia Chen')
    await userEvent.clear(name)
    await userEvent.type(name, 'Mia C')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Profile saved')).toBeInTheDocument()
    expect(updateMyProfile).toHaveBeenCalledWith({ displayName: 'Mia C', homeArea: 'North Shore', bio: 'Rock fisher' })
    expect(router.state.location.pathname).toBe('/profile')
    expect(await screen.findByRole('heading', { name: 'Mia C' })).toBeInTheDocument()
  })

  it('rejects an empty display name', async () => {
    renderApp('/profile/edit', { auth: signedIn })
    await userEvent.clear(await screen.findByLabelText('Display name'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Enter a display name.')).toBeInTheDocument()
    expect(updateMyProfile).not.toHaveBeenCalled()
  })
})
