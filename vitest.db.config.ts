import { defineConfig } from 'vitest/config'
import path from 'node:path'

/** Integration tests against the LOCAL Supabase stack (`pnpm db:start`). Never points at the cloud project. */
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  test: {
    environment: 'node',
    include: ['tests/db/**/*.test.ts'],
    globalSetup: ['./tests/db/global-setup.ts'],
    fileParallelism: false,
  },
})
