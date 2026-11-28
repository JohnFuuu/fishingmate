import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = () => process.env.TEST_SUPABASE_URL!
const opts = { auth: { persistSession: false, autoRefreshToken: false } }

export const anonClient = (): SupabaseClient => createClient(url(), process.env.TEST_SUPABASE_ANON_KEY!, opts)
export const adminClient = (): SupabaseClient => createClient(url(), process.env.TEST_SUPABASE_SERVICE_KEY!, opts)

/** Creates a confirmed user on the local stack and returns a client signed in as them. */
export async function createTestUser(label: string): Promise<{ client: SupabaseClient; userId: string }> {
  const email = `${label}-${crypto.randomUUID().slice(0, 8)}@test.local`
  const password = `pw-${crypto.randomUUID()}`
  const { data, error } = await adminClient().auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  const client = anonClient()
  const signIn = await client.auth.signInWithPassword({ email, password })
  if (signIn.error) throw signIn.error
  return { client, userId: data.user.id }
}

export const uniqueName = (base: string) => `${base}_${Math.random().toString(36).slice(2, 8)}`
