import { execSync } from 'node:child_process'

/** Reads the local stack's URL and keys from `supabase status`; refuses to run against anything but localhost. */
export default function setup() {
  let out: string
  try {
    out = execSync('pnpm exec supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    throw new Error('Local Supabase is not running. Start it with `pnpm db:start`.')
  }
  const env = Object.fromEntries(
    out.split('\n').map(l => /^([A-Z_]+)="?(.*?)"?$/.exec(l.trim())).filter(Boolean).map(m => [m![1], m![2]]),
  )
  const url = env.API_URL
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error(`Refusing to run DB tests against ${url}`)
  process.env.TEST_SUPABASE_URL = url
  process.env.TEST_SUPABASE_ANON_KEY = env.PUBLISHABLE_KEY || env.ANON_KEY
  process.env.TEST_SUPABASE_SERVICE_KEY = env.SECRET_KEY || env.SERVICE_ROLE_KEY
}
