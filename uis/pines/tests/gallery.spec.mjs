import { readFileSync } from 'node:fs'
import { test, expect } from 'playwright/test'

const tabsSource = readFileSync(new URL('../elements/tabs.html', import.meta.url), 'utf8')

for (const route of [
  { name: 'element', query: '?element=tabs', title: 'Tabs', content: '#content #name' },
  { name: 'example', query: '?element=tabs-examples/example-01', title: 'Tabs · Example 01', content: '#content button[data-tab="1"]' },
  { name: 'guide', query: '?start=introduction', title: 'Introduction', content: '#content h2' }
]) {
  test(`logo and Back survive the ${route.name} page`, async ({ page }) => {
    await page.goto(`/${route.query}`)
    await expect(page.locator('.gallery-title')).toHaveText(route.title)
    await expect(page.locator(route.content).first()).toBeVisible()
    const logo = page.getByRole('link', { name: 'Pines home' })
    await expect(logo).toBeVisible()
    const wordmark = logo.locator('[aria-hidden="true"]')
    await expect(wordmark).toBeVisible()
    await expect(wordmark).toHaveCSS('mask-image', /data:image\/svg\+xml/)
    const box = await wordmark.boundingBox()
    expect(box.width / box.height).toBeCloseTo(355 / 99, 2)
    await expect(logo).toHaveAttribute('href', './')
    const back = page.getByRole('link', { name: 'Back to list' })
    await expect(back).toBeVisible()
    await back.click()
    await expect(page.getByRole('navigation', { name: 'Pines library' })).toBeVisible()
    await expect(page).toHaveURL('/')
  })
}

test('home keeps a basic nested list and navigable guide links', async ({ page }) => {
  await page.goto('/')
  const list = page.getByRole('navigation', { name: 'Pines library' })
  await expect(list).toBeVisible()
  await expect(list.getByRole('heading', { name: 'Getting Started' })).toBeVisible()
  await expect(list.getByRole('heading', { name: 'Elements' })).toBeVisible()
  for (const [title, slug] of [
    ['Introduction', 'introduction'], ['How To Use', 'how-to-use'], ['Contribution', 'contribution']
  ]) {
    await expect(list.getByRole('link', { name: title, exact: true })).toHaveAttribute('href', `?start=${slug}`)
  }
  const tabs = page.locator('#elements > li').filter({ has: page.getByRole('link', { name: 'Tabs', exact: true }) })
  await expect(tabs.getByRole('link', { name: 'Tabs', exact: true })).toHaveAttribute('href', '?element=tabs')
  await tabs.locator('ul').getByRole('link', { name: 'Example 01', exact: true }).click()
  await expect(page).toHaveURL('/?element=tabs-examples/example-01')
  await expect(page.locator('.gallery-title')).toHaveText('Tabs · Example 01')
  await page.getByRole('link', { name: 'Back to list' }).click()
  await page.getByRole('link', { name: 'Introduction', exact: true }).click()
  await expect(page).toHaveURL('/?start=introduction')
  await expect(page.locator('#content h2')).toHaveText('Introduction')
  await expect(page.getByRole('tablist', { name: 'Example view' })).toBeHidden()
})

test('theme persists on reload while previews keep authored light colors', async ({ page }) => {
  await page.goto('/?element=tabs')
  await expect(page.locator('#content #name')).toHaveValue('Adam Wathan')
  await expect(page.locator('html')).toHaveAttribute('data-pines-theme', 'light')
  await expect(page.locator('#pines-gallery')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-pines-theme', 'dark')
  await page.locator('.gallery-title').hover()
  await expect(page.locator('#pines-gallery')).toHaveCSS('background-color', 'rgb(9, 9, 11)')
  await expect(page.getByRole('button', { name: 'Use light theme' })).toHaveCSS('color', 'rgb(250, 250, 250)')
  await expect(page.getByRole('button', { name: 'Use light theme' })).toHaveCSS('background-color', 'rgb(9, 9, 11)')
  await expect(page.locator('#preview-panel')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('#content')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('#content #name')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.getByRole('tab', { name: 'HTML', exact: true }).click()
  await expect(page.locator('#source-panel')).toHaveCSS('background-color', 'rgb(39, 39, 42)')
  await expect(page.locator('#source-panel')).toHaveCSS('color', 'rgb(250, 250, 250)')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-pines-theme', 'dark')
  await expect(page.locator('#content #name')).toHaveValue('Adam Wathan')
  await page.getByRole('button', { name: 'Use light theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-pines-theme', 'light')
  await expect(page.getByRole('button', { name: 'Use dark theme' })).toBeVisible()
})

test('gallery chrome does not restyle the image-gallery grid', async ({ page }) => {
  await page.goto('/?element=image-gallery')
  const grid = page.locator('#content #gallery')
  await expect(grid).toBeVisible()
  await expect(grid).toHaveCSS('padding-top', '0px')
  await expect(grid).toHaveCSS('padding-bottom', '0px')
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await expect(grid).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(page.locator('#preview-panel')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('HTML and clipboard contain exact original bytes without widening the page', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/?element=tabs')
  await page.getByRole('tab', { name: 'HTML', exact: true }).click()
  const panel = page.locator('#source-panel')
  await expect(panel).toBeVisible()
  expect(await panel.locator('code').textContent()).toBe(tabsSource)
  await page.getByRole('button', { name: 'Copy HTML', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Copied!', exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(tabsSource)
  expect(await panel.evaluate(element => {
    element.scrollLeft = 100
    return element.scrollLeft
  })).toBeGreaterThan(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth)
  )
})

test('switching views preserves component state and reset restores initial values', async ({ page }) => {
  await page.goto('/?element=tabs')
  const content = page.locator('#content')
  await expect(content.getByLabel('Name', { exact: true })).toHaveValue('Adam Wathan')
  await expect(content.getByLabel('Username', { exact: true })).toHaveValue('@adamwathan')
  await content.getByLabel('Name', { exact: true }).fill('Gallery visitor')
  await content.getByLabel('Username', { exact: true }).fill('@visitor')
  await content.getByRole('button', { name: 'Password', exact: true }).click()
  await content.getByLabel('Current Password', { exact: true }).fill('temporary-example')
  await page.getByRole('tab', { name: 'HTML', exact: true }).click()
  await expect(page.locator('#source-panel')).toBeVisible()
  await expect(content.getByLabel('Current Password', { exact: true })).toBeHidden()
  await page.getByRole('tab', { name: 'Preview', exact: true }).click()
  await expect(content.getByLabel('Current Password', { exact: true })).toBeVisible()
  await expect(content.getByLabel('Current Password', { exact: true })).toHaveValue('temporary-example')
  await content.getByRole('button', { name: 'Account', exact: true }).click()
  await expect(content.getByLabel('Name', { exact: true })).toHaveValue('Gallery visitor')
  await expect(content.getByLabel('Username', { exact: true })).toHaveValue('@visitor')
  await content.getByRole('button', { name: 'Password', exact: true }).click()
  await page.getByRole('button', { name: 'Reset example', exact: true }).click()
  await expect(content.getByLabel('Name', { exact: true })).toBeVisible()
  await expect(content.getByLabel('Name', { exact: true })).toHaveValue('Adam Wathan')
  await expect(content.getByLabel('Username', { exact: true })).toHaveValue('@adamwathan')
  await content.getByRole('button', { name: 'Password', exact: true }).click()
  await expect(content.getByLabel('Current Password', { exact: true })).toHaveValue('')
})

test('view tabs support keyboard navigation and selection', async ({ page }) => {
  await page.goto('/?element=tabs')
  const preview = page.getByRole('tab', { name: 'Preview', exact: true })
  const source = page.getByRole('tab', { name: 'HTML', exact: true })
  await expect(preview).toHaveAttribute('aria-selected', 'true')
  await expect(source).toHaveAttribute('tabindex', '-1')
  await preview.focus()
  for (const [key, selected, other, panel] of [
    ['ArrowRight', source, preview, '#source-panel'],
    ['ArrowRight', preview, source, '#preview-panel'],
    ['End', source, preview, '#source-panel'],
    ['Home', preview, source, '#preview-panel'],
    ['ArrowLeft', source, preview, '#source-panel']
  ]) {
    await page.keyboard.press(key)
    await expect(selected).toBeFocused()
    await expect(selected).toHaveAttribute('aria-selected', 'true')
    await expect(selected).toHaveAttribute('tabindex', '0')
    await expect(other).toHaveAttribute('aria-selected', 'false')
    await expect(other).toHaveAttribute('tabindex', '-1')
    await expect(page.locator(panel)).toBeVisible()
  }
})

test('changing views does not execute snippet scripts again', async ({ page }) => {
  await page.route('**/elements/tabs.html', route => route.fulfill({
    status: 200,
    contentType: 'text/html',
    body: `${tabsSource}\n<script>document.title += ' | Script ran';</script>`
  }))
  await page.goto('/?element=tabs')
  await expect(page).toHaveTitle('Tabs | Pines UI | Script ran')
  for (let repeat = 0; repeat < 2; repeat++) {
    await page.getByRole('tab', { name: 'HTML', exact: true }).click()
    await expect(page.locator('#source-panel code')).toContainText("document.title += ' | Script ran'")
    await expect(page).toHaveTitle('Tabs | Pines UI | Script ran')
    await page.getByRole('tab', { name: 'Preview', exact: true }).click()
    await expect(page.locator('#content #name')).toBeVisible()
    await expect(page).toHaveTitle('Tabs | Pines UI | Script ran')
  }
  await page.getByRole('button', { name: 'Reset example', exact: true }).click()
  await expect(page).toHaveTitle('Tabs | Pines UI | Script ran | Script ran')
})

for (const resource of ['data.json', 'elements/tabs.html']) {
  test(`failed ${resource} fetch shows a visible error and a way back`, async ({ page }) => {
    await page.route(`**/${resource}`, route => route.fulfill({ status: 503, body: 'Unavailable' }))
    await page.goto('/?element=tabs')
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('503')
    await expect(page.getByRole('alert')).toContainText(resource)
    await expect(page.getByRole('link', { name: 'Pines home' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to list' })).toBeVisible()
    await expect(page.locator('.gallery-status')).toBeHidden()
    await expect(page.locator('.gallery-detail')).toBeHidden()
  })
}
