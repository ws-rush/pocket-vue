import type { Directive } from './types'
import { listen } from '../utils'
import { nextTick } from '../scheduler'
import { applyModifiers, mapClickArg } from '../eventGuards'

// same as vue 2
const simplePathRE =
  /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\['[^']*?']|\["[^"]*?"]|\[\d+]|\[[A-Za-z_$][\w$]*])*$/

export const on: Directive = ({ el, get, exp, arg, modifiers }) => {
  if (!arg) {
    if (import.meta.env.DEV) {
      console.error(`v-on="obj" syntax is not supported in pocket-vue.`)
    }
    return
  }

  let handler = simplePathRE.test(exp)
    ? get(`(e => ${exp}(e))`)
    : get(`($event => { ${exp} })`)

  // special lifecycle events
  if (import.meta.env.DEV && (arg === 'mounted' || arg === 'unmounted')) {
    console.error(
      `mounted and unmounted hooks now need to be prefixed with vue: - use @vue:${arg}="handler" instead.`
    )
  }
  if (arg === 'vue:mounted') {
    let disposed = false
    let returnedCleanup: (() => void) | undefined
    nextTick(() => {
      // if teardown won the race before the hook could run, skip it
      // (Vue skips post-render jobs for unmounted instances the same way)
      if (disposed) return
      const cleanup = handler()
      // a function returned from a mounted hook runs on unmount,
      // like the cleanup returned from React's useEffect
      if (typeof cleanup === 'function') returnedCleanup = cleanup
    })
    return () => {
      disposed = true
      const cleanup = returnedCleanup
      returnedCleanup = undefined
      cleanup?.()
    }
  } else if (arg === 'vue:unmounted') {
    return () => handler()
  }

  if (modifiers) {
    // classify modifiers with the original event name (like Vue's
    // resolveModifiers), then remap click.right/middle to the native event
    handler = applyModifiers(handler, modifiers, arg)
    arg = mapClickArg(arg, modifiers)
  }

  return listen(el, arg, handler, modifiers)
}
