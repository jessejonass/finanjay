import { defineConfig, devices } from '@playwright/test'

process.loadEnvFile('.env.local')

export const AUTH_FILE = 'playwright/.auth/user.json'

export default defineConfig({
  testDir: 'tests/e2e',
  // Every spec shares one test account, so they cannot overlap.
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3100',
    locale: 'pt-BR',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'app', testMatch: /\.spec\.ts/, dependencies: ['setup'], use: { storageState: AUTH_FILE } },
  ],
  webServer: {
    command: 'npm run build && npm run start -- --port 3100',
    url: 'http://localhost:3100/login',
    timeout: 180_000,
    reuseExistingServer: true,
  },
})
