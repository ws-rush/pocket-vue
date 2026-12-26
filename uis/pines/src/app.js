import { createApp } from 'pocket-vue'

const guides = Object.entries({
  introduction: 'Introduction',
  'how-to-use': 'How To Use',
  contribution: 'Contribution'
}).map(([slug, title]) => ({
  kind: 'guide', slug, title, container: 'max-w-3xl p-10 prose',
  sourcePath: `./getting-started/${slug}.html`
}))
const indexRoute = { kind: 'index', slug: '', title: 'Pines UI Library', container: '', sourcePath: null }

function catalogRoutes(catalog) {
  return Object.entries(catalog.elements).map(([slug, title]) => ({
    kind: 'element', slug, title, container: catalog.container[slug],
    sourcePath: `./elements/${slug}.html`,
    examples: (catalog.examples[slug] || []).map(number => ({
      kind: 'example', slug: `${slug}-examples/example-${number}`,
      title: `${title} · Example ${number}`, container: catalog.container[slug],
      sourcePath: `./elements/${slug}-examples/example-${number}.html`
    }))
  }))
}

function resolveRoute(elements) {
  const params = new URLSearchParams(location.search)
  if (params.has('element')) {
    const routes = elements.flatMap(element => [element, ...element.examples])
    const route = routes.find(route => route.slug === params.get('element'))
    if (route) return route
  } else if (params.has('start')) {
    const route = guides.find(route => route.slug === params.get('start'))
    if (route) return route
  } else return indexRoute
  throw new Error('Page not found. Choose an element or guide from the list.')
}

async function fetchText(path, signal) {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status}).`)
  return response.text()
}

function initialTheme() {
  try {
    const saved = localStorage.getItem('pines-theme')
    if (saved === 'dark' || saved === 'light') return saved
  } catch {}
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function Gallery() {
  let previewApp
  let copyTimer
  let renderVersion = 0
  let disposed = false
  return {
    route: indexRoute,
    elements: [],
    guides,
    view: 'preview',
    theme: initialTheme(),
    source: '',
    load: 'loading',
    error: '',
    copyLabel: 'Copy HTML',
    announcement: '',
    init() {
      const controller = new AbortController()
      document.documentElement.dataset.pinesTheme = this.theme
      this.loadRoute(controller.signal)
      return () => {
        disposed = true
        renderVersion++
        controller.abort()
        previewApp?.unmount()
        clearTimeout(copyTimer)
      }
    },
    async loadRoute(signal) {
      try {
        const catalog = JSON.parse(await fetchText('./data.json', signal))
        this.elements = catalogRoutes(catalog)
        this.route = resolveRoute(this.elements)
        document.title = this.route.kind === 'index' ? this.route.title : `${this.route.title} | Pines UI`
        if (this.route.sourcePath) {
          this.source = await fetchText(this.route.sourcePath, signal)
          if (disposed) return
          this.render()
        } else this.load = 'ready'
      } catch (error) {
        if (disposed) return
        this.error = error.message
        this.load = 'error'
      }
    },
    render() {
      const source = this.source
      const container = this.route.container
      const version = ++renderVersion
      this.load = 'ready'
      queueMicrotask(() => {
        if (disposed || version !== renderVersion) return
        const content = document.getElementById('content')
        previewApp?.unmount()
        previewApp = null
        try {
          content.className = container
          content.innerHTML = source
          for (const oldScript of content.querySelectorAll('script')) {
            const script = document.createElement('script')
            for (const { name, value } of oldScript.attributes) script.setAttribute(name, value)
            script.textContent = oldScript.textContent
            oldScript.replaceWith(script)
          }
          previewApp = createApp()
          previewApp.mount(content)
        } catch (error) {
          previewApp?.unmount()
          previewApp = null
          content.replaceChildren()
          this.error = error.message
          this.load = 'error'
        }
      })
    },
    reset() {
      this.render()
      this.announcement = 'Example reset.'
    },
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      document.documentElement.dataset.pinesTheme = this.theme
      try { localStorage.setItem('pines-theme', this.theme) } catch {}
    },
    switchView(event) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      this.view = event.key === 'Home' ? 'preview' : event.key === 'End' ? 'source' : this.view === 'preview' ? 'source' : 'preview'
      document.getElementById(this.view === 'preview' ? 'preview-tab' : 'source-tab').focus()
    },
    async copy() {
      try {
        await navigator.clipboard.writeText(this.source)
        if (disposed) return
        this.copyLabel = 'Copied!'
        this.announcement = 'Component HTML copied.'
      } catch {
        if (disposed) return
        this.view = 'source'
        this.copyLabel = 'Select HTML to copy'
        this.announcement = 'Clipboard unavailable. Copy the HTML from the source panel.'
      }
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => { this.copyLabel = 'Copy HTML' }, 2500)
    }
  }
}
