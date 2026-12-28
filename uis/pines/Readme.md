# Pines UI for Pocket Vue

<img src="cover.jpg" alt="Pines UI cover" />

This directory adapts [DevDojo Pines](https://github.com/thedevdojo/pines) to [Pocket Vue](../../packages/pocket-vue).

## Run the site

Run these commands from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm pocket-vue build
pnpm pines dev
```

Pines imports the workspace library's built distribution. Rebuild `pocket-vue` after changing its source.

## Build the deployed site

```bash
pnpm pines build
pnpm pines preview
```

The output in `uis/pines/dist/` includes the compiled assets, catalog, and unchanged component and onboarding fragments. The existing loader fetches those fragments, executes their scripts, and mounts them with `createApp()`.

Tailwind CSS 4 compiles the styles. Native browser APIs provide some overlay behavior. A popover is not a modal focus trap.

## Use icons in copied examples

Install the Tailwind 4 plugin and icon sets in your project:

```sh
pnpm add -D @iconify/tailwind4 @iconify-json/lucide @iconify-json/heroicons @iconify-json/ph
```

Copy `icons.json` to the directory where you run the build. Copy the `@plugin '@iconify/tailwind4'` block from `src/input.css` into your Tailwind entry. Make sure Tailwind scans your copied HTML, including any inline scripts that set icon classes. Iconify embeds the images in the compiled CSS.

## Use the gallery

The home page lists guides, elements, and nested examples. Links use `?start=introduction`, `?element=tabs`, or `?element=tabs-examples/example-01`. Detail pages keep the Pines logo and Back to list link.

Component pages offer Preview and HTML tabs. Switching views preserves the running example. Reset remounts the original example, while Copy HTML copies the exact fetched fragment, not the rendered DOM. Arrow keys, Home, and End navigate the view tabs. The development server serves fragments unchanged so copied HTML does not include Vite's development script.

The theme button changes gallery chrome and the HTML panel. It remembers your choice in `pines-theme` local storage when available. Unchanged snippets keep their authored colors on a light preview panel. Failed catalog or fragment requests show an error instead of an empty preview.

## Run browser checks

Install Playwright's managed Chromium once:

```bash
pnpm pocket-vue exec playwright install chromium
pnpm pines build
pnpm pines test
```

To use system Chromium instead:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium pnpm pines test
```

Run the development-source check and the gallery checks after building:

```bash
pnpm pines test:dev
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium pnpm pines test tests/gallery.spec.mjs
```

The suite opens the production build at desktop and mobile widths. Gallery checks cover navigation, themes, exact source and clipboard contents, state preservation, reset, keyboard tabs, and fetch errors. PR CI also runs interaction and visibility tests. Separate verifier tests reject hidden, transparent, and offscreen components, even when site chrome remains visible.

Reports and browser diagnostics go to `uis/pines/test-results/`. Missing images and failed browser operations remain failures.

## Record API opportunities

Use existing Pocket Vue scopes, directives, and lifecycle hooks before adding component helpers. Declare resource handles per instance and dispose them at unmount. Report library defects and suggest API improvements in [GitHub Discussions](https://github.com/ws-rush/pocket-vue/discussions), with affected components, evidence, and the required contract.

## License

Pines is available under the [MIT license](LICENSE.md). DevDojo created the original Alpine library.
