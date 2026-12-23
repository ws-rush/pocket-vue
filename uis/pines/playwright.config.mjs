import { defineConfig } from 'playwright/test'

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  reporter: [['list'], ['json', { outputFile: './test-results/results.json' }]],
  timeout: 30000,
  expect: { timeout: 5000 },
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4180',
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4180 --strictPort',
    url: 'http://127.0.0.1:4180',
    reuseExistingServer: false
  }
})
