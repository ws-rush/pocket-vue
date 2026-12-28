# Basecoat for pocket-vue

<img src="public/basecoat-components-gallery.png" alt="Basecoat component gallery" />

Browse 66 representative [Basecoat](https://basecoatui.com) components. Each example is self-contained HTML, like the examples in `uis/pines/`.

Small interactions use `v-scope`, event bindings, and reactive attributes directly in the markup. Complex examples include their factory in a plain `<script>` within the same file. There is no component runtime to import or custom directive to register.

## Run Storybook

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm pocket-vue build
pnpm basecoat dev
```

Open [Tabs in Storybook](http://localhost:6006/?path=/story/tabs--default). Search the sidebar for other examples. Use the toolbar to switch between light and dark themes.

## Copy a component into your project

1. Install the icon dependencies with `pnpm add -D @iconify/tailwind4 @iconify-json/lucide`. Copy `theme.css`, `icons.json`, and `LICENSE.basecoat.md` into your Tailwind CSS v4 project. Keep `icons.json` in the directory where you run the build. Import the theme once and point `@source` at your templates.

```css
@import './theme.css';
@source './templates';
```

2. Copy the example's complete HTML, including its script when present, inside a container with `id="examples"`.
3. Mount the container after the example scripts have executed.

```html
<script type="module">
  import { createApp } from 'pocket-vue'
  createApp().mount('#examples')
</script>
```

The examples use Tailwind utilities directly. No Basecoat package or Storybook files are required. Toggle `dark` on `<html>` for dark mode. Keep element IDs unique when placing multiple instances in one document.

Use **Copy** in the **Code** panel to copy the original HTML rather than the rendered DOM. Factory functions return independent state for each `v-scope` instance. Timers, observers, and manual listeners have component-local cleanup.

When inserting HTML dynamically, browsers do not execute scripts assigned through `innerHTML`. Execute the included scripts before calling `createApp().mount()`, as the Storybook preview does. Unmount the previous app before replacing mounted markup.

## Build and verify

```sh
pnpm basecoat check
pnpm basecoat build
pnpm basecoat exec playwright install chromium
pnpm basecoat test
```

The structure check verifies the complete inventory, inline script syntax, local IDs, and absence of shared component-runtime dependencies. Browser checks run against the production build at desktop and mobile widths. They exercise component behavior, keyboard input, source copying, independent copied instances, and remounting with `createApp()` alone.

Open `sandbox.html?component=tabs&instances=2` after running `pnpm basecoat preview` to inspect independent examples without Storybook. The sandbox loads only pocket-vue, component CSS, and the copied HTML with its inline scripts.

## Port scope

Each component has one representative example. This is not the complete Basecoat documentation site, its variant inventory, or its JavaScript API.

The markup and utility choices follow Basecoat 1.5.2's Nova style. Pocket-vue bindings supply interactive behavior. Native browser controls and CSS interactions remain native when no reactive behavior is needed.

The chart is a static accessible SVG, not Chart.js. The calendar is a pocket-vue single-date grid, not Flatpickr. Date ranges, natural-language date parsing, conditional questionnaire branching, remote table data, and upstream imperative APIs are not implemented. `data.json` lists these limits.

The Storybook preview prevents form submission because it has no backend. Copied HTML uses native form behavior. **Reload story** resets the example. Changing the theme or opening **Code** preserves your edits.

## Refresh upstream metadata and assets

The importer requires an unmodified checkout at revision `dcb9261d0909a5bb11d14caaf19b96c5088db31c`, Basecoat 1.5.2.

```sh
git clone https://github.com/hunvreus/basecoat.git /tmp/basecoat
git -C /tmp/basecoat checkout dcb9261d0909a5bb11d14caaf19b96c5088db31c
pnpm basecoat run import /tmp/basecoat
pnpm basecoat check
```

Edit examples directly in `elements/`. The importer checks for a local example for every upstream component, then refreshes `data.json`, the avatar images, and the license. It never writes HTML.

## Files

- `elements/` contains the canonical preview and copied HTML.
- `data.json` owns component metadata and the upstream revision.
- `.storybook/` configures stories and themes. `src/style.css` styles the preview.
- `theme.css` is the portable Tailwind theme. `components.css` adds source discovery for Storybook and the standalone fixture.
- `sandbox.html` mounts copied snippets using `createApp()` alone.
- `scripts/` contains the reproducible importer and structure check.
- `tests/` checks Storybook previews and standalone components.

## License

Basecoat is copyright Ronan Berder and MIT licensed. Its license is preserved in `LICENSE.basecoat.md`. Pocket-vue's repository license applies to the port code.
