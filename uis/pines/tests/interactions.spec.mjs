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

test('accordion keeps button keyboard behavior and only one section open', async ({ page }) => {
  await openComponent(page, 'accordion')
  const buttons = page.locator('#content button')
  await expect(buttons).toHaveCount(3)
  await buttons.nth(0).press('Enter')
  await expect(page.getByText('Pines is a UI library built for AlpineJS and TailwindCSS.', { exact: true })).toBeVisible()
  await buttons.nth(1).press('Enter')
  await expect(page.getByText('Pines is a UI library built for AlpineJS and TailwindCSS.', { exact: true })).not.toBeVisible()
})

test('modal opens, closes with Escape, and restores trigger focus', async ({ page }) => {
  await openComponent(page, 'modal')
  await page.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Modal Title' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Modal Title' })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Open', exact: true })).toBeFocused()
})
