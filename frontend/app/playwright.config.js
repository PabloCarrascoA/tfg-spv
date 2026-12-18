import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import process from 'node:process'

const api = 'http://127.0.0.1:18080'
const baseURL = 'http://127.0.0.1:15173'

// Los procesos de Playwright heredan el modo visual del proceso principal.
if (process.argv.includes('--headed')) process.env.E2E_VISUAL = '1'
const visual = process.env.E2E_VISUAL === '1'

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: visual ? 90000 : 30000,
  use: {
    baseURL,
    launchOptions: { slowMo: visual ? 500 : 0 },
    channel: existsSync('/Applications/Google Chrome.app') ? 'chrome' : 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'python -B ../frontend/app/e2e/servidor.py',
      cwd: '../../backend',
      url: api,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 15173 --strictPort',
      env: { E2E_API_URL: api },
      url: baseURL,
    },
  ],
})
