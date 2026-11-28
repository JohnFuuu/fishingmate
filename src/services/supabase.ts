import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Names of required env vars that are missing, so the app can show a clear setup error instead of a blank page. */
export function getSupabaseConfigError(env: { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string } = import.meta.env): string | null {
  const missing = (['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'] as const).filter(k => !env[k])
  return missing.length ? `Missing configuration: ${missing.join(', ')}. Copy .env.example to .env.local and fill it in.` : null
}

/**
 * The one browser client. `implicit` flow so a magic link works even when opened in a different
 * browser/app than the one that requested it (PKCE would require the same browser).
 * Uses only the public (publishable/anon) key; RLS protects the data. */
export const supabase: SupabaseClient = createClient(url || 'http://localhost:54321', anonKey || 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
})
