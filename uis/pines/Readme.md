# Pines UI for Pocket Vue

<img src="public/pines-components-gallery.png" alt="Pines components powered by Pocket Vue" />

This directory adapts [DevDojo Pines](https://github.com/thedevdojo/pines) to [Pocket Vue](../../packages/pocket-vue).

## Run Storybook

Run these commands from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm pocket-vue build
pnpm pines dev
```

Pines imports the workspace library's built distribution. Rebuild `pocket-vue` after changing its source.

## Build and preview Storybook

```bash
pnpm pines build
pnpm pines preview
```

Storybook writes the static site to `uis/pines/dist/`. It imports each HTML example, runs the inline scripts, and mounts the example with `createApp()`.

Tailwind CSS 4 compiles the styles. Native browser APIs provide some overlay behavior. A popover is not a modal focus trap.

## Use icons in copied examples

Install the Tailwind 4 plugin and icon sets in your project:

```sh
pnpm add -D @iconify/tailwind4 @iconify-json/lucide @iconify-json/heroicons @iconify-json/ph
```

Copy `icons.json` to the directory where you run the build. Copy the `@plugin '@iconify/tailwind4'` block from `src/input.css` into your Tailwind entry. Make sure Tailwind scans your copied HTML, including any inline scripts that set icon classes. Iconify embeds the images in the compiled CSS.

## Browse and copy examples

Open [Tabs in Storybook](http://localhost:6007/?path=/story/tabs--default). Expand **Elements** to find components and their numbered examples. **Getting started** contains the three guides.

Use **Copy** in the **Code** panel to copy the original HTML. Opening the panel preserves your edits. **Reload story** resets the example. The theme menu switches the Storybook interface between light and dark. The URL stores your choice. Previews keep their original light colors.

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

The suite checks components and Storybook in desktop and mobile Chromium. It covers keyboard interaction, navigation, themes, copying HTML, and resetting examples.

## Record API opportunities

Use existing Pocket Vue scopes, directives, and lifecycle hooks before adding component helpers. Declare resource handles per instance and dispose them at unmount. Report library defects and suggest API improvements in [GitHub Discussions](https://github.com/ws-rush/pocket-vue/discussions), with affected components, evidence, and the required contract.

## License

Pines is available under the [MIT license](LICENSE.md). DevDojo created the original Alpine library.
