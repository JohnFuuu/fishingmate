import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT || 4173)

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
  },
})
