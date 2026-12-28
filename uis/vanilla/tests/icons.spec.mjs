import { test, expect } from 'playwright/test'
import { mountCopy, sourceOf } from './helpers.mjs'

for (const slug of ['icons', 'icons-examples/patterns-icons-icons-additional', 'icons-examples/patterns-icons-icons-social']) {
  test(`copied ${slug} renders every labelled icon`, async ({ page }) => {
    const copy = await mountCopy(page, sourceOf(slug))
    const icons = copy.getByRole('img')
    await expect(icons.first()).toBeVisible()
    await icons.evaluateAll(elements => Promise.all(elements.map(async element => {
      const { maskImage, backgroundImage } = getComputedStyle(element)
      const url = maskImage === 'none' ? backgroundImage : maskImage
      const label = element.getAttribute('aria-label')
      if (!element.offsetWidth || !element.offsetHeight) throw new Error(`Empty icon: ${label}`)
      const image = new Image()
      image.src = url.match(/^url\("(.+)"\)$/)?.[1] ?? ''
      await image.decode().catch(() => { throw new Error(`Invalid image: ${label}`) })
    })))
  })
}

test('control and pseudo-element icons follow the nearest theme', async ({ page }) => {
  const controls = '<select class="bg-select-chevron"></select><div class="before:bg-icon-tick"></div>'
  const copy = await mountCopy(page, `${controls}<section data-is-dark>${controls}<section data-is-paper>${controls}</section></section>`)
  for (const selector of ['select', 'div']) {
    const [light, dark, paper] = await copy.locator(selector).evaluateAll(elements => elements.map(element =>
      getComputedStyle(element, element.matches('div') ? '::before' : null).backgroundImage
    ))
    expect(light).toContain('data:image/svg+xml')
    expect(dark).toContain('data:image/svg+xml')
    expect(dark).not.toBe(light)
    expect(paper).toBe(light)
  }
})
