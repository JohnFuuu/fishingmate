import { execSync } from 'node:child_process'

/** URL/keys of the LOCAL Supabase stack. E2E never talks to the cloud project. */
export function localStackEnv(): { url: string; anonKey: string; mailpitUrl: string } {
  let out: string
  try {
    out = execSync('pnpm exec supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    throw new Error('Local Supabase is not running. Start it with `pnpm db:start`.')
  }
  const env = Object.fromEntries(out.split('\n').map(l => /^([A-Z_]+)="?(.*?)"?$/.exec(l.trim())).filter(Boolean).map(m => [m![1], m![2]]))
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(env.API_URL ?? '')) throw new Error(`Refusing to run e2e against ${env.API_URL}`)
  return { url: env.API_URL, anonKey: env.PUBLISHABLE_KEY || env.ANON_KEY, mailpitUrl: env.MAILPIT_URL || 'http://127.0.0.1:54324' }
}
