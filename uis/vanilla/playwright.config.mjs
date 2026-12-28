import { defineConfig } from 'playwright/test'
import { existsSync } from 'node:fs'

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  reporter: 'list',
  timeout: 20000,
  expect: { timeout: 5000 },
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4182',
    colorScheme: 'light',
    locale: 'en-US'
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 }, launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args: ['--no-sandbox'] } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args: ['--no-sandbox'] } } },
  ],
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4182 --strictPort',
    url: 'http://127.0.0.1:4182',
    reuseExistingServer: false
  }
})
