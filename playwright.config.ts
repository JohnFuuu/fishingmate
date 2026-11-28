import { defineConfig, devices } from '@playwright/test'
import { localStackEnv } from './tests/e2e/local-stack'

const port = Number(process.env.E2E_PORT || 4173)
const stack = localStackEnv()

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // A server started by someone else may point at the cloud project; always start our own.
    reuseExistingServer: false,
    // Process env beats .env.local in Vite, so the app talks to the local stack.
    env: { VITE_SUPABASE_URL: stack.url, VITE_SUPABASE_ANON_KEY: stack.anonKey },
  },
})
