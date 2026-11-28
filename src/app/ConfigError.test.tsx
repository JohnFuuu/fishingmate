import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { getSupabaseConfigError } from '@/services/supabase'
import App from '@/App'

afterEach(() => vi.unstubAllEnvs())

describe('missing Supabase configuration', () => {
  it('names each missing variable', () => {
    expect(getSupabaseConfigError({ VITE_SUPABASE_ANON_KEY: 'k' })).toMatch('VITE_SUPABASE_URL')
    expect(getSupabaseConfigError({ VITE_SUPABASE_URL: 'u', VITE_SUPABASE_ANON_KEY: 'k' })).toBeNull()
  })

  it('shows a setup screen instead of a blank page', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'FishingMate isn’t configured' })).toBeInTheDocument()
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeInTheDocument()
  })
})
