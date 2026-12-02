import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  timeout: 30_000,
  workers: 2,
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.VENTURE_BROWSER_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
})
