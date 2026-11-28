import { describe, expect, it } from 'vitest'
import { aucklandLocalToUtc, formatDatePill, formatTime, formatDayNumber, toAucklandDateInput, formatRelative, formatShortWhen, aucklandWeekday } from './dates'

describe('aucklandLocalToUtc', () => {
  it('converts summer (NZDT, +13) local time to UTC', () => {
    expect(aucklandLocalToUtc('2026-01-10', '06:00')).toBe('2026-01-09T17:00:00.000Z')
  })
  it('converts winter (NZST, +12) local time to UTC', () => {
    expect(aucklandLocalToUtc('2026-07-10', '06:00')).toBe('2026-07-09T18:00:00.000Z')
  })
  it('handles the day DST starts (27 Sep 2026, 2am→3am)', () => {
    expect(aucklandLocalToUtc('2026-09-27', '12:00')).toBe('2026-09-26T23:00:00.000Z')
  })
  it('rejects malformed input', () => {
    expect(() => aucklandLocalToUtc('2026-13-01', '06:00')).toThrow()
    expect(() => aucklandLocalToUtc('2026-01-01', '6am')).toThrow()
  })
})

describe('Auckland formatting', () => {
  const iso = '2026-12-04T16:30:00.000Z' // Sat 5 Dec 2026, 5:30 AM NZDT
  it('formats a date pill', () => expect(formatDatePill(iso)).toBe('SAT, 5 DEC'))
  it('formats a time', () => expect(formatTime(iso)).toBe('5:30 AM'))
  it('formats day number', () => expect(formatDayNumber(iso)).toEqual({ day: '5', month: 'DEC', weekday: 'Saturday' }))
  it('round-trips to a date input value', () => expect(toAucklandDateInput(iso)).toBe('2026-12-05'))
  it('formats relative times', () => {
    const now = new Date('2026-12-05T00:00:00.000Z')
    expect(formatRelative('2026-12-04T23:50:00.000Z', now)).toBe('10 minutes ago')
    expect(formatRelative('2026-12-04T22:00:00.000Z', now)).toBe('2 hours ago')
    expect(formatRelative('2026-12-03T22:00:00.000Z', now)).toBe('Yesterday')
  })
})

describe('formatShortWhen', () => {
  const now = new Date('2026-12-05T02:00:00.000Z') // Sat 5 Dec, 3:00 PM NZDT
  it('shows time for today', () => expect(formatShortWhen('2026-12-04T20:42:00.000Z', now)).toBe('9:42 AM'))
  it('shows weekday within a week', () => expect(formatShortWhen('2026-12-01T02:00:00.000Z', now)).toBe('Tue'))
  it('shows date when older', () => expect(formatShortWhen('2026-11-20T02:00:00.000Z', now)).toBe('20 Nov'))
  it('gives Auckland weekday index', () => expect(aucklandWeekday('2026-12-04T16:30:00.000Z')).toBe(6))
})
