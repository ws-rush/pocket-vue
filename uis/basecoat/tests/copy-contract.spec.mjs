import { test, expect } from 'playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const pocketVue = fileURLToPath(new URL('../../../packages/pocket-vue/dist/pocket-vue.iife.js', import.meta.url))
const assets = new URL('../dist/assets/', import.meta.url)
const css = readdirSync(assets).find(file => /^sandbox-.*\.css$/.test(file))

test('the standalone stylesheet covers every example’s utility classes', async ({ page }) => {
  const elements = new URL('../elements/', import.meta.url)
  const sources = readdirSync(elements)
    .filter(file => file.endsWith('.html'))
    .map(file => readFileSync(new URL(file, elements), 'utf8'))
  const missing = await page.evaluate(({ sources, stylesheet }) => {
    const template = document.createElement('template')
    const classes = new Set()
    for (const source of sources) {
      template.innerHTML = source
      for (const element of template.content.querySelectorAll('[class]')) {
        for (const token of element.classList) classes.add(token)
      }
    }
    return [...classes].filter(token => !stylesheet.includes('.' + CSS.escape(token)))
  }, { sources, stylesheet: readFileSync(new URL(css, assets), 'utf8') })
  expect(missing).toEqual([])
})

async function mountCopied(page, slug) {
  const source = readFileSync(new URL(`../elements/${slug}.html`, import.meta.url), 'utf8')
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('about:blank')
  await page.setContent(`<main id="copied">${source}</main>`)
  await page.addStyleTag({ path: fileURLToPath(new URL(css, assets)) })
  await page.addScriptTag({ path: pocketVue })
  await page.evaluate(() => { window.PocketVue.createApp().mount('#copied') })
  return errors
}

test('copied command options and native controls render their icons', async ({ page }) => {
  await mountCopied(page, 'command')
  const options = page.getByRole('option')
  await expect(options).toHaveCount(6)
  const masks = await options.evaluateAll(rows => rows.map(row => getComputedStyle(row.firstElementChild).maskImage))
  expect(new Set(masks).size).toBe(6)
  for (const mask of masks) expect(mask).toContain('data:image/svg+xml')

  await mountCopied(page, 'checkbox')
  const checkbox = page.locator('#terms-checkbox')
  await checkbox.check()
  expect(await checkbox.evaluate(input => getComputedStyle(input, '::after').maskImage)).toContain('data:image/svg+xml')

  await mountCopied(page, 'toggle')
  const bookmark = page.getByText('Bookmark', { exact: true })
  const icon = bookmark.locator('[aria-hidden="true"]')
  const outline = await icon.evaluate(element => getComputedStyle(element).maskImage)
  expect(outline).toContain('data:image/svg+xml')
  await bookmark.click()
  await expect(icon).not.toHaveCSS('mask-image', outline)
  await expect(icon).toHaveCSS('mask-image', /data:image\/svg\+xml/)

  await mountCopied(page, 'native-select')
  await expect(page.locator('select').first()).toHaveCSS('background-image', /data:image\/svg\+xml/)
})

test('literal copied tabs need only pocket-vue and CSS, not gallery JavaScript', async ({ page }) => {
  const errors = await mountCopied(page, 'tabs')
  await page.getByRole('tab', { name: 'Password' }).click()
  await expect(page.getByLabel('Current password')).toBeVisible()
  await page.getByRole('tab', { name: 'Password' }).press('Home')
  await expect(page.getByRole('tab', { name: 'Account' })).toHaveAttribute('aria-selected', 'true')
  expect(errors).toEqual([])
})

test('literal copied select submits its value without component registration', async ({ page }) => {
  const errors = await mountCopied(page, 'select')
  await page.getByRole('combobox', { name: 'Fruit' }).click()
  await page.getByRole('option', { name: 'Banana', exact: true }).click()
  await expect(page.locator('input[type="hidden"]')).toHaveValue('banana')
  expect(errors).toEqual([])
})

test('literal copied dropdown supports keyboard dismissal without gallery listeners', async ({ page }) => {
  const errors = await mountCopied(page, 'dropdown-menu')
  const trigger = page.locator('[aria-haspopup="menu"]')
  await trigger.press('ArrowDown')
  await expect(page.getByRole('menuitem').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(errors).toEqual([])
})

test('literal copied calendar submits a date without a shared runtime', async ({ page }) => {
  const errors = await mountCopied(page, 'calendar')
  const day = page.locator('button[data-date]').nth(15)
  const value = await day.getAttribute('data-date')
  await day.click()
  await expect(page.locator('input[name="calendar-demo-value"]')).toHaveValue(value)
  expect(errors).toEqual([])
})
