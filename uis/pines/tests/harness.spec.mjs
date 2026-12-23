import { test, expect, openComponent, expectVisibleContent } from './browser.mjs'

const markup = (style) => `<header>Visible site heading</header><main id="content" style="${style}"><button>Component action</button></main>`

test('initial-render checks reject hidden content even with visible site chrome', async ({ page }) => {
  await page.route('**/?element=fixture', (route) => route.fulfill({ contentType: 'text/html', body: markup('display:none') }))
  await expect(openComponent(page, 'fixture')).rejects.toThrow(/Component must contain visible content/)
})

for (const [name, style] of [
  ['transparent', 'opacity:0'],
  ['outside the viewport', 'position:absolute;left:200vw']
]) {
  test(`visibility checks reject ${name} content`, async ({ page }) => {
    await page.setContent(markup(style))
    await expect(expectVisibleContent(page)).rejects.toThrow(/Component must contain visible content/)
  })
}

test('fixed visible content passes when its parent has zero height', async ({ page }) => {
  await page.setContent('<main id="content"><button style="position:fixed;top:20px;left:20px">Component action</button></main>')
  await expect(page.locator('#content')).toHaveCSS('height', '0px')
  await expect(page.getByRole('button', { name: 'Component action' })).toBeVisible()
  await expectVisibleContent(page)
})
