import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext', () => {
  it('keeps in-app relative paths', () => {
    expect(safeNext('/activities/x')).toBe('/activities/x')
    expect(safeNext('/activities?area=North%20Shore')).toBe('/activities?area=North%20Shore')
  })
  it('falls back to / for anything that could leave the app', () => {
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', 'activities', '', null, undefined]) {
      expect(safeNext(bad), String(bad)).toBe('/')
    }
  })
  it('never loops back to auth pages', () => {
    expect(safeNext('/sign-in?next=/x')).toBe('/')
    expect(safeNext('/auth/callback')).toBe('/')
  })
})
