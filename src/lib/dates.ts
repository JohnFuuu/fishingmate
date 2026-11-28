/** All display uses Pacific/Auckland; storage/transport uses UTC ISO strings (spec §4.2, §8.1). */
export const APP_TIME_ZONE = 'Pacific/Auckland'

const partsFormatter = new Intl.DateTimeFormat('en-NZ', {
  timeZone: APP_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function zonedParts(ms: number) {
  const p = Object.fromEntries(partsFormatter.formatToParts(new Date(ms)).map(x => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second }
}

/** Offset of Auckland from UTC at the given instant, in ms. */
function offsetAt(ms: number): number {
  const z = zonedParts(ms)
  return Date.UTC(z.y, z.m - 1, z.d, z.h, z.mi, z.s) - Math.floor(ms / 1000) * 1000
}

/** Interpret a wall-clock date/time in Auckland and return the UTC ISO instant. */
export function aucklandLocalToUtc(date: string, time: string): string {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const tm = /^(\d{2}):(\d{2})$/.exec(time)
  if (!dm || !tm) throw new Error(`Invalid local date/time: ${date} ${time}`)
  const [y, m, d, h, mi] = [+dm[1], +dm[2], +dm[3], +tm[1], +tm[2]]
  if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || mi > 59) throw new Error(`Invalid local date/time: ${date} ${time}`)
  const wall = Date.UTC(y, m - 1, d, h, mi)
  let utc = wall - offsetAt(wall)
  utc = wall - offsetAt(utc) // second pass corrects across a DST transition
  return new Date(utc).toISOString()
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-NZ', { timeZone: APP_TIME_ZONE, ...opts })
const weekdayShort = fmt({ weekday: 'short' })
const weekdayLong = fmt({ weekday: 'long' })
const monthShort = fmt({ month: 'short' })
const dayNum = fmt({ day: 'numeric' })
const timeFmt = fmt({ hour: 'numeric', minute: '2-digit', hour12: true })

/** "SAT, 5 DEC" */
export function formatDatePill(iso: string): string {
  const d = new Date(iso)
  return `${weekdayShort.format(d)}, ${dayNum.format(d)} ${monthShort.format(d)}`.toUpperCase()
}

/** "5:30 AM" */
export function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso)).replace(/\s?([ap])\.?m\.?/i, (_, x: string) => ` ${x.toUpperCase()}M`)
}

export function formatDayNumber(iso: string): { day: string; month: string; weekday: string } {
  const d = new Date(iso)
  return { day: dayNum.format(d), month: monthShort.format(d).toUpperCase(), weekday: weekdayLong.format(d) }
}

/** Auckland calendar date as an <input type="date"> value. */
export function toAucklandDateInput(iso: string): string {
  const z = zonedParts(new Date(iso).getTime())
  return `${z.y}-${String(z.m).padStart(2, '0')}-${String(z.d).padStart(2, '0')}`
}

export function formatRelative(iso: string, now: Date = new Date()): string {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'Yesterday' : `${days} days ago`
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const weekdayEn = fmt({ weekday: 'short' })
const enUs = new Intl.DateTimeFormat('en-US', { timeZone: APP_TIME_ZONE, weekday: 'short' })

/** 0 = Sunday … 6 = Saturday, in Auckland. */
export function aucklandWeekday(iso: string): number {
  return WEEKDAYS.indexOf(enUs.format(new Date(iso)))
}

/** Compact list timestamp: "9:42 AM" today, "Tue" within 6 days, else "20 Nov". */
export function formatShortWhen(iso: string, now: Date = new Date()): string {
  const day = toAucklandDateInput(iso)
  if (day === toAucklandDateInput(now.toISOString())) return formatTime(iso)
  const days = (now.getTime() - new Date(iso).getTime()) / 86_400_000
  if (days < 6) return weekdayEn.format(new Date(iso))
  const d = new Date(iso)
  return `${dayNum.format(d)} ${monthShort.format(d)}`
}
