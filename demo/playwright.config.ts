import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:5198', viewport: { width: 1000, height: 800 } },
  webServer: { command: 'npx vite --port 5198 --strictPort', url: 'http://localhost:5198/e2e/', reuseExistingServer: false },
})
