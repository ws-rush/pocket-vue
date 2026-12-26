import type { Directive } from './types'
import { bind } from './bind'
import { on } from './on'
import { show } from './show'
import { text } from './text'
import { html } from './html'
import { model } from './model'
import { effect } from './effect'

export type { Directive }

// `ref` is deliberately absent: Vue 3 has no `v-ref` directive. Dynamic refs
// are written `:ref="expr"` / `v-bind:ref="expr"` and are converted to the
// ref directive by processDirective in walk.ts. A `v-ref` attribute now
// falls through to the unknown-directive development error (unless a custom
// directive with that name is registered).
export const builtInDirectives: Record<string, Directive<any>> = {
  bind,
  on,
  show,
  text,
  html,
  model,
  effect
}
