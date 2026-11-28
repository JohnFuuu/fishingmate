const AUTH_PATHS = ['/sign-in', '/auth/callback', '/onboarding']

/** Only allow same-app relative paths as post-sign-in destinations (prevents open redirects and loops). */
export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  if (AUTH_PATHS.some(p => raw === p || raw.startsWith(`${p}?`) || raw.startsWith(`${p}/`))) return '/'
  return raw
}
