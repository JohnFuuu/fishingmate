import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { createMyProfile, getMyProfile } from '@/services/profiles'
import { ServiceError } from '@/services/errors'

vi.mock('@/services/profiles', async orig => ({ ...(await orig<typeof import('@/services/profiles')>()), createMyProfile: vi.fn(), getMyProfile: vi.fn() }))

const signedIn = { status: 'signedIn' as const, userId: 'u1', email: 'mia@example.com' }

beforeEach(() => {
  vi.mocked(createMyProfile).mockReset()
  vi.mocked(getMyProfile).mockReset()
  vi.mocked(getMyProfile).mockResolvedValue(null)
})

describe('OnboardingPage', () => {
  it('validates the username locally', async () => {
    renderApp('/onboarding', { auth: signedIn })
    await userEvent.type(await screen.findByLabelText('Username'), 'a b')
    await userEvent.type(screen.getByLabelText('Display name'), 'Mia')
    await userEvent.click(screen.getByRole('button', { name: 'Create profile' }))
    expect(await screen.findByText('Use only letters, numbers and underscores.')).toBeInTheDocument()
    expect(createMyProfile).not.toHaveBeenCalled()
  })

  it('shows "taken" when the username already exists', async () => {
    vi.mocked(createMyProfile).mockImplementation(async () => { throw new ServiceError('USERNAME_TAKEN', 'That username is taken.') })
    renderApp('/onboarding', { auth: signedIn })
    await userEvent.type(await screen.findByLabelText('Username'), 'mia')
    await userEvent.type(screen.getByLabelText('Display name'), 'Mia')
    await userEvent.click(screen.getByRole('button', { name: 'Create profile' }))
    expect(await screen.findByText('That username is taken.')).toBeInTheDocument()
  })

  it('creates the profile with a normalised username and continues to next', async () => {
    vi.mocked(createMyProfile).mockImplementation(async input => ({ userId: 'u1', username: input.username, displayName: input.displayName, avatarUrl: null, bio: null, regionCode: 'NZ-AUK', homeArea: input.homeArea }))
    const { router } = renderApp('/onboarding?next=%2Factivities', { auth: signedIn })
    await userEvent.type(await screen.findByLabelText('Username'), ' Mia_Chen ')
    await userEvent.type(screen.getByLabelText('Display name'), 'Mia Chen')
    await userEvent.click(screen.getByRole('button', { name: 'Create profile' }))
    await screen.findByRole('heading', { name: 'Activities' })
    expect(router.state.location.pathname).toBe('/activities')
    expect(createMyProfile).toHaveBeenCalledWith({ username: 'mia_chen', displayName: 'Mia Chen', homeArea: 'North Shore' })
  })
})
