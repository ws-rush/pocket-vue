import { describe, it, expect, beforeEach, vi } from 'vitest'
import { walk } from '../src/walk'
import { createContext } from '../src/context'
import { _if } from '../src/directives/if'
import { nextTick } from '../src/scheduler'

describe('v-if directive', () => {
  let container: HTMLElement
  let ctx: any

  beforeEach(() => {
    container = document.createElement('div')
    ctx = createContext()
    ctx.scope.$refs = Object.create(null)
    ctx.scope.$s = (value: any) => value == null ? '' : String(value)
  })

  it('should handle v-if directive', () => {
    // Test with show = true
    const container1 = document.createElement('div')
    container1.innerHTML = '<div v-if="show">Visible</div>'
    ctx.scope.show = true
    walk(container1, ctx)
    expect(container1.innerHTML).toContain('Visible')

    // Test with show = false
    const container2 = document.createElement('div')
    container2.innerHTML = '<div v-if="show">Visible</div>'
    ctx.scope.show = false
    walk(container2, ctx)
    expect(container2.innerHTML).not.toContain('Visible')
  })

  it('should handle v-if with v-else', () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="show">True</div><div v-else>False</div>'
    ctx.scope.show = false
    walk(container, ctx)
    expect(container.innerHTML).toContain('False')
    expect(container.innerHTML).not.toContain('True')
  })

  it('should handle v-if with v-else-if', () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="a">A</div><div v-else-if="b">B</div><div v-else>C</div>'
    ctx.scope.a = false
    ctx.scope.b = true
    walk(container, ctx)
    expect(container.innerHTML).toContain('B')
    expect(container.innerHTML).not.toContain('A')
    expect(container.innerHTML).not.toContain('C')
  })

  it('should warn for empty v-if in DEV', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

    const container = document.createElement('div')
    container.innerHTML = '<div v-if=" ">Empty</div>'
    walk(container, ctx)

    expect(warnSpy).toHaveBeenCalledWith('v-if expression cannot be empty.')

    warnSpy.mockRestore()
  })

  it('should not warn when v-if expression is non-empty', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const container = document.createElement('div')
    container.innerHTML = '<div v-if="ok">Valid</div>'
    ctx.scope.ok = true
    walk(container, ctx)

    expect(warnSpy).not.toHaveBeenCalled()

    warnSpy.mockRestore()
  })

  it('should handle v-if on element whose parent is a DocumentFragment', () => {
    const fragment = document.createDocumentFragment()
    const el = document.createElement('div')
    el.setAttribute('v-if', 'show')
    el.textContent = 'Fragment Child'
    fragment.appendChild(el)

    ctx.scope.show = true
    const next = _if(el, 'show', ctx)

    expect(next).toBeNull()
    expect(fragment.textContent).toContain('Fragment Child')
  })

  it('should create v-if anchor comment when hidden and remove anchor when active', async () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="show">Content</div>'
    ctx.scope.show = false
    walk(container, ctx)

    const comment = Array.from(container.childNodes).find((n) => n.nodeType === Node.COMMENT_NODE) as Comment
    expect(comment).toBeDefined()
    expect(comment.data).toBe('v-if')

    ctx.scope.show = true
    await nextTick()

    const commentWhenVisible = Array.from(container.childNodes).find((n) => n.nodeType === Node.COMMENT_NODE)
    expect(commentWhenVisible).toBeUndefined()
    expect(container.textContent).toContain('Content')
  })

  it('should preserve DOM node identity when active branch stays unchanged', async () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="count > 0"><span id="inner">Positive</span></div>'
    ctx.scope.count = 1
    walk(container, ctx)

    const innerSpan = container.querySelector('#inner')
    expect(innerSpan).not.toBeNull()

    ctx.scope.count = 2
    await nextTick()

    expect(container.querySelector('#inner')).toBe(innerSpan)
  })

  it('should clean up previous branch when switching between v-if and v-else', async () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="show" id="branch-if">True Branch</div><div v-else id="branch-else">False Branch</div>'
    ctx.scope.show = true
    walk(container, ctx)

    expect(container.querySelector('#branch-if')).not.toBeNull()
    expect(container.querySelector('#branch-else')).toBeNull()

    ctx.scope.show = false
    await nextTick()

    expect(container.querySelector('#branch-if')).toBeNull()
    expect(container.querySelector('#branch-else')).not.toBeNull()
  })

  it('should correctly activate branch 1 after being in no-match state', async () => {
    const container = document.createElement('div')
    container.innerHTML = '<div v-if="a" id="branch-a">A</div><div v-else-if="b" id="branch-b">B</div>'
    ctx.scope.a = false
    ctx.scope.b = false
    walk(container, ctx)

    expect(container.querySelector('#branch-a')).toBeNull()
    expect(container.querySelector('#branch-b')).toBeNull()

    ctx.scope.b = true
    await nextTick()

    expect(container.querySelector('#branch-b')).not.toBeNull()
    expect(container.textContent).toContain('B')
  })

  it('should handle v-if on element with no parent', () => {
    const el = document.createElement('div')
    el.setAttribute('v-if', 'true')

    // _if should return early if no parent
    const result = _if(el, 'true', ctx)
    expect(result).toBeUndefined()
  })

})
