import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp } from '../src/app'
import { reactive } from '@vue/reactivity'
import { nextTick } from '../src/scheduler'

describe('integration tests', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    container.remove()
  })

  describe('reactivity system', () => {
    it('should handle reactive data updates', async () => {
      container.innerHTML = '<div>{{ message }}</div><button @click="updateMessage">Update</button>'

      const data = reactive({
        message: 'Hello',
        updateMessage() {
          this.message = 'Updated'
        }
      })

      const app = createApp(data)
      app.mount(container)

      expect(container.querySelector('div')?.textContent).toBe('Hello')

      const button = container.querySelector('button')
      button?.click()

      // Wait for reactivity to take effect
      await nextTick()

      expect(container.querySelector('div')?.textContent).toBe('Updated')
    })

    it('should handle nested reactive objects', async () => {
      container.innerHTML = '<div>{{ user.name }}</div><div>{{ user.profile.age }}</div>'

      const data = reactive({
        user: {
          name: 'John',
          profile: {
            age: 30
          }
        }
      })

      const app = createApp(data)
      app.mount(container)

      const divs = container.querySelectorAll('div')
      expect(divs[0]?.textContent).toBe('John')
      expect(divs[1]?.textContent).toBe('30')

      data.user.name = 'Jane'
      data.user.profile.age = 31

      // Wait for reactivity to take effect
      await nextTick()

      expect(divs[0]?.textContent).toBe('Jane')
      expect(divs[1]?.textContent).toBe('31')
    })

    it('should handle array operations', async () => {
      container.innerHTML = '<ul><li v-for="item in items" :key="item">{{ item }}</li></ul>'

      const data = reactive({
        items: ['item1', 'item2', 'item3']
      })

      const app = createApp(data)
      app.mount(container)

      let items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
      expect(items[0]?.textContent).toBe('item1')

      data.items.push('item4')

      // Wait for reactivity to take effect
      await nextTick()

      items = container.querySelectorAll('li')
      expect(items.length).toBe(4)
      expect(items[3]?.textContent).toBe('item4')

      data.items.pop()

      // Wait for reactivity to take effect
      await nextTick()

      items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
    })
  })

  describe('component-like behavior', () => {
    it('should handle scoped data in nested elements', async () => {
      container.innerHTML = '<div v-scope="{ localCount: 0 }"><div>{{ localCount }}</div><button @click="localCount++">Increment</button></div>'

      const app = createApp()
      app.mount(container)

      const div = container.querySelector('div')
      const button = container.querySelector('button')

      expect(div?.textContent).toContain('0')

      button?.click()

      // Wait for reactivity to take effect
      await nextTick()

      expect(div?.textContent).toContain('1')
    })

    it('should handle multiple independent instances', async () => {
      container.innerHTML = '<div id="app1"><div>{{ message }}</div><button @click="update">Update</button></div><div id="app2"><div>{{ message }}</div><button @click="update">Update</button></div>'

      const app1 = createApp({
        message: 'App1',
        update() {
          this.message = 'App1 Updated'
        }
      })

      const app2 = createApp({
        message: 'App2',
        update() {
          this.message = 'App2 Updated'
        }
      })

      app1.mount('#app1')
      app2.mount('#app2')

      const app1Div = container.querySelector('#app1 div')
      const app2Div = container.querySelector('#app2 div')

      expect(app1Div?.textContent).toBe('App1')
      expect(app2Div?.textContent).toBe('App2')

      const app1Button = container.querySelector('#app1 button') as HTMLButtonElement
      app1Button?.click()

      // Wait for reactivity to take effect
      await nextTick()

      expect(app1Div?.textContent).toBe('App1 Updated')
      expect(app2Div?.textContent).toBe('App2')
    })
  })

  describe('lifecycle and cleanup', () => {
    it('should clean up effects when unmounted', async () => {
      container.innerHTML = '<div v-effect="trackEffect(count)"></div>'

      const trackEffect = vi.fn()
      const data = reactive({ count: 0, trackEffect })
      const app = createApp(data)
      app.mount(container)
      await nextTick()
      expect(trackEffect).toHaveBeenCalledWith(0)

      data.count = 1
      await nextTick()
      expect(trackEffect).toHaveBeenCalledTimes(2)
      expect(trackEffect).toHaveBeenLastCalledWith(1)

      app.unmount()
      data.count = 2
      await nextTick()
      expect(trackEffect).toHaveBeenCalledTimes(2)
    })

    it('should handle conditional rendering', async () => {
      container.innerHTML = '<div v-if="show">Visible Content</div><button @click="toggle">Toggle</button>'

      const data = reactive({
        show: true,
        toggle() {
          this.show = !this.show
        }
      })

      const app = createApp(data)
      app.mount(container)

      let content = container.querySelector('div')
      expect(content?.textContent).toBe('Visible Content')

      const button = container.querySelector('button')
      button?.click()

      // Wait for reactivity to take effect
      await nextTick()

      content = container.querySelector('div')
      expect(content).toBeNull()

      button?.click()

      // Wait for reactivity to take effect
      await nextTick()

      content = container.querySelector('div')
      expect(content?.textContent).toBe('Visible Content')
    })
  })

  describe('error handling', () => {
    it('should handle undefined expressions gracefully', () => {
      container.innerHTML = '<div>{{ undefinedVar }}</div>'

      const app = createApp({})
      app.mount(container)

      const div = container.querySelector('div')
      expect(div?.textContent).toBe('')
    })

    it('should handle null expressions gracefully', () => {
      container.innerHTML = '<div>{{ nullVar }}</div>'

      const app = createApp({ nullVar: null })
      app.mount(container)

      const div = container.querySelector('div')
      expect(div?.textContent).toBe('')
    })

    it('should handle function expressions', () => {
      container.innerHTML = '<div>{{ getMessage() }}</div>'

      const app = createApp({
        getMessage() {
          return 'Hello from function'
        }
      })
      app.mount(container)

      const div = container.querySelector('div')
      expect(div?.textContent).toBe('Hello from function')
    })
  })

  describe('rendering edge cases', () => {
    it('renders the final value after rapid updates', async () => {
      container.innerHTML = '<div>{{ count }}</div>'
      const data = reactive({ count: 0 })
      const app = createApp(data)
      app.mount(container)
      for (let i = 0; i < 1000; i++) data.count = i
      await nextTick()
      expect(container.querySelector('div')?.textContent).toBe('999')
      app.unmount()
    })

    it('renders a large list', () => {
      container.innerHTML = '<div v-for="item in items">{{ item }}</div>'
      const items = Array.from({ length: 10000 }, (_, i) => `Item ${i}`)
      const app = createApp({ items })
      app.mount(container)
      const rendered = container.querySelectorAll('div')
      expect(rendered.length).toBe(10000)
      expect(rendered[0]?.textContent).toBe('Item 0')
      expect(rendered[9999]?.textContent).toBe('Item 9999')
      app.unmount()
    })

    it('renders HTML in interpolation as text', () => {
      container.innerHTML = '<div>{{ content }}</div>'
      const app = createApp({ content: '<script>alert("xss")</script>' })
      app.mount(container)
      const div = container.querySelector('div')!
      expect(div.textContent).toBe('<script>alert("xss")</script>')
      expect(div.innerHTML).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;')
      expect(div.querySelector('script')).toBeNull()
      app.unmount()
    })

    it('renders circular objects in interpolation', () => {
      container.innerHTML = '<div>{{ obj }}</div>'
      const obj: any = {}
      obj.self = obj
      const app = createApp({ obj })
      app.mount(container)
      expect(container.querySelector('div')?.textContent).toBe('[Object]')
      app.unmount()
    })

    it('renders an invalid nested expression as empty text', () => {
      container.innerHTML = '<div>{{ malformed.expression[0] }}</div>'
      const app = createApp({})
      app.mount(container)
      expect(container.querySelector('div')?.textContent).toBe('')
      app.unmount()
    })

    it('mounts different form controls together', () => {
      container.innerHTML = '<input v-model="value"><select v-model="selected"><option value="1">One</option><option value="2">Two</option></select><textarea v-model="text"></textarea><button @click="handleClick">Click</button>'
      const handleClick = vi.fn()
      const app = createApp({ value: 'test', selected: '1', text: 'textarea test', handleClick })
      app.mount(container)
      expect(container.querySelector('input')?.value).toBe('test')
      expect(container.querySelector('select')?.value).toBe('1')
      expect(container.querySelector('textarea')?.value).toBe('textarea test')
      container.querySelector('button')?.click()
      expect(handleClick).toHaveBeenCalledOnce()
      app.unmount()
    })
  })
})