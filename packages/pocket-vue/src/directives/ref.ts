import { hasOwn, isFunction, isString, remove } from '@vue/shared'
import { inFor, forRefs } from '../walkState'
import type { Context } from '../context'
import type { Directive } from './types'

/**
 * Template ref registration with Vue 3 semantics.
 *
 * - `ref="name"` (handled by walk.ts) registers the literal string name.
 * - `:ref="expr"` / `v-ref="expr"` evaluate the expression, which may be:
 *   a string key, or a function (called with `(el, $refs)`, `(null, $refs)`
 *   on teardown).
 * - Refs inside `v-for` are collected into arrays.
 * - Teardown sets `null` (or removes from the array) only when the
 *   registration still points at this element, so a newer element with the
 *   same key is never clobbered.
 */

const setRefElement = (
  container: any,
  key: string,
  el: Element,
  list: boolean
) => {
  if (list) {
    const existing = container[key]
    if (Array.isArray(existing)) {
      if (!existing.includes(el)) existing.push(el)
    } else {
      container[key] = [el]
    }
  } else {
    container[key] = el
  }
}

const removeRefElement = (
  container: any,
  key: string,
  el: Element,
  list: boolean
) => {
  if (list) {
    const existing = container[key]
    if (Array.isArray(existing)) remove(existing, el)
  } else if (container[key] === el) {
    container[key] = null
  }
}

/**
 * Register a literal (static) `ref="name"` on a context and push its cleanup.
 * Used by walk.ts; no expression evaluation, no reactive effect.
 */
export const registerLiteralRef = (
  el: Element,
  name: string,
  ctx: Context
) => {
  const list = inFor
  const $refs = forRefs || ctx.scope.$refs
  setRefElement($refs, name, el, list)
  ctx.cleanups.push(() => removeRefElement($refs, name, el, list))
}

export const ref: Directive = ({ el, ctx, get, effect }) => {
  const $refs = forRefs || ctx.scope.$refs
  const list = inFor
  let prev: any

  // Release the previous binding. `teardown` also invokes function refs
  // with `null` (Vue calls the current function ref on unmount).
  const release = (teardown: boolean) => {
    if (prev == null) return
    if (isString(prev)) {
      removeRefElement($refs, prev, el, list)
    } else if (teardown && isFunction(prev)) {
      prev(null, $refs)
    }
    prev = null
  }

  effect(() => {
    const value = get()
    if (isFunction(value)) {
      release(false)
      value(el, $refs)
      prev = value
      return
    }
    if (prev !== value) {
      release(false)
      if (isString(value)) {
        setRefElement($refs, value, el, list)
        prev = value
      } else {
        if (import.meta.env.DEV) {
          console.warn(
            `Invalid template ref type:`,
            value,
            `(${typeof value})`
          )
        }
        prev = null
      }
    }
  })

  return () => release(true)
}

/**
 * Development migration helper: a plain `ref="name"` whose name shadows an
 * own property of the owning scope used to be evaluated as an expression.
 */
export const warnLiteralRefShadow = (name: string, ctx: Context) => {
  if (import.meta.env.DEV && hasOwn(ctx.scope, name)) {
    console.warn(
      `ref="${name}" registers the literal string "${name}". ` +
        `If you meant the scope property, use :ref="${name}".`
    )
  }
}
