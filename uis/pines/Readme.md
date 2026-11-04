# Pines UI Library for Pocket Vue

<img src="cover.jpg" alt="Pines UI Cover" />

Pines UI is an open-source component library adapted for Pocket Vue.

Originally built by <a href="https://devdojo.com/pines" target="_blank">DevDojo</a> for Alpine.js, this fork modernizes the components for Pocket Vue and modern HTML and CSS standards.

## Development in the monorepo

To start the development server from the repository root:

```bash
pnpm pines dev
```

To build the static site:

```bash
pnpm pines build
```

The build output is saved to `dist/`.

## Architecture

* **Reactivity**: [pocket-vue](file:///home/rush/Projects/pocket-vue/packages/pocket-vue) manages dynamic client state.
* **Styling**: Tailwind CSS v4 provides utility classes.
* **Modern standards**: Overlays use the HTML Popover API, and animations use discrete CSS transitions and keyframes.
* **Editor**: Monaco Editor provides interactive code previews on the reference site.

## License

Pines UI Library is open-source software licensed under the [MIT license](https://opensource.org/licenses/MIT).
