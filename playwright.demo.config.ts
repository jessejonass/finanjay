import { defineConfig, devices } from '@playwright/test'

const URL = 'http://localhost:3200'

export default defineConfig({
  testDir: 'tests/demo',
  reporter: 'list',
  use: { baseURL: URL, locale: 'pt-BR', screenshot: 'only-on-failure', ...devices['Desktop Chrome'] },
  webServer: {
    command: 'npm run build && npm run start -- --port 3200',
    url: URL,
    timeout: 180_000,
    // Blank values win over .env.local, so this run proves the demo never needs Supabase.
    env: { DEMO_MODE: 'true', NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
  },
})
