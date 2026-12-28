import { createApp } from 'pocket-vue'
import catalog from '../data.json'
import runtimeUrl from '../../../packages/pocket-vue/dist/pocket-vue.iife.js?url'
import './style.css'

const views = ['preview', 'html', 'setup']
const themes = ['light', 'dark', 'paper']
const devices = { Desktop: 1440, Tablet: 768, Mobile: 390 }

function applyTheme(body, theme) {
  if (!body) return
  for (const name of themes) body.toggleAttribute('data-is-' + name, name === theme)
}

// The framed preview prevents navigation on submit; the copied page uses native forms.
function examplePage(source, theme, preview = false) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vanilla example</title>
  <link rel="stylesheet" href="./vanilla-tailwind.css">
</head>
<body data-is-${theme}>
  <main id="example">
${source}
  </main>
  <script src="${preview ? runtimeUrl : './pocket-vue.iife.js'}"></script>
  <script>
    ${preview ? "document.addEventListener('submit', event => event.preventDefault())\n    " : ''}PocketVue.createApp().mount('#example')
  </script>
</body>
</html>`
}

const sources = import.meta.glob('../elements/**/*.html', { query: '?raw', import: 'default' })
const entries = catalog.components
const routes = entries.flatMap(entry => [
  { ...entry, component: entry.slug },
  ...(entry.examples || []).map(example => ({ ...entry, ...example, component: entry.slug, title: `${entry.title} · ${example.title}` }))
])
const fromLocation = () => {
  const slug = new URLSearchParams(location.search).get('element')
  return routes.some(entry => entry.slug === slug) ? slug : null
}

function Gallery() {
  let previewApp
  let host
  let frame
  let generation = 0
  let copyTimer
  return {
    version: catalog.version,
    query: '',
    selectedSlug: fromLocation(),
    view: 'preview',
    ready: false,
    exampleReady: false,
    source: '',
    error: '',
    themes,
    theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    devices,
    device: 'Fit',
    views,
    highlighted: '',
    commands: 'pnpm install\npnpm pocket-vue build\npnpm vanilla build',
    copied: '',
    announcement: '',
    get selected() { return routes.find(entry => entry.slug === this.selectedSlug) || routes[0] },
    get family() { return entries.find(entry => entry.slug === this.selected.component) || entries[0] },
    get sourceUrl() { return `https://github.com/canonical/vanilla-framework/blob/${catalog.revision}/${this.selected.sourceExample}` },
    get filtered() {
      const query = this.query.trim().toLowerCase()
      return entries.filter(entry => `${entry.title} ${entry.section} ${(entry.examples || []).map(example => example.title).join(' ')}`.toLowerCase().includes(query))
    },
    init() {
      host = document.getElementById('preview-host')
      const controller = new AbortController()
      window.addEventListener('popstate', () => {
        this.selectedSlug = fromLocation()
        this.view = 'preview'
      }, { signal: controller.signal })
      host.addEventListener('submit', event => event.preventDefault(), { signal: controller.signal })
      this.setTheme(this.theme)
      this.ready = true
      return () => {
        generation++
        controller.abort()
        previewApp?.unmount()
        clearTimeout(copyTimer)
      }
    },
    select(slug) {
      if (slug !== null && !routes.some(entry => entry.slug === slug)) return
      this.selectedSlug = slug
      this.view = 'preview'
      this.copied = ''
      const url = new URL(location.href)
      if (slug) url.searchParams.set('element', slug)
      else url.searchParams.delete('element')
      url.hash = ''
      history.pushState(null, '', url)
      window.scrollTo({ top: 0 })
    },
    render() {
      if (!this.ready) return
      const slug = this.selectedSlug
      const title = this.selected.title
      const current = ++generation
      this.exampleReady = false
      this.error = ''
      queueMicrotask(async () => {
        if (current !== generation) return
        previewApp?.unmount()
        previewApp = null
        frame = null
        host.replaceChildren()
        this.source = ''
        this.highlighted = ''
        delete host.dataset.component
        delete host.dataset.section
        document.title = slug ? `${title} · Vanilla Framework` : 'Vanilla Framework · pocket-vue'
        if (!slug) return
        try {
          const source = await sources[`../elements/${slug}.html`]()
          if (current !== generation) return
          this.source = source
          if (this.device === 'Fit') {
            host.innerHTML = source
            for (const original of host.querySelectorAll('script')) {
              if (original.src || original.type === 'module') throw new Error('Examples must contain only inline classic scripts')
              const script = document.createElement('script')
              script.textContent = original.textContent
              original.replaceWith(script)
            }
            previewApp = createApp().mount(host.querySelector('[data-vanilla-example]'))
          } else {
            // A real viewport exercises media queries and matchMedia, not just container width.
            frame = document.createElement('iframe')
            frame.title = title + ' preview'
            frame.className = 'mx-auto block h-[70vh] max-w-none border-0'
            frame.width = devices[this.device]
            frame.onload = event => applyTheme(event.target.contentDocument?.body, this.theme)
            frame.srcdoc = examplePage(source, this.theme, true)
            host.append(frame)
          }
          host.dataset.component = slug
          // The frame already contains layout previews; containing its host would clip wide previews.
          if (!frame) host.dataset.section = this.family.section
          this.exampleReady = true
        } catch (error) {
          if (current !== generation) return
          previewApp?.unmount()
          previewApp = null
          host.replaceChildren()
          this.error = `Could not load this example. ${error.message}`
        }
      })
    },
    reset() {
      this.render()
      this.announcement = 'Example reset.'
    },
    setTheme(theme) {
      this.theme = theme
      applyTheme(document.body, theme)
      applyTheme(frame?.contentDocument?.body, theme)
    },
    resize(device) {
      if (device === this.device) return
      this.device = device
      if (frame && device !== 'Fit') frame.width = devices[device]
      else this.render()
    },
    async highlightSource() {
      if (this.view !== 'html' || !this.source || this.highlighted) return
      const source = this.source
      try {
        const { highlight } = await import('./highlight.js')
        if (source === this.source) this.highlighted = highlight(source)
      } catch {
        // Plain text remains selectable if the optional highlighting chunk cannot load.
      }
    },
    switchView(event) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const step = event.key === 'ArrowLeft' ? -1 : 1
      const next = (views.indexOf(this.view) + step + views.length) % views.length
      this.view = event.key === 'Home' ? views[0] : event.key === 'End' ? views.at(-1) : views[next]
      document.getElementById(`${this.view}-tab`).focus()
    },
    examplePage,
    async copy(kind) {
      const current = generation
      const text = kind === 'commands' ? this.commands : kind === 'page' ? examplePage(this.source, this.theme) : this.source
      try {
        await navigator.clipboard.writeText(text)
        if (current !== generation) return
        this.copied = kind
        this.announcement = 'Copied to clipboard.'
        clearTimeout(copyTimer)
        copyTimer = setTimeout(() => { this.copied = '' }, 2500)
      } catch {
        if (current !== generation) return
        this.view = kind === 'html' ? 'html' : 'setup'
        this.announcement = 'Clipboard unavailable. Select the code and copy it manually.'
      }
    }
  }
}

const app = createApp({ Gallery }).mount('#gallery')
window.addEventListener('pagehide', event => { if (!event.persisted) app.unmount() })
