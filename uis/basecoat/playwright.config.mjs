import { defineConfig } from 'playwright/test'

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  reporter: 'list',
  timeout: 30000,
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4181',
    colorScheme: 'light',
    locale: 'en-US',
    timezoneId: 'UTC',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      args: ['--no-sandbox']
    }
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4181 --strictPort',
    url: 'http://127.0.0.1:4181',
    reuseExistingServer: false
  }
})
