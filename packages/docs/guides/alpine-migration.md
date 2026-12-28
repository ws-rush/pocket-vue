# Migrating from Alpine.js

This guide explains how to migrate existing Alpine.js components to Pocket Vue.

Both libraries share a progressive enhancement model: they attach reactive state directly to server-rendered HTML. Pocket Vue uses standard Vue template syntax and Vue 3 reactivity.

---

## Core syntax mapping

Most Alpine.js directives map directly to Vue directives.

| Alpine.js | Pocket Vue | Notes |
|---|---|---|
| `x-data="{ count: 0 }"` | `v-scope="{ count: 0 }"` | Initializes reactive scope on an element. |
| `x-text="msg"` | `v-text="msg"` or `{{ msg }}` | Sets element text content. |
| `x-html="rawHtml"` | `v-html="rawHtml"` | Sets element HTML content. |
| `x-show="isOpen"` | `v-show="isOpen"` | Toggles CSS `display` property. |
| `x-if="condition"` | `v-if="condition"` | Works on any element in Pocket Vue, not only `<template>`. |
| `x-for="item in items"` | `v-for="item in items"` | Works on any element in Pocket Vue, not only `<template>`. |
| `x-on:click="doSomething"` | `v-on:click="doSomething"` or `@click="doSomething"` | Attaches DOM event listeners. |
| `x-bind:class="obj"` | `v-bind:class="obj"` or `:class="obj"` | Binds dynamic attributes. |
| `x-model="value"` | `v-model="value"` | Provides two-way input binding. |
| `x-cloak` | `v-cloak` | Hides uncompiled templates before script execution. |
| `x-ref="myRef"` | `ref="'myRef'"` | An explicit string avoids collisions with browser globals. Use `:ref="name"` for a dynamic name. |
| `x-effect="track()"` | `v-effect="track()"` | Runs reactive side effects. |
| `x-init="setup()"` | `@vue:mounted="setup()"` | Executes code when element mounts to the DOM. |

---

## Globals and magic properties

Pocket Vue exposes the following helpers. They do not provide every Alpine magic property.

| Alpine.js | Pocket Vue | Behavior |
|---|---|---|
| `$el` | `$el` | The element whose directive expression is being evaluated. Pass it to a method with `init($el)`. |
| `$refs` | `$refs` | Accesses elements marked with `ref`. |
| `$nextTick(cb)` | `$nextTick(cb)` | Defers callback execution until after DOM updates. |
| `$root` | `$root` | References the root element of the current scope. |
| `$dispatch('event', detail)` | `$el.dispatchEvent(new CustomEvent('event', { detail, bubbles: true }))` | Dispatches custom DOM events. |

---

## Replacing Alpine plugins with modern web standards

Alpine.js applications often rely on plugins to handle browser layout limitations:
* `@alpinejs/focus` and `x-trap` to lock keyboard focus inside dialogs.
* `x-teleport="body"` to move menus out of clipped parent containers.
* Six-line `x-transition` attributes to animate elements leaving `display: none`.
* `@click.away` and `@keydown.escape.window` listeners to close popups.

Choose browser APIs by behavior, not by appearance. Pocket Vue does not implement `x-teleport`, `x-trap`, `x-collapse`, or Alpine's transition directives.

### Use popovers for nonmodal overlays

The HTML Popover API puts a menu in the top layer and provides light dismissal. It does not trap focus, make the rest of the page inert, or lock page scrolling. Do not replace a modal focus trap with a popover.

For a modal, use a native `<dialog>` opened with `showModal()`. Check focus movement, Escape, focus return, and background scrolling against the original component. Add scroll locking explicitly if the original requires it.

```html
<div v-scope="{ activeTab: 'account' }">
	<!-- Native trigger -->
	<button popovertarget="user-menu">Account</button>

	<!-- Native top-layer popover -->
	<div id="user-menu" popover="auto" class="fixed inset-auto m-0 p-2 bg-white rounded shadow-md border border-neutral-200">
		<button @click="activeTab = 'profile'">Profile</button>
		<button @click="activeTab = 'settings'">Settings</button>
	</div>
</div>
```

An automatic popover enters the top layer and closes on outside clicks or Escape. Focus return depends on how it was opened and where focus moved. Test the component's keyboard behavior rather than assuming modal semantics.

### Replace `x-transition` with discrete CSS transitions

Replace JavaScript-managed transitions with `@starting-style` and `transition-behavior: allow-discrete`.

```html
<div id="user-menu"
	popover="auto"
	class="transition-[transform,opacity,display,overlay] [transition-behavior:allow-discrete] duration-200 ease-out
		opacity-0 -translate-y-2
		[&:popover-open]:opacity-100 [&:popover-open]:translate-y-0
		starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:-translate-y-2">
	<!-- Menu content -->
</div>
```

Verify entry, exit, rapid toggles, and reduced-motion behavior in the browsers you support. A CSS transition does not automatically reproduce an Alpine transition or collapse animation.

---

## Migration gotchas and differences

Pay attention to the following behavioral differences during migration.

### 1. Boolean attribute bindings

For a `data-*` attribute, Pocket Vue stringifies a non-null value, so `false` produces `data-open="false"`. Native Boolean properties such as `disabled` have different semantics. Preserve valid ARIA values such as `aria-expanded="false"`.

CSS presence selectors such as `data-[open]:opacity-100` match any element with the attribute, even when its value is `"false"`.

To remove the attribute when false, pass `null`:

```html
<!-- Recommended Pocket Vue binding -->
<div :data-open="isOpen || null"></div>
```

### 2. Ref naming and element IDs

Browsers create global window variables for elements with an `id`. If an element shares the same name for `id` and `ref`:

```html
<!-- Avoid matching id and ref -->
<div id="dropdown" ref="dropdown"></div>
```

Pocket Vue's template evaluator may resolve the window global DOM element instead of the ref identifier. Use an explicit literal such as `ref="'dropdown'"` for a fixed name. Use `:ref="refName"` with a declared string field for a dynamic name.

### 3. Keydown event handlers

Literal key modifiers already work, including `.enter`, `.escape`, and `.arrow-down`. Alpine aliases such as `.esc`, `.down`, and `.space` are not mapped. `.window`, `.document`, `.outside`, and `.away` do not implement Alpine's listener targeting.

Use a literal key modifier for a single local action:

```html
<input @keydown.escape="close">
```

Use a component method for typeahead or conditional keyboard handling. Currently, `.prevent` on a keyboard listener without a key modifier also filters out ordinary keys. Call `event.preventDefault()` inside the method when needed.

### 4. Own browser resources per instance

Declare listener and timer handles in the object returned by each scope factory. Assignments to undeclared fields can reach a parent scope. Acquire resources in `@vue:mounted="init($el)"` and release them in `@vue:unmounted="destroy"`. A custom directive can return a cleanup function instead.

Keep DOM access and other browser operations in trusted component methods. Expression validation is not a security sandbox, and templates must not contain untrusted code.

---

## Component refactoring example

Here is a dropdown component before and after migration.

### Before: Alpine.js dropdown

```html
<div x-data="{ open: false }" @keydown.escape.window="open = false" class="relative">
	<button @click="open = true">Open dropdown</button>

	<template x-teleport="body">
		<div x-show="open"
			x-cloak
			@click.away="open = false"
			x-trap.inert.noscroll="open"
			x-transition:enter="transition ease-out duration-200"
			x-transition:enter-start="opacity-0 translate-y-2"
			x-transition:enter-end="opacity-100 translate-y-0"
			x-transition:leave="transition ease-in duration-150"
			x-transition:leave-start="opacity-100 translate-y-0"
			x-transition:leave-end="opacity-0 translate-y-2"
			class="fixed z-50 p-2 bg-white rounded shadow-md">
			<a href="/profile">Profile</a>
		</div>
	</template>
</div>
```

### After: Pocket Vue dropdown

```html
<div v-scope="{ activeItem: 'profile' }" class="relative">
	<button popovertarget="dropdown-menu">Open dropdown</button>

	<div id="dropdown-menu"
		popover="auto"
		class="fixed inset-auto m-0 p-2 bg-white rounded shadow-md border border-neutral-200
			transition-[transform,opacity,display,overlay] [transition-behavior:allow-discrete] duration-200 ease-out
			opacity-0 -translate-y-2
			[&:popover-open]:opacity-100 [&:popover-open]:translate-y-0
			starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:-translate-y-2">
		<a href="/profile" @click="activeItem = 'profile'">Profile</a>
	</div>
</div>
```

This version is a nonmodal dropdown. It uses the browser's top layer and light dismissal. It intentionally does not retain the original `x-trap.inert.noscroll` contract. If that contract is required, use a modal dialog and verify focus and scrolling instead.

Report gaps in the pocket-vue API in [GitHub Discussions](https://github.com/ws-rush/pocket-vue/discussions), with a minimal example that demonstrates the missing behavior.
