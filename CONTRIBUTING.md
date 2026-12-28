# Contributing to pocket-vue

## Set up development

Use Node.js 22 and pnpm 10.10.0. Run these commands from the repository root.

```bash
pnpm install --frozen-lockfile
pnpm pocket-vue exec playwright install chromium
```

On Linux, use `pnpm pocket-vue exec playwright install --with-deps chromium` if browser system dependencies are missing.

Use Playwright's managed Chromium by default. To use an installed browser instead, set its executable path for the test command.

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium pnpm pocket-vue test:once
```

Start the development server for the package you are changing.

```bash
pnpm pocket-vue dev
pnpm docs:dev
pnpm basecoat dev
pnpm pines dev
pnpm vanilla dev
```

## Verify changes

Run the core checks before opening a pull request.

```bash
pnpm pocket-vue typecheck
pnpm pocket-vue test:once
pnpm pocket-vue test:release
pnpm pocket-vue build
```

Use `pnpm pocket-vue test` for watch mode. The release-tooling tests use Node.js, temporary directories, and command shims. They do not publish or use network credentials.

Run `pnpm pocket-vue build` before starting a Storybook. The three UI projects use separate ports. Basecoat uses 6006, Pines uses 6007, and Vanilla uses 6008.

Edit the examples in `uis/<project>/elements/`. Each project runs its own Storybook 11. Its `.storybook/main.js` generates stories from its local `data.json` at startup. Restart Storybook after changing the catalog. Don't edit `.storybook/generated/` directly.

Run the checks for the project you changed. `pnpm build` builds the library, docs, and all three Storybooks. Each UI build checks the story index against the HTML files.

```bash
pnpm basecoat check && pnpm basecoat build && pnpm basecoat test
pnpm pines build && pnpm pines test
pnpm vanilla build && pnpm vanilla test
```

Commit focused changes with [conventional commits](https://www.conventionalcommits.org/), such as `feat:`, `fix:`, `docs:`, or `chore:`. Open a pull request with a description of the change and the checks you ran.

## Prepare a release

Only the tag-triggered `.github/workflows/npm-publish.yml` workflow publishes to npm. Do not run `npm publish` or `pnpm publish` locally.

Preview a release without writes or subprocesses. Replace the example with a version newer than `packages/pocket-vue/package.json`.

```bash
pnpm pocket-vue release --version 1.2.2 --dry-run
```

The preview lists the same steps that execution uses. It does not build, generate a changelog, commit, tag, push, or publish.

Start the interactive release from a clean working tree, including staged and untracked files.

```bash
pnpm pocket-vue release
```

1. Select a patch, minor, major, or custom version, and confirm the release.
2. The script updates `packages/pocket-vue/package.json`, builds the package, and generates the root `CHANGELOG.md`.
3. Review the changelog and confirm the second prompt.
4. The script commits the version and changelog, creates `v<version>`, pushes the branch, and pushes the tag.

To execute without prompts, pass `--version <new-semver>` without `--dry-run`. This command writes files, commits, tags, and pushes. It never publishes locally.

A failed command stops the release and returns a nonzero exit code. Earlier file updates remain for inspection. Inspect and resolve those changes before retrying. If you decline the changelog prompt, the generated files also remain uncommitted.

The tag workflow checks that the tag matches the package version. It installs dependencies with pnpm 10.10.0 on Node.js 22, runs release-tooling tests, type checks, browser tests, and a build before publishing with the `NPM_TOKEN` repository secret. The package's `prepack` script copies the root changelog into the package so that npm includes the release notes with `README.md`, `LICENSE`, and `dist`.

## Report issues

Use [GitHub Discussions](https://github.com/ws-rush/pocket-vue/discussions) for questions and bug reports. Include a minimal reproduction for bugs.

## Code style

Use TypeScript for library code and follow the existing style. Keep changes focused on the problem you are solving.
