import { test, expect } from 'playwright/test'
import { captureErrors, mountCopy, sourceOf } from './helpers.mjs'

test('theme changes preserve edits and Reload restores the original story', async ({ page }) => {
  const errors = captureErrors(page)
  await page.goto('/?path=/story/tabs--default')
  const canvas = page.frameLocator('#storybook-preview-iframe')
  const notes = canvas.getByLabel('Deployment notes')
  await notes.fill('Keep this exact input')
  for (const [current, next] of [['light', 'dark'], ['dark', 'paper']]) {
    await page.getByRole('button', { name: `theme ${current}` }).click()
    await page.getByRole('option', { name: next }).click()
    await expect(canvas.locator('body')).toHaveAttribute(`data-is-${next}`, '')
    await expect(notes).toHaveValue('Keep this exact input')
  }
  await expect(canvas.locator('body')).toHaveCSS('background-color', 'rgb(243, 243, 243)')
  await page.getByRole('button', { name: 'Reload story' }).click()
  await expect(notes).toHaveValue('')
  expect(errors).toEqual([])
})

test('application layout fills the canvas without extra scrolling', async ({ page }) => {
  await page.goto('/iframe.html?id=application--default&viewMode=story')
  await expect(page.locator('[data-vanilla-example="application"]')).toBeVisible()
  const overflow = await page.evaluate(() => [
    document.documentElement.scrollWidth - innerWidth,
    document.documentElement.scrollHeight - innerHeight
  ])
  expect(overflow).toEqual([0, 0])
})

test('a standalone page can use the distributed runtime, theme and CSS', async ({ page }) => {
  const html = `<!doctype html><link rel="stylesheet" href="./vanilla-tailwind.css">
    <body data-is-paper><main id="example">${sourceOf('tabs')}</main>
    <script src="./pocket-vue.iife.js"></script>
    <script>PocketVue.createApp().mount('#example')</script>`
  await page.route('**/example.html', route => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('/example.html')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(243, 243, 243)')
  await page.getByRole('tab', { name: 'Lifecycle manager' }).press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Operator SDK' })).toBeFocused()
})

test('copied tabs retain edited panels and support roving keyboard focus', async ({ page }) => {
  const errors = captureErrors(page)
  const example = await mountCopy(page, sourceOf('tabs'))
  await example.getByLabel('Deployment notes').fill('Standalone notes')
  await example.getByRole('tab', { name: 'Lifecycle manager' }).press('ArrowRight')
  await expect(example.getByRole('tab', { name: 'Operator SDK' })).toBeFocused()
  await expect(example.getByRole('tabpanel', { name: 'Operator SDK' })).toBeVisible()
  await page.keyboard.press('End')
  await expect(example.getByRole('tab', { name: 'Charmhub' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowRight')
  await expect(example.getByLabel('Deployment notes')).toHaveValue('Standalone notes')
  await expect(example.getByRole('tab', { name: 'Lifecycle manager' })).toBeFocused()
  expect(errors).toEqual([])
})

test('copied modal factory contains focus, isolates the background, restores focus and scroll, and survives rapid reopen', async ({ page, context }) => {
  const errors = captureErrors(page)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/?path=/story/modal--default')
  const canvas = page.frameLocator('#storybook-preview-iframe')
  await canvas.getByRole('button', { name: 'Show modal' }).click()
  await expect(canvas.getByRole('dialog')).toBeVisible()
  const panel = page.getByRole('button', { name: 'Open addon panel' })
  if (await panel.isVisible()) await panel.click()
  await page.getByRole('tab', { name: 'Code', exact: true }).click()
  await page.getByRole('button', { name: 'Copy', exact: true }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sourceOf('modal').trimEnd())
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain('function VanillaModal()')
  await mountCopy(page, copied)
  await page.evaluate(() => {
    const outside = document.createElement('button')
    outside.textContent = 'Outside the example'
    document.body.append(outside)
    document.body.style.overflow = 'auto'
  })
  const trigger = page.getByRole('button', { name: 'Show modal' })
  await trigger.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const close = page.getByRole('button', { name: 'Close active modal' })
  await expect(close).toBeFocused()
  expect(await page.getByText('Outside the example', { exact: true }).evaluate(element => element.inert)).toBe(true)
  await close.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Close help' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(trigger).toBeFocused()
  expect(await page.locator('body').evaluate(element => element.style.overflow)).toBe('auto')
  expect(await page.getByText('Outside the example', { exact: true }).evaluate(element => element.inert)).toBe(false)
  await trigger.click()
  await page.keyboard.press('Escape')
  await trigger.click()
  await page.getByRole('button', { name: 'Close help' }).click()
  await expect(trigger).toBeFocused()
  expect(errors).toEqual([])
})

test('copied navigation opens on mobile, supports dropdown keys, dismisses outside, and adapts to a breakpoint change', async ({ page }, testInfo) => {
  const errors = captureErrors(page)
  const example = await mountCopy(page, sourceOf('navigation'))
  const mobile = testInfo.project.name === 'mobile'
  const menu = example.getByRole('button', { name: 'Menu', exact: true })
  const products = example.getByRole('button', { name: 'Products', exact: true, includeHidden: true })
  if (mobile) {
    await expect(products).toBeHidden()
    await menu.click()
    await expect(products).toBeVisible()
  } else await expect(menu).toBeHidden()
  await products.press('ArrowDown')
  await expect(example.getByRole('link', { name: 'Desktop', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(products).toBeFocused()
  await expect(products).toHaveAttribute('aria-expanded', 'false')
  await products.click()
  await page.mouse.click(5, 600)
  await expect(products).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: mobile ? 1440 : 390, height: 1000 })
  if (mobile) await expect(products).toBeVisible()
  else {
    await expect(products).toBeHidden()
    await menu.click()
    await expect(products).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('copied search and filter supports keyboard selection, literal free text, native form values, chip removal, and reset', async ({ page }) => {
  const errors = captureErrors(page)
  const example = await mountCopy(page, sourceOf('search-and-filter'))
  const input = example.getByLabel('Search and filter', { exact: true })
  await input.fill('aws')
  await expect(example.locator('[data-p-filter-panel-section__chips] button')).toHaveCount(1)
  await input.press('ArrowDown')
  await expect(example.locator('[data-p-filter-panel-section__chips]').getByRole('button', { name: /AWS/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(example.getByRole('button', { name: 'Remove AWS' })).toBeVisible()
  await expect(input).toHaveValue('')
  await input.fill('us-east')
  await example.locator('[data-p-filter-panel-section__chips]').getByRole('button', { name: /us-east1/ }).click()
  await input.fill('<img src=x onerror=alert(1)>')
  await expect(example.locator('[data-p-search-and-filter__search-query]')).toHaveText('<img src=x onerror=alert(1)>')
  const submitted = await example.locator('form').evaluate(form => Object.fromEntries(new FormData(form)))
  expect(submitted).toEqual({ search: '<img src=x onerror=alert(1)>', cloud: 'AWS', region: 'us-east1' })
  await input.press('Escape')
  await expect(example.locator('[data-p-search-and-filter__panel]')).toBeHidden()
  await example.getByRole('button', { name: 'Remove AWS' }).click()
  await expect(example.getByRole('button', { name: 'Remove AWS' })).toHaveCount(0)
  await example.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(input).toHaveValue('')
  expect(await example.locator('form').evaluate(form => Object.fromEntries(new FormData(form)))).toEqual({ search: '' })
  expect(errors).toEqual([])
})
