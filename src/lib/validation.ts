export const normalizeUsername = (s: string): string => s.trim().toLowerCase()

/** Mirrors the DB check `^[a-z0-9_]{3,20}$` (after lowercasing). Returns an error message or null. */
export function validateUsername(raw: string): string | null {
  const s = normalizeUsername(raw)
  if (s.length < 3) return 'Usernames need at least 3 characters.'
  if (s.length > 20) return 'Usernames can be up to 20 characters.'
  if (!/^[a-z0-9_]+$/.test(s)) return 'Use only letters, numbers and underscores.'
  return null
}

export const AUCKLAND_AREAS = ['North Shore', 'Central Auckland', 'East Auckland', 'West Auckland', 'South Auckland', 'Waitematā Harbour'] as const
