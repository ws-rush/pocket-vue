import { hyphenate } from '@vue/shared'

const systemModifiers = ['ctrl', 'shift', 'alt', 'meta']

type KeyedEvent = KeyboardEvent | MouseEvent | TouchEvent

const modifierGuards: Record<
  string,
  (e: Event, modifiers: Record<string, true>) => void | boolean
> = {
  stop: (e) => e.stopPropagation(),
  prevent: (e) => e.preventDefault(),
  self: (e) => e.target !== e.currentTarget,
  ctrl: (e) => !(e as KeyedEvent).ctrlKey,
  shift: (e) => !(e as KeyedEvent).shiftKey,
  alt: (e) => !(e as KeyedEvent).altKey,
  meta: (e) => !(e as KeyedEvent).metaKey,
  left: (e) => 'button' in e && (e as MouseEvent).button !== 0,
  middle: (e) => 'button' in e && (e as MouseEvent).button !== 1,
  right: (e) => 'button' in e && (e as MouseEvent).button !== 2,
  exact: (e, modifiers) =>
    systemModifiers.some((m) => (e as any)[`${m}Key`] && !modifiers[m])
}

// Vue 3 (runtime-dom) key alias map, copied verbatim. `.delete` matches the
// Delete key literally (hyphenate('Delete') === 'delete') and Backspace
// through the alias.
const keyNames: Record<string, string> = {
  esc: 'escape',
  space: ' ',
  up: 'arrow-up',
  left: 'arrow-left',
  right: 'arrow-right',
  down: 'arrow-down',
  delete: 'backspace'
}

// `left`/`right` are mouse-button guards on non-keyboard events and arrow
// key filters on keyboard events, matching Vue's compile-time split.
const dualModifiers = ['left', 'right']

const isKeyboardEvent = (arg: string) =>
  arg === 'keydown' || arg === 'keyup' || arg === 'keypress'

export const mapClickArg = (arg: string, modifiers?: Record<string, true>) => {
  if (arg === 'click' && modifiers) {
    if (modifiers.right) return 'contextmenu'
    if (modifiers.middle) return 'mouseup'
  }
  return arg
}

const classifyModifiers = (modifiers: Record<string, true>, arg?: string) => {
  const keyboard = arg != null && isKeyboardEvent(arg)
  const keyFilters: string[] = []
  const guards: string[] = []
  for (const key of Object.keys(modifiers)) {
    if (dualModifiers.includes(key)) {
      ;(keyboard ? keyFilters : guards).push(key)
    } else if (modifierGuards[key] !== undefined) {
      guards.push(key)
    } else if (keyboard) {
      keyFilters.push(key)
    }
  }
  return { keyFilters, guards }
}

export const applyModifiers = (
  raw: Function,
  modifiers: Record<string, true>,
  arg?: string
) => {
  const { keyFilters, guards } = classifyModifiers(modifiers, arg)

  return (e: Event) => {
    // Non-matching keys must not trigger preventDefault or stopPropagation.
    if (keyFilters.length) {
      if (!('key' in e)) return
      const eventKey = hyphenate((e as KeyboardEvent).key)
      if (
        !keyFilters.some((k) => k === eventKey || keyNames[k] === eventKey)
      ) {
        return
      }
    }
    for (const key of guards) {
      const guard = modifierGuards[key]
      if (guard?.(e, modifiers)) {
        return
      }
    }
    return raw(e)
  }
}
