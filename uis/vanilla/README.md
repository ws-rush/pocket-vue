# Vanilla Framework with pocket-vue

519 copyable examples based on Canonical’s Vanilla Framework 4.61.0. The gallery uses pocket-vue for behavior and Tailwind CSS v4 for styling.

## Run

From the repository root:

```sh
pnpm install
pnpm pocket-vue build
pnpm vanilla dev
```

Run `pnpm vanilla build` for production. Run `pnpm vanilla test` after building to check the gallery, copied controls and Tailwind integration in desktop and mobile Chromium. The tests start their own preview on port 4182. They use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, `/usr/bin/chromium`, or Playwright’s installed Chromium.

## Preview and copy

Choose **Light**, **Dark** or **Paper**. The default preview fits the gallery. Desktop (1440px), tablet (768px) and mobile (390px) use a separate viewport so breakpoints and scripts respond to its width. Switching between Fit and a fixed viewport starts a fresh example.

**HTML** highlights the source without changing what **Copy HTML** copies. **Setup** provides the build commands and a complete HTML page using the selected theme. Save it as `uis/vanilla/dist/example.html` after building, run `pnpm vanilla preview` and visit `/example.html`. Copy the page elsewhere before rebuilding, as Vite clears `dist/`.

## Embed a snippet

Load `dist/vanilla-tailwind.css`, paste the complete HTML from `elements/` (including its inline script, if present), then mount pocket-vue:

```html
<link rel="stylesheet" href="./vanilla-tailwind.css">
<div id="example">
  <!-- Paste the example here. -->
</div>
<script src="./pocket-vue.iife.js"></script>
<script>PocketVue.createApp().mount('#example')</script>
```

The production build includes `dist/pocket-vue.iife.js` and its MIT license. Keep `dist/fonts/` and `dist/images/` beside the stylesheet and HTML. The gallery is not required. When repeating an example, give its IDs and references unique names.

## Maintain the gallery

- Edit the HTML in `elements/` directly. Each example owns its markup, classes and behavior. `data.json` lists routes, sources and limitations. No generation step is required.
- `components.css` imports `tailwind.css` and `styles/icons.css`. To compile the examples in another Tailwind 4 project, install `@iconify/tailwind4`, copy `icons.json` to the build working directory, import `components.css`, and add `@source` for your HTML. The prebuilt stylesheet needs no plugin at runtime.
- `icons.json` contains the Vanilla Framework icon set. Use `iconify vanilla--plus size-icon` for a mask that follows the text color. Use `iconify-color` for multicolor icons. The image utilities in `styles/icons.css` preserve native control layout and nested themes.
- Use `data-is-light`, `data-is-dark` or `data-is-paper` on the body or a nested region. Use semantic colors such as `bg-canvas`, `text-ink`, `text-muted`, `border-edge` and `bg-field`.
- Use `text-title font-strong` or `text-title font-fine` for large headings, `text-heading` for smaller headings, and `max-w-prose` for readable copy.
- `grid grid-cols-page gap-x-gutter` gives 4/4/8 columns. `grid-cols-row` gives 4/6/12. The main breakpoints are `sm:` (620px) and `lg:` (1036px).
- Use `border-action py-control`, `py-control-dense` or `py-control-sm` for control sizes. Prefer named theme values over repeated arbitrary CSS.

## Attribution

The examples and styles adapt [Vanilla Framework 4.61.0](https://github.com/canonical/vanilla-framework/tree/0afdee45c2e14373e9c0df9c3f846148f08f84c9) by Canonical Ltd. Retain the attribution in each example, `LICENSE.vanilla` and `LICENSE.GPL-3.0`. pocket-vue is MIT licensed.

Ubuntu fonts retain their licence and notices under `public/fonts/ubuntu/`. Keep `public/images/vanilla/` intact, including `SOURCES.json`, `NOTICE.txt`, the CC BY-SA 4.0 text and asset-specific notices. Third-party marks remain subject to their owners’ rights. Code examples were highlighted with PrismJS (`LICENSE.prism`); no Prism runtime is required. The gallery loads highlight.js (`dist/LICENSE.highlight.js`) on demand for the HTML view. Copied examples do not depend on it.
