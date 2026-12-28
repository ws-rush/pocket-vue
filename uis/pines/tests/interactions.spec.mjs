import { test, expect } from 'playwright/test'

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
  const errors = (await page.consoleMessages()).filter(message => message.type() === 'error')
  expect(errors.map(message => message.text())).toEqual([])
})

async function openComponent(page, slug) {
  await page.goto(`/iframe.html?id=${slug}--default&viewMode=story`)
  await expect(page.locator('#content > :visible').first()).toBeVisible()
  await page.locator('#content img[src]').evaluateAll(images => Promise.all(images.map(image => image.decode())))
}

for (const component of ['popover', 'dropdown-menu']) {
  test(`${component} opens, dismisses with Escape, and closes outside`, async ({ page }) => {
    await openComponent(page, component)
    await page.locator('#content button').first().click()
    await expect(page.getByText(component === 'popover' ? 'Dimensions' : 'My Account', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByText(component === 'popover' ? 'Dimensions' : 'My Account', { exact: true })).not.toBeVisible()
    await page.locator('#content button').first().click()
    await page.waitForTimeout(150)
    await page.mouse.click(5, 300)
    await expect(page.getByText(component === 'popover' ? 'Dimensions' : 'My Account', { exact: true })).not.toBeVisible()
  })
}

test('date-picker selects a day and navigates months', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'))
  await openComponent(page, 'date-picker')
  await expect(page.getByPlaceholder('Select date')).toHaveValue('Jan 15, 2026')
  await page.getByPlaceholder('Select date').click()
  await expect(page.getByText('January', { exact: true })).toBeVisible()
  await page.getByText('20', { exact: true }).click()
  await expect(page.getByPlaceholder('Select date')).toHaveValue('Jan 20, 2026')
  await page.getByPlaceholder('Select date').click()
  await page.getByText('January', { exact: true }).locator('..').locator('..').getByRole('button').last().click()
  await expect(page.getByText('February', { exact: true })).toBeVisible()
})

test('tabs change the visible form', async ({ page }) => {
  await openComponent(page, 'tabs')
  await page.getByRole('button', { name: 'Password', exact: true }).click()
  await expect(page.getByPlaceholder('Current Password')).toBeVisible()
  await expect(page.getByPlaceholder('Name', { exact: true })).not.toBeVisible()
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  await expect(page.getByPlaceholder('Name', { exact: true })).toBeVisible()
})

test('select chooses a value', async ({ page }) => {
  await openComponent(page, 'select')
  await page.locator('#content button').first().click()
  await page.getByText('Eggs', { exact: true }).click()
  await expect(page.locator('#content button').first()).toContainText('Eggs')
})

test('switch toggles with the keyboard', async ({ page }) => {
  await openComponent(page, 'switch')
  const control = page.locator('#content button:visible, #content input[type=checkbox]:visible').first()
  const state = page.locator('#content input[type=checkbox]')
  await expect(state).not.toBeChecked()
  await control.press('Space')
  await expect(state).toBeChecked()
})

test('accordion keeps keyboard toggling and only one section open', async ({ page }) => {
  await openComponent(page, 'accordion')
  const radios = page.locator('#content input.sr-only')
  await expect(radios).toHaveCount(3)
  const panel1 = page.locator('label[for="accordion-1"] + div')
  const panel2 = page.locator('label[for="accordion-2"] + div')

  await radios.nth(0).press('Space')
  await expect(panel1).toBeVisible()

  await radios.nth(1).press('Space')
  await expect(radios.nth(1)).toBeChecked()
  await expect(panel2).toBeVisible()
  await expect(panel1).not.toBeVisible()

  await page.locator('label[for="accordion-close"]:visible').click()
  await expect(radios.nth(1)).not.toBeChecked()
  await expect(panel2).not.toBeVisible()
})

test('modal opens, closes with Escape, and restores trigger focus', async ({ page }) => {
  await openComponent(page, 'modal')
  await page.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Modal Title' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Modal Title' })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Open', exact: true })).toBeFocused()
})

test('toast pops, dismisses on click, and auto-dismisses', async ({ page }) => {
  await openComponent(page, 'toast')
  const pop = page.getByRole('button', { name: 'Default', exact: true }).first()

  await pop.click()
  const toast = page.locator('#content li').filter({ hasText: 'Default Toast Notification' })
  await expect(toast).toHaveCount(1)
  await expect(toast.locator('span').first()).toHaveCSS('opacity', '1', { timeout: 3000 })

  await toast.locator('span.absolute.right-0').click()
  await expect(page.locator('#content li')).toHaveCount(0, { timeout: 3000 })

  await pop.click()
  await expect(page.locator('#content li').filter({ hasText: 'Default Toast Notification' })).toHaveCount(1)
  await expect(page.locator('#content li')).toHaveCount(0, { timeout: 9000 })
})

test('banner enters after a delay and cycles hidden/visible on close', async ({ page }) => {
  await openComponent(page, 'banner')
  const banner = page.locator('#content > div').first()
  await expect(banner).toHaveCSS('pointer-events', 'auto', { timeout: 4000 })

  await banner.locator('button').click()
  await expect(banner).toHaveCSS('pointer-events', 'none', { timeout: 3000 })
  await expect(banner).toHaveCSS('pointer-events', 'auto', { timeout: 4000 })
})

test('copy-to-clipboard writes the text and clears the notification', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await openComponent(page, 'copy-to-clipboard')
  await page.getByRole('button', { name: 'Copy to Clipboard' }).click()
  const copied = page.getByText('Copied to Clipboard', { exact: true })
  await expect(copied).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Copy to Clipboard')
  await expect(copied).not.toBeVisible({ timeout: 6000 })
})

test('copy-to-clipboard reports a denied write instead of claiming success', async ({ page }) => {
  await openComponent(page, 'copy-to-clipboard')
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  })
  await page.getByRole('button', { name: 'Copy to Clipboard' }).click()
  await expect(page.getByRole('alert')).toHaveText('Could not copy')
  await expect(page.getByText('Copied to Clipboard', { exact: true })).not.toBeVisible()
})

test('command search renders the icon for a non-default result', async ({ page }) => {
  await openComponent(page, 'command')
  const content = page.locator('#content')
  await content.getByRole('textbox').fill('keyboard')
  const result = content.getByText('Keyboard Settings', { exact: true })
  await expect(result).toBeVisible()
  await expect(result.locator('..').locator('[aria-hidden="true"]')).toHaveCSS('mask-image', /data:image\/svg\+xml/)
})

test('rating shows the flash label for two seconds', async ({ page }) => {
  await openComponent(page, 'rating')
  const stars = page.locator('#content ul > li')
  const first = stars.first().locator(':visible')
  const empty = await first.evaluate(icon => getComputedStyle(icon).maskImage)
  expect(empty).toContain('data:image/svg+xml')
  await stars.nth(2).click()
  await expect(first).toHaveCSS('mask-image', /data:image\/svg\+xml/)
  await expect(first).not.toHaveCSS('mask-image', empty)
  const label = page.getByText('Rated 3 Stars', { exact: true })
  await expect(label).toHaveCSS('opacity', '1', { timeout: 3000 })
  await expect(label).toHaveCSS('opacity', '0', { timeout: 6000 })
})
