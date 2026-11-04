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
| `x-ref="myRef"` | `ref="myRef"` | Registers element reference in `$refs`. |
| `x-effect="track()"` | `v-effect="track()"` | Runs reactive side effects. |
| `x-init="setup()"` | `@vue:mounted="setup()"` | Executes code when element mounts to the DOM. |

---

## Globals and magic properties

Pocket Vue provides standard Vue properties that replace Alpine.js magic variables.

| Alpine.js | Pocket Vue | Behavior |
|---|---|---|
| `$el` | `$el` | Returns the current root DOM element. |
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

Modern browsers handle these tasks natively. You do not need plugins or complex transitions when you migrate to Pocket Vue.

### Replace overlays and focus traps with Popover API

Use the HTML Popover API instead of `x-teleport` and `x-trap`.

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

The browser handles three behaviors automatically:
1. Promotes the popover element to the top layer above all parent stacking contexts.
2. Closes the popover on clicks outside or Escape key presses.
3. Restores keyboard focus to the trigger button when closed.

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

The browser compositor executes the animation on the GPU without JavaScript runtime overhead.

---

## Migration gotchas and differences

Pay attention to the following behavioral differences during migration.

### 1. Boolean attribute bindings

In Alpine.js, binding `:data-open="false"` removes the attribute. In Pocket Vue, passing boolean `false` sets `data-open="false"`.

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

Pocket Vue's template evaluator may resolve the window global DOM element instead of the ref identifier. Use distinct values for `id` and `ref` attributes.

### 3. Keydown event handlers

Pocket Vue does not bundle key alias modifiers such as `@keydown.escape` or `@keydown.down`.

Inspect `$event.key` directly inside methods or inline handlers:

```html
<input @keydown="if ($event.key === 'Escape') close()">
```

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

The migrated component deletes the teleport template, the focus-trap plugin, and manual escape listeners. The browser handles stacking and focus natively.
