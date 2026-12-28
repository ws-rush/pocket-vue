import { test, expect } from 'playwright/test'
import { createServer, build } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

test('development serves the shared stylesheet to copied examples and embedded frames', async ({ page, request }) => {
  const server = await createServer({
    root,
    configFile: join(root, 'vite.config.js'),
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false }
  })
  try {
    await server.listen()
    const base = `http://127.0.0.1:${server.httpServer.address().port}`
    const response = await request.get(`${base}/vanilla-tailwind.css`)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('text/css')
    expect(await response.text()).toContain('.flex')
    expect(await response.text()).not.toContain('.p-button')
    expect(await response.text()).not.toContain('@apply')
    await page.goto(`${base}/?element=code-examples/patterns-code-snippet-is-bordered`)
    await expect(page.locator('#preview-host')).toHaveAttribute('data-component', 'code-examples/patterns-code-snippet-is-bordered')
    const frame = page.frameLocator('iframe')
    const button = frame.getByRole('button', { name: 'Button', exact: true })
    await expect(button).toBeVisible()
    await expect(button).toHaveCSS('font-family', /Ubuntu variable/)
    expect(await frame.locator('body').evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts].some(face => face.family.includes('Ubuntu variable') && face.status === 'loaded')
    })).toBe(true)
  } finally {
    await page.goto('about:blank')
    await server.close()
  }
})

test('a consumer compiles the theme entry with its own grid and button utilities', async ({ page }) => {
  const directory = await mkdtemp(join(tmpdir(), 'vanilla-tailwind-consumer-'))
  try {
    const markup = '<div class="grid grid-cols-12"><div class="col-span-4">One third</div><div class="col-span-8">Two thirds</div></div><button class="p-8 flex">Consumer button</button><section data-is-dark><h1 class="text-title font-strong text-ink">Title</h1><p data-is-paper class="bg-canvas text-ink max-w-prose">Paper</p></section>'
    await writeFile(join(directory, 'index.html'), `<!doctype html><html><meta charset="utf-8"><link rel="stylesheet" href="./style.css"><body>${markup}</body></html>`)
    await writeFile(join(directory, 'style.css'), `@import '${join(root, 'components.css')}';\n@source './index.html';\n`)
    const result = await build({ root: directory, configFile: false, publicDir: false, logLevel: 'error', plugins: [tailwindcss()], build: { write: false } })
    const css = result.output.find(asset => asset.type === 'asset' && asset.fileName.endsWith('.css')).source
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.setContent(`<!doctype html><html><meta charset="utf-8"><body>${markup}</body></html>`)
    await page.addStyleTag({ content: css })
    await expect(page.getByText('One third', { exact: true })).toHaveCSS('grid-column-end', 'span 4')
    await expect(page.getByText('Two thirds', { exact: true })).toHaveCSS('grid-column-end', 'span 8')
    const button = page.getByRole('button', { name: 'Consumer button' })
    await expect(button).toHaveCSS('display', 'flex')
    await expect(button).toHaveCSS('padding-top', '32px')
    const title = page.getByRole('heading')
    await expect(title).toHaveCSS('font-weight', '550')
    await expect(title).toHaveCSS('font-size', '42px')
    await expect(title).toHaveCSS('color', 'rgb(255, 255, 255)')
    const paper = page.getByText('Paper', { exact: true })
    await expect(paper).toHaveCSS('color', 'rgb(0, 0, 0)')
    await expect(paper).toHaveCSS('background-color', 'rgb(243, 243, 243)')
    await expect(paper).toHaveCSS('max-width', '640px')
    await page.setViewportSize({ width: 620, height: 844 })
    await expect(title).toHaveCSS('font-size', '32px')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
