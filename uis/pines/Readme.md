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

The suite opens the production build at desktop and mobile widths. It checks named interaction cases and visibility guards. PR CI runs the interaction and visibility tests after the builds. Separate verifier tests reject hidden, transparent, and offscreen components, even when site chrome remains visible.

Reports and browser diagnostics go to `uis/pines/test-results/`. Missing images and failed browser operations remain failures.

## Record API opportunities

Use existing Pocket Vue scopes, directives, and lifecycle hooks before adding component helpers. Declare resource handles per instance and dispose them at unmount. Record library defects and optional API improvements in [POCKET_VUE_ISSUES.md](POCKET_VUE_ISSUES.md), with affected components, evidence, and the required contract.

## License

Pines is available under the [MIT license](LICENSE.md). DevDojo created the original Alpine library.
