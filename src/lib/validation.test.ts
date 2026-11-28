import { describe, expect, it } from 'vitest'
import { normalizeUsername, validateUsername } from './validation'

describe('validateUsername', () => {
  it('accepts lowercase letters, numbers and underscores', () => expect(validateUsername('reel_mia_2')).toBeNull())
  it('lowercases before checking', () => {
    expect(validateUsername('Mia')).toBeNull()
    expect(normalizeUsername('  Mia_Chen ')).toBe('mia_chen')
  })
  it('requires 3–20 characters', () => {
    expect(validateUsername('ab')).toBe('Usernames need at least 3 characters.')
    expect(validateUsername('x'.repeat(21))).toBe('Usernames can be up to 20 characters.')
  })
  it('rejects spaces and symbols', () => {
    expect(validateUsername('bad name')).toBe('Use only letters, numbers and underscores.')
    expect(validateUsername('mia!')).toBe('Use only letters, numbers and underscores.')
  })
})
