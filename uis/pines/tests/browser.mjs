import { test as base, expect } from 'playwright/test'

async function recordBrowser(context, diagnostics) {
  context.on('page', (page) => {
    page.on('pageerror', (error) => diagnostics.errors.push(error.message))
    page.on('console', (message) => {
      const entry = `${message.text()} ${message.location().url}`
      if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) diagnostics.errors.push(entry)
      if (message.type() === 'warning' || message.location().url.endsWith('/favicon.ico')) diagnostics.warnings.push(entry)
    })
    page.on('requestfailed', (request) => {
      const entry = `${request.url()}: ${request.failure()?.errorText}`
      if (request.resourceType() === 'media' && request.failure()?.errorText === 'net::ERR_ABORTED') diagnostics.warnings.push(entry)
      else diagnostics.errors.push(entry)
    })
  })
}

export const test = base.extend({
  page: async ({ context }, use, testInfo) => {
    const diagnostics = { errors: [], warnings: [] }
    await recordBrowser(context, diagnostics)
    const page = await context.newPage()
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'))
    await use(page)
    if (diagnostics.errors.length || diagnostics.warnings.length) {
      await testInfo.attach('browser-diagnostics', {
        body: JSON.stringify(diagnostics, null, 2),
        contentType: 'application/json'
      })
    }
    expect(diagnostics.errors, 'Browser errors').toEqual([])
  }
})

export async function expectVisibleContent(page) {
  await expect.poll(() => page.locator('#content').evaluate((root) =>
    [...root.querySelectorAll('*')].some((element) => {
      const box = element.getBoundingClientRect()
      return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0 &&
        box.top < innerHeight && box.left < innerWidth
    })
  ), { message: 'Component must contain visible content in the viewport' }).toBe(true)
}

export async function openComponent(page, route) {
  const response = await page.goto(`/?element=${encodeURIComponent(route)}`)
  expect(response.ok()).toBe(true)
  const content = page.locator('#content')
  await expect(content.locator(':scope > :not(script):not(style)').first()).toBeAttached()
  await expect(page.locator('body')).not.toHaveCSS('display', 'none')
  await expectVisibleContent(page)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#content img[src]:not([src=""])').evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
  await page.waitForTimeout(350)
  if (route.includes('monaco')) {
    await page.waitForSelector('.monaco-editor', { timeout: 20000 })
    await page.waitForTimeout(350)
  }
}

export { expect }
