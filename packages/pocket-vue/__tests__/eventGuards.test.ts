import { describe, expect, it, vi } from 'vitest'
import { applyModifiers } from '../src/eventGuards'

describe('event modifier ordering', () => {
  it.each([
    { names: ['prevent', 'self'], prevented: true },
    { names: ['self', 'prevent'], prevented: false }
  ])('preserves guard order for $names', ({ names, prevented }) => {
    const parent = document.createElement('div')
    const child = document.createElement('button')
    parent.appendChild(child)
    const handler = vi.fn()
    const modifiers: Record<string, true> = {}
    for (const name of names) modifiers[name] = true
    parent.addEventListener('click', applyModifiers(handler, modifiers, 'click'))

    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    child.dispatchEvent(event)

    expect(handler).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(prevented)
  })

  it.each(['keydown', 'keyup', 'keypress'])(
    'filters %s keys before running side-effecting guards',
    (arg) => {
      const element = document.createElement('button')
      const handler = vi.fn()
      element.addEventListener(arg, applyModifiers(handler, { prevent: true, enter: true }, arg))
      const otherKey = new KeyboardEvent(arg, { key: 'Escape', cancelable: true })
      element.dispatchEvent(otherKey)
      expect(otherKey.defaultPrevented).toBe(false)
      expect(handler).not.toHaveBeenCalled()

      const matchingKey = new KeyboardEvent(arg, { key: 'Enter', cancelable: true })
      element.dispatchEvent(matchingKey)
      expect(matchingKey.defaultPrevented).toBe(true)
      expect(handler).toHaveBeenCalledOnce()
    }
  )

  it('applies guards without key filtering when the event name is omitted', () => {
    const handler = vi.fn()
    const wrapped = applyModifiers(handler, { prevent: true, enter: true })
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })

    wrapped(event)

    expect(event.defaultPrevented).toBe(true)
    expect(handler).toHaveBeenCalledWith(event)
  })
})
