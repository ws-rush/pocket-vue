# Pocket-Vue Issues and Improvement Recommendations

This report compiles real-world issues, behavioral discrepancies, and edge cases discovered while migrating the Pines UI component library from Alpine.js to Pocket-Vue. Each issue includes the observed behavior, technical root cause, and suggested improvements or fixes for the Pocket-Vue core library.

---

## 1. Boolean Attribute Handling (`false` vs `null`)

### Problem
When binding boolean attributes (such as `:data-open="isOpen"` or `:data-disabled="isDisabled"`), passing boolean `false` sets the DOM attribute with the string value `"false"`:
```html
<div data-open="false"></div>
```
In modern CSS frameworks like Tailwind CSS, attribute presence selectors (e.g., `data-[open]:opacity-100` or `data-[disabled]:pointer-events-none`) check for the existence of the attribute, not whether its string value is `"true"` or `"false"`. As a result:
- Elements bound to `false` remain styled as if they were open or active.
- Developers must manually add `|| null` to every boolean binding (e.g., `:data-open="isOpen || null"`).

### Root Cause
In Pocket-Vue's attribute binding directive:
```javascript
value != null ? el.setAttribute(name, value) : el.removeAttribute(name);
```
Since `false != null` evaluates to `true`, `setAttribute('data-open', false)` is invoked.

### Recommendation
Consider treating boolean `false` as attribute removal for non-boolean standard HTML attributes or custom data attributes when evaluated in boolean context:
```javascript
if (value === false || value == null) {
  el.removeAttribute(name);
} else {
  el.setAttribute(name, value === true ? '' : value);
}
```
Alternatively, support standard Vue/Alpine boolean attribute conventions where binding `false` removes the attribute.

---

## 2. Ref Expression Evaluation Colliding with Window Global IDs

### Problem
If an element has both `id="xyz"` and `ref="xyz"`:
```html
<div id="popover" ref="popover"></div>
```
Pocket-Vue fails to register `this.$refs.popover`. Instead, it registers:
```javascript
this.$refs["[object HTMLDivElement]"] = element;
```
`this.$refs.popover` evaluates to `undefined` inside component methods.

### Root Cause
Browsers automatically create global window properties for named elements (`window.popover` references the `<div id="popover">` DOM element). Pocket-Vue evaluates the expression in `ref="expr"` against the component scope. When the component scope does not contain a variable named `popover`, property lookup falls through to the global object (`window.popover`). The expression yields the DOM element instance rather than the string literal identifier `'popover'`.

### Recommendation
Treat static string attribute values in `ref="popover"` as raw identifier names rather than dynamic JS expressions, reserving dynamic evaluation for explicit bindings like `:ref="dynamicRefName"`. If dynamic refs are intended for un-prefixed `ref`:
- Check whether the evaluated value is an `HTMLElement` or DOM node.
- If it is, and the expression string matches the attribute text, treat the expression string itself as the ref name.

---

## 3. Sandboxed Template Expression Filter (`Sn`) Blocks Safe Globals

### Problem
Pocket-Vue includes a security regex filter that blocks template expressions containing keywords such as `window`, `document`, `globalThis`, and `setTimeout`. For example:
```html
<button @click="window.dispatchEvent(new CustomEvent('my-event'))">Trigger</button>
```
The expression is silently discarded, and the click handler does not execute.

### Root Cause
Pocket-Vue's expression parser evaluates template event handlers within a sandbox and discards code matching forbidden globals. While this prevents certain injection vectors, common declarative idioms (e.g., dispatching window events or querying document-level elements) silently fail without clear console warnings.

### Recommendation
1. Provide a clear console warning in development mode when an expression is rejected by the security filter.
2. Provide built-in magical helper variables like `$dispatch` (dispatching a custom event that bubbles to `window`) similar to Alpine's `$dispatch('event', detail)`.
3. Allow configuring an allowlist of approved safe APIs on the Pocket-Vue app instance.

---

## 4. Keydown Event Modifier Parity

### Problem
Pocket-Vue does not support common key alias event modifiers. Handlers such as:
```html
@keydown.enter="submit"
@keydown.down="navigateDown"
@keydown.up="navigateUp"
@keydown.escape="close"
```
do not work as intended or are ignored, requiring developers to write monolithic dispatcher methods:
```html
@keydown="onKeydown($event)"
```
and perform manual `switch (event.key)` branching in component scripts.

### Root Cause
Pocket-Vue's directive parser does not map standard keyboard key aliases (`.enter`, `.esc`, `.space`, `.up`, `.down`, `.left`, `.right`, `.tab`, `.delete`) to `KeyboardEvent.key` checks.

### Recommendation
Add standard key modifier parsing in `@keydown` / `@keyup` listeners. If modifier is present and matches a recognized key alias, wrap the listener callback in a check:
```javascript
if (event.key.toLowerCase() !== modifierKey.toLowerCase()) return;
```

---

## 5. Scope Inconsistency: `$root` vs `$el`

### Problem
Developers migrating from Vue, petite-vue, or Alpine often reach for `this.$el` inside component methods to access the component root element. In Pocket-Vue, `this.$el` is `undefined`, and the root element is only available as `this.$root` (or `$el` passed via `@vue:mounted="init($el)"`).

### Root Cause
Pocket-Vue exposes `$root` instead of `$el` on the reactive proxy scope.

### Recommendation
Alias `this.$el` to `this.$root` on the component instance scope for standard compatibility with Vue and petite-vue conventions:
```javascript
Object.defineProperty(instance, '$el', {
  get() { return this.$root; }
});
```

---

## 6. Outside Click Directives / Modifiers

### Problem
Components like dropdowns, popovers, context menus, and comboboxes frequently need to close when the user clicks outside the element. Because Pocket-Vue has no built-in `@click.outside` or `v-click-outside` directive, every component must manually add and remove `document.addEventListener('click', ...)` or `window.addEventListener('click', ...)` listeners during `init()` or `@vue:mounted`.

### Recommendation
Introduce an event modifier `@click.outside="close()"` or `@click.away="close()"`. Under the hood:
```javascript
document.addEventListener('click', (e) => {
  if (!el.contains(e.target)) handler(e);
});
```
This reduces repetitive boilerplate and eliminates memory leaks from uncleaned document event listeners.
