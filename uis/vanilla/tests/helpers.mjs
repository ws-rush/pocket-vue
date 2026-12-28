import { expect } from 'playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const sourceOf = slug => readFileSync(new URL(`../elements/${slug}.html`, import.meta.url), 'utf8')

export async function openExample(page, slug) {
  await page.goto(`/?element=${slug}`)
  await expect(page.locator('#preview-host')).toHaveAttribute('data-component', slug)
  return page.locator(`[data-vanilla-example="${slug}"]`)
}

export async function mountCopy(page, source, url = 'about:blank') {
  if (url === 'about:blank') {
    url = 'http://127.0.0.1:4182/standalone-copy'
    await page.route('**/standalone-copy', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><meta charset="utf-8"><title>Copied example</title></html>' }))
  }
  await page.goto(url)
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Copied example</title></head><body><main id="copied">${source}</main></body></html>`)
  await page.addStyleTag({ url: new URL('/vanilla-tailwind.css', url).href })
  await page.addScriptTag({ path: fileURLToPath(new URL('../../../packages/pocket-vue/dist/pocket-vue.iife.js', import.meta.url)) })
  await page.evaluate(() => window.PocketVue.createApp().mount('#copied'))
  return page.locator('#copied')
}

export function captureErrors(page) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text())
  })
  return errors
}
