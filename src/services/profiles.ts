import type { Profile } from '@/types'
import { ServiceError } from './errors'
import { run } from './mock/db'
import { supabase } from './supabase'

type ProfileRow = {
  user_id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  region_code: string
  home_area: string | null
}

const COLUMNS = 'user_id, username, display_name, avatar_url, bio, region_code, home_area'

export const toProfile = (r: ProfileRow): Profile => ({
  userId: r.user_id, username: r.username, displayName: r.display_name, avatarUrl: r.avatar_url,
  bio: r.bio, regionCode: r.region_code, homeArea: r.home_area,
})

/** Maps Supabase/PostgREST/network errors to the app's ServiceError codes (spec §8.1). */
export function toServiceError(e: unknown): ServiceError {
  if (e instanceof ServiceError) return e
  if (e instanceof TypeError) return new ServiceError('NETWORK_ERROR', 'Could not reach FishingMate. Check your connection and try again.')
  const code = (e as { code?: string })?.code
  if (code === '23505') return new ServiceError('USERNAME_TAKEN', 'That username is taken.')
  if (code === '23514') return new ServiceError('VALIDATION_ERROR', 'Some details aren’t valid. Check the highlighted fields.')
  if (code === '42501') return new ServiceError('FORBIDDEN', 'You don’t have permission to do that.')
  return new ServiceError('SERVER_ERROR', (e as { message?: string })?.message || 'Something went wrong.')
}

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  if (!id) throw new ServiceError('FORBIDDEN', 'Sign in to continue.')
  return id
}

/** The signed-in user's profile, or null if they haven't finished onboarding. */
export async function getMyProfile(): Promise<Profile | null> {
  const userId = await currentUserId()
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('user_id', userId).maybeSingle<ProfileRow>()
  if (error) throw toServiceError(error)
  return data ? toProfile(data) : null
}

export type NewProfileInput = { username: string; displayName: string; homeArea: string | null }

export async function createMyProfile(input: NewProfileInput): Promise<Profile> {
  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('profiles')
    .insert({ user_id: userId, username: input.username, display_name: input.displayName.trim(), home_area: input.homeArea })
    .select(COLUMNS)
    .single<ProfileRow>()
  if (error) throw toServiceError(error)
  return toProfile(data)
}

export type ProfilePatch = Partial<Pick<Profile, 'displayName' | 'bio' | 'homeArea'>>

export async function updateMyProfile(patch: ProfilePatch): Promise<Profile> {
  const userId = await currentUserId()
  const row: Partial<ProfileRow> = {}
  if (patch.displayName !== undefined) row.display_name = patch.displayName.trim()
  if (patch.bio !== undefined) row.bio = patch.bio?.trim() || null
  if (patch.homeArea !== undefined) row.home_area = patch.homeArea
  const { data, error } = await supabase.from('profiles').update(row).eq('user_id', userId).select(COLUMNS).maybeSingle<ProfileRow>()
  if (error) throw toServiceError(error)
  if (!data) throw new ServiceError('FORBIDDEN', 'You can only edit your own profile.')
  return toProfile(data)
}

export async function isUsernameAvailable(name: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_username_available', { name })
  if (error) throw toServiceError(error)
  return data === true
}

export type ProfileStats = { spots: number; activities: number; friends: number }

/** Demo numbers from the mock until spots (P3), activities (P4) and friends (P5) move to Supabase. */
export function getProfileStats(): Promise<ProfileStats> {
  return run('profiles.stats', db => ({
    spots: db.spots.filter(s => s.createdBy === db.viewerId).length,
    activities: db.members.filter(m => m.userId === db.viewerId && m.status === 'joined').length,
    friends: db.friendships.filter(f => f.includes(db.viewerId)).length,
  }))
}
