import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/renderApp'
import { sendMagicLink } from '@/services/auth'

vi.mock('@/services/auth', async orig => ({ ...(await orig<typeof import('@/services/auth')>()), sendMagicLink: vi.fn() }))

beforeEach(() => { vi.mocked(sendMagicLink).mockReset() })

describe('SignInPage', () => {
  it('validates the email before sending', async () => {
    renderApp('/sign-in')
    await userEvent.type(await screen.findByLabelText('Email'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(sendMagicLink).not.toHaveBeenCalled()
  })

  it('sends a link that returns to the requested page', async () => {
    vi.mocked(sendMagicLink).mockResolvedValue()
    renderApp('/sign-in?next=%2Factivities')
    await userEvent.type(await screen.findByLabelText('Email'), ' Mia@Example.com ')
    await userEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(screen.getByText(/mia@example.com/)).toBeInTheDocument()
    expect(sendMagicLink).toHaveBeenCalledWith('mia@example.com', '/activities')
  })

  it('shows the service error, e.g. the email rate limit', async () => {
    vi.mocked(sendMagicLink).mockImplementation(async () => { throw new Error('Email rate limit exceeded') })
    renderApp('/sign-in')
    await userEvent.type(await screen.findByLabelText('Email'), 'mia@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }))
    expect(await screen.findByText('Email rate limit exceeded')).toBeInTheDocument()
  })

  it('sends signed-in users straight on to next', async () => {
    const { router } = renderApp('/sign-in?next=%2Factivities', { auth: { status: 'signedIn', userId: 'u1', email: 'a@b.c' } })
    await screen.findByRole('heading', { name: 'Activities' })
    expect(router.state.location.pathname).toBe('/activities')
  })
})
