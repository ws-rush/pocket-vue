import { createApp } from 'pocket-vue'
import '../src/style.css'

const themes = ['light', 'dark', 'paper']
const cleanups = new WeakMap()

export default {
  parameters: {
    layout: 'fullscreen',
    docs: { codePanel: true },
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    backgrounds: { disable: true }
  },
  globalTypes: {
    theme: { description: 'Theme', toolbar: { icon: 'paintbrush', items: themes, dynamicTitle: true } }
  },
  initialGlobals: { theme: 'light' },
  renderToCanvas({ storyFn, storyContext, forceRemount, showMain }, canvas) {
    showMain()
    for (const theme of themes) {
      document.body.toggleAttribute('data-is-' + theme, theme === storyContext.globals.theme)
    }
    const cleanup = cleanups.get(canvas)
    if (cleanup && !forceRemount) return cleanup
    cleanup?.()
    const host = document.createElement('div')
    host.id = 'preview-host'
    host.className = storyContext.parameters.container
    host.innerHTML = storyFn()
    host.addEventListener('submit', event => event.preventDefault())
    canvas.replaceChildren(host)
    // innerHTML leaves the snippets' inline factory scripts inert.
    for (const original of host.querySelectorAll('script')) {
      const script = document.createElement('script')
      script.textContent = original.textContent
      original.replaceWith(script)
    }
    const app = createApp().mount(host)
    const unmount = () => {
      cleanups.delete(canvas)
      app.unmount()
      host.remove()
    }
    cleanups.set(canvas, unmount)
    return unmount
  }
}
