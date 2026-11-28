import type { Profile } from '@/types'

export const TEST_PROFILE: Profile = { userId: 'u1', username: 'jamie', displayName: 'Jamie Walker', avatarUrl: null, bio: null, regionCode: 'NZ-AUK', homeArea: 'North Shore' }
export const SIGNED_IN = { status: 'signedIn' as const, userId: 'u1', email: 'jamie@example.com' }
