import { test, expect, openComponent } from './browser.mjs'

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
  // the collapse panel is the grid div after each header label; collapsed
  // text is clipped but keeps a layout box, so the panel container (zero
  // height when closed) is the reliable visibility target
  const panel1 = page.locator('label[for="accordion-1"] + div')
  const panel2 = page.locator('label[for="accordion-2"] + div')

  // keyboard: select the first section with Space (native radio semantics)
  await radios.nth(0).press('Space')
  await expect(panel1).toBeVisible()

  // radio group semantics: selecting the second section closes the first
  await radios.nth(1).press('Space')
  await expect(radios.nth(1)).toBeChecked()
  await expect(panel2).toBeVisible()
  await expect(panel1).not.toBeVisible()

  // the open section exposes its close overlay (the hidden close radio), so
  // clicking the open header collapses it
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
  // entry (@starting-style transition) settles at fully visible
  await expect(toast.locator('span').first()).toHaveCSS('opacity', '1', { timeout: 3000 })

  // the X dismiss: the burn-out animation ends and the toast is removed
  await toast.locator('span.absolute.right-0').click()
  await expect(page.locator('#content li')).toHaveCount(0, { timeout: 3000 })

  // auto-dismiss: the toast-life animation fires animationend and removes it
  await pop.click()
  await expect(page.locator('#content li').filter({ hasText: 'Default Toast Notification' })).toHaveCount(1)
  await expect(page.locator('#content li')).toHaveCount(0, { timeout: 9000 })
})

test('banner enters after a delay and cycles hidden/visible on close', async ({ page }) => {
  await openComponent(page, 'banner')
  const banner = page.locator('#content > div').first()
  // entrance: 300ms animation delay, then visible and clickable
  await expect(banner).toHaveCSS('pointer-events', 'auto', { timeout: 4000 })

  // the X hides it (~300ms), keeps it hidden ~1s, then it returns
  await banner.locator('button').click()
  await expect(banner).toHaveCSS('pointer-events', 'none', { timeout: 3000 })
  await expect(banner).toHaveCSS('pointer-events', 'auto', { timeout: 4000 })
})

test('copy-to-clipboard shows the notification for three seconds', async ({ page }) => {
  await openComponent(page, 'copy-to-clipboard')
  await page.getByRole('button', { name: 'Copy to Clipboard' }).click()
  const copied = page.getByText('Copied to Clipboard', { exact: true })
  await expect(copied).toBeVisible()
  // the CSS clock reverts the state at 3s; v-show hides the notification
  await expect(copied).not.toBeVisible({ timeout: 6000 })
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
  // the existing transition fades the label in
  await expect(label).toHaveCSS('opacity', '1', { timeout: 3000 })
  // the CSS clock reverts the flag at 2s; the label fades out
  await expect(label).toHaveCSS('opacity', '0', { timeout: 6000 })
})
