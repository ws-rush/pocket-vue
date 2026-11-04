# Modern Web Standards and Zero-JS Patterns

Pocket Vue is designed for progressive enhancement.

The best JavaScript is often no JavaScript at all. Modern browsers now handle overlays, focus management, smooth accordion expansion, and hover delays natively.

When you pair Pocket Vue with modern web standards, you write less client-side code. Your pages gain faster initial paint, eliminate layout shift, and avoid runtime script dependencies.

---

## When to use pure HTML and CSS

Use this boundary when choosing tools for a component:

| Component pattern | Recommended tool | Reason |
|---|---|---|
| Modals and slide-overs | Pure HTML and CSS | Popover API manages focus, top layer, and dismissal natively. |
| Accordions and FAQs | Pure HTML and CSS | CSS grid row interpolation animates height smoothly. |
| Toggles and switches | Pure HTML and CSS | Native form controls provide accessible state. |
| Tooltips and hover cards | Pure HTML and CSS | CSS transition delays handle hover timing. |
| Search and autocomplete | Pocket Vue | Dynamic array filtering and text parsing require client logic. |
| Form validation and state | Pocket Vue | Two-way input synchronization requires reactive state. |
| Dynamic data lists | Pocket Vue | Adding, removing, and reordering items requires DOM mutation. |

---

## Native modals and slide-overs

The HTML Popover API elevates elements into the browser top layer without JavaScript.

### Modal dialog

Add `popover="auto"` to the dialog container and link it with `popovertarget`:

```html
<!-- Trigger button -->
<button popovertarget="demo-modal"
	class="px-4 py-2 text-sm font-medium bg-white rounded-md border border-neutral-200 hover:bg-neutral-100">
	Open modal
</button>

<!-- Top-layer modal -->
<div id="demo-modal" popover="auto"
	class="fixed inset-0 m-auto w-full max-w-lg h-fit p-6 bg-white rounded-lg shadow-xl border border-neutral-200
		backdrop:bg-black/40
		transition-[scale,opacity,display,overlay] [transition-behavior:allow-discrete] duration-300 ease-out
		opacity-0 scale-95
		[&:popover-open]:opacity-100 [&:popover-open]:scale-100
		starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:scale-95">

	<div class="flex justify-between items-center pb-3">
		<h3 class="text-lg font-semibold">Native modal</h3>
		<button popovertarget="demo-modal" popovertargetaction="hide"
			class="p-1 text-neutral-500 rounded-full hover:bg-neutral-100">
			<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
			</svg>
		</button>
	</div>

	<p class="text-neutral-600 text-sm">
		This modal opens, animates, and closes on Escape without JavaScript.
	</p>
</div>
```

The browser handles four behaviors automatically:
1. Elevates the element to the top layer above parent containers.
2. Closes when clicking outside or pressing Escape.
3. Restores focus to the trigger button when closed.
4. Stylizes the backdrop with the `::backdrop` pseudo-element.

### Slide-over drawer

To build a slide-over drawer, change the positioning and transform classes:

```html
<div id="demo-drawer" popover="auto"
	class="fixed inset-y-0 right-0 left-auto m-0 h-full w-full max-w-md p-6 bg-white shadow-2xl border-l border-neutral-200
		backdrop:bg-black/20
		transition-[translate,display,overlay] [transition-behavior:allow-discrete] duration-300 ease-out
		translate-x-full
		[&:popover-open]:translate-x-0
		starting:[&:popover-open]:translate-x-full">
	<!-- Drawer content -->
</div>
```

---

## Native accordions with CSS grid

CSS cannot transition between `height: 0` and `height: auto`. Modern CSS can interpolate between `grid-template-rows: 0fr` and `grid-template-rows: 1fr`.

Combine this grid transition with hidden radio inputs to manage open state without JavaScript:

```html
<div class="w-full max-w-xl mx-auto border border-neutral-200 rounded-md divide-y divide-neutral-200 bg-white">
	<!-- Master close target -->
	<input type="radio" name="accordion" id="accordion-close" class="hidden" />

	<!-- Accordion item -->
	<div class="relative group">
		<!-- State input -->
		<input type="radio" name="accordion" id="accordion-1" class="peer sr-only" />

		<!-- Overlay label to close on second click -->
		<label for="accordion-close" class="absolute inset-x-0 top-0 h-14 z-10 hidden peer-checked:block cursor-pointer"></label>

		<!-- Header toggle -->
		<label for="accordion-1" class="flex justify-between items-center p-4 cursor-pointer select-none font-medium peer-checked:[&_svg]:rotate-180">
			<span>How does this accordion open?</span>
			<svg class="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<polyline points="6 9 12 15 18 9"></polyline>
			</svg>
		</label>

		<!-- Smooth grid height animation -->
		<div class="grid grid-rows-[0fr] transition-all duration-200 ease-out peer-checked:grid-rows-[1fr]">
			<div class="overflow-hidden">
				<div class="p-4 pt-0 text-sm text-neutral-600">
					The grid transitions smoothly from 0fr to 1fr. No JavaScript height calculations are required.
				</div>
			</div>
		</div>
	</div>
</div>
```

To let users open multiple panels simultaneously, replace `type="radio"` with `type="checkbox"`.

---

## Native toggle switches

Standard HTML form elements provide accessible toggle switches without custom ARIA script logic:

```html
<label class="flex items-center space-x-3 cursor-pointer select-none">
	<input type="checkbox" role="switch" class="peer sr-only" />

	<!-- Track -->
	<span class="relative inline-flex h-6 w-11 rounded-full bg-neutral-200 transition-colors duration-200
		peer-checked:bg-blue-600
		peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2">
		<!-- Thumb -->
		<span class="inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 translate-x-0.5 translate-y-0.5 peer-checked:translate-x-5.5"></span>
	</span>

	<span class="text-sm font-medium text-neutral-700 peer-checked:text-blue-600">
		Enable notifications
	</span>
</label>
```

This component submits values with standard HTML forms and supports keyboard toggles using the Space key.

---

## Tooltips and hover cards with CSS delays

Hover cards often require JavaScript timers to prevent quick mouse passes from triggering them.

CSS transitions support asymmetric delays. Set a longer delay on hover and a shorter delay on exit:

```html
<div class="relative inline-block group">
	<button class="px-3 py-1.5 text-xs font-semibold bg-neutral-100 rounded-md">
		Hover over me
	</button>

	<div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs p-3 bg-neutral-900 text-white text-xs rounded-md shadow-lg pointer-events-none invisible opacity-0 scale-95
		transition-all duration-150 delay-100
		group-hover:visible group-hover:opacity-100 group-hover:scale-100 group-hover:delay-500
		group-focus-within:visible group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:delay-0">
		<p>This card appears only after 500 milliseconds of sustained hover.</p>
	</div>
</div>
```

The browser handles timing without memory leaks:
* `group-hover:delay-500` delays card appearance for 500 milliseconds.
* `delay-100` hides the card promptly when the cursor leaves.
* `group-focus-within:delay-0` shows the card immediately when navigated with keyboard focus.

---

## Combining zero-JS patterns with Pocket Vue

When a component requires dynamic data and an overlay, divide responsibilities:
1. Let HTML and CSS handle the overlay, stacking, and dismissal.
2. Let Pocket Vue manage search, array filtering, and selection.

```html
<div v-scope="{
		search: '',
		selected: null,
		users: ['Alice Smith', 'Bob Jones', 'Charlie Brown'],
		get filteredUsers() {
			return this.users.filter(u => u.toLowerCase().includes(this.search.toLowerCase()))
		}
	}"
	class="relative w-64">

	<!-- Native trigger -->
	<button popovertarget="user-picker"
		class="w-full py-2 px-3 bg-white border border-neutral-200 rounded text-sm text-left">
		<span v-text="selected || 'Select user...'"></span>
	</button>

	<!-- Popover with Pocket Vue reactive list -->
	<div id="user-picker"
		popover="auto"
		class="fixed inset-auto m-0 p-2 w-64 bg-white rounded shadow-lg border border-neutral-200
			transition-[transform,opacity,display,overlay] [transition-behavior:allow-discrete] duration-150 ease-out
			opacity-0 -translate-y-1
			[&:popover-open]:opacity-100 [&:popover-open]:translate-y-0
			starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:-translate-y-1">

		<input v-model="search" placeholder="Filter..." class="w-full mb-2 p-1 text-sm border rounded">

		<ul class="max-h-40 overflow-auto">
			<li v-for="user in filteredUsers"
				@click="selected = user"
				class="p-1 text-sm hover:bg-neutral-100 cursor-pointer rounded">
				{{ user }}
			</li>
		</ul>
	</div>
</div>
```

This separation gives you clean code. The browser manages the top layer, while Pocket Vue manages reactive state.
