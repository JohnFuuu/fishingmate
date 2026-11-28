import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { AsyncState } from './AsyncState'
import { ServiceError } from '@/services/errors'

let attempts = 0
function Probe({ fail = 1, code = 'NETWORK_ERROR' as const }) {
  const q = useQuery({
    queryKey: ['probe', code],
    queryFn: async () => { attempts++; if (attempts <= fail) throw new ServiceError(code, 'Could not reach FishingMate.'); return ['a'] },
  })
  return <AsyncState query={q} notFound={<p>Gone</p>}>{d => <p>Loaded {d.length}</p>}</AsyncState>
}
const renderWithClient = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>)

beforeEach(() => { attempts = 0 })

describe('AsyncState', () => {
  it('shows an error with Retry and recovers after retrying', async () => {
    renderWithClient(<Probe />)
    expect(await screen.findByText('Could not reach FishingMate.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Loaded 1')).toBeInTheDocument()
  })
  it('renders the notFound slot for *_NOT_FOUND errors', async () => {
    renderWithClient(<Probe fail={99} code={'SPOT_NOT_FOUND' as never} />)
    expect(await screen.findByText('Gone')).toBeInTheDocument()
  })
})
