import { describe, expect, it } from 'vitest'
import { toServiceError, toProfile } from './profiles'

describe('profiles service mapping', () => {
  it('maps a DB row to a Profile', () => {
    expect(toProfile({ user_id: 'u1', username: 'mia', display_name: 'Mia', avatar_url: null, bio: null, region_code: 'NZ-AUK', home_area: 'North Shore' }))
      .toEqual({ userId: 'u1', username: 'mia', displayName: 'Mia', avatarUrl: null, bio: null, regionCode: 'NZ-AUK', homeArea: 'North Shore' })
  })
  it('maps unique violations to USERNAME_TAKEN', () => {
    expect(toServiceError({ code: '23505', message: 'dup' }).code).toBe('USERNAME_TAKEN')
  })
  it('maps check violations to VALIDATION_ERROR', () => {
    expect(toServiceError({ code: '23514', message: 'check' }).code).toBe('VALIDATION_ERROR')
  })
  it('maps fetch failures to NETWORK_ERROR', () => {
    expect(toServiceError(new TypeError('Failed to fetch')).code).toBe('NETWORK_ERROR')
  })
  it('maps RLS rejections to FORBIDDEN', () => {
    expect(toServiceError({ code: '42501', message: 'rls' }).code).toBe('FORBIDDEN')
  })
})
