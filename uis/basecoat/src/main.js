import { createApp } from 'pocket-vue'
import catalog from '../data.json'
import './style.css'

const sources = import.meta.glob('../elements/*.html', { query: '?raw', import: 'default', eager: true })
const components = catalog.components
const initialSlug = () => {
  const params = new URLSearchParams(location.search)
  const slug = params.get('element') || params.get('component')
  return components.some(component => component.slug === slug) ? slug : null
}

function Gallery() {
  let previewApp
  let copyTimer
  let host
  let renderVersion = 0
  return {
    version: catalog.version,
    components,
    query: '',
    selectedSlug: initialSlug(),
    view: 'preview',
    ready: false,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    copyLabel: 'Copy HTML',
    announcement: '',
    get selected() { return components.find(component => component.slug === this.selectedSlug) || components[0] },
    get source() { return sources[`../elements/${this.selectedSlug}.html`] || '' },
    get filtered() {
      const query = this.query.trim().toLowerCase()
      return components.filter(component => `${component.title} ${component.description}`.toLowerCase().includes(query))
    },
    init() {
      host = document.getElementById('preview-host')
      const controller = new AbortController()
      const options = { signal: controller.signal }
      window.addEventListener('popstate', () => {
        this.selectedSlug = initialSlug()
        document.title = this.selectedSlug ? `${this.selected.title} | Basecoat UI` : 'Basecoat UI'
      }, options)
      document.addEventListener('basecoat:theme', event => { this.dark = event.detail.dark }, options)
      host.addEventListener('submit', event => event.preventDefault(), options)
      document.documentElement.classList.toggle('dark', this.dark)
      this.ready = true
      return () => {
        renderVersion++
        controller.abort()
        previewApp?.unmount()
        clearTimeout(copyTimer)
      }
    },
    select(slug) {
      if (slug !== null && !components.some(component => component.slug === slug)) return
      this.selectedSlug = slug
      this.view = 'preview'
      this.copyLabel = 'Copy HTML'
      const url = new URL(location.href)
      url.searchParams.delete('component')
      if (slug) url.searchParams.set('element', slug)
      else url.searchParams.delete('element')
      url.hash = ''
      history.pushState(null, '', url)
      document.title = slug ? `${this.selected.title} | Basecoat UI` : 'Basecoat UI'
      window.scrollTo({ top: 0 })
    },
    render() {
      if (!this.ready) return
      const source = this.source
      const slug = this.selectedSlug
      const version = ++renderVersion
      queueMicrotask(() => {
        if (version !== renderVersion) return
        previewApp?.unmount()
        previewApp = null
        host.innerHTML = source
        if (!slug) {
          delete host.dataset.component
          return
        }
        for (const original of host.querySelectorAll('script')) {
          const script = document.createElement('script')
          for (const { name, value } of original.attributes) script.setAttribute(name, value)
          script.textContent = original.textContent
          original.replaceWith(script)
        }
        previewApp = createApp()
        previewApp.mount(host.firstElementChild)
        host.dataset.component = slug
      })
    },
    reset() { this.render(); this.announcement = 'Example reset.' },
    toggleTheme() {
      this.dark = !this.dark
      document.documentElement.classList.toggle('dark', this.dark)
    },
    switchView(event) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      this.view = event.key === 'Home' ? 'preview' : event.key === 'End' ? 'source' : this.view === 'preview' ? 'source' : 'preview'
      document.getElementById(this.view === 'preview' ? 'preview-tab' : 'source-tab').focus()
    },
    async copy() {
      const slug = this.selectedSlug
      try {
        await navigator.clipboard.writeText(this.source)
        if (this.selectedSlug !== slug) return
        this.copyLabel = 'Copied!'
        this.announcement = 'Component HTML copied.'
      } catch {
        this.view = 'source'
        this.copyLabel = 'Select HTML to copy'
        this.announcement = 'Clipboard unavailable. Copy the HTML from the source panel.'
      }
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => { this.copyLabel = 'Copy HTML' }, 2500)
    }
  }
}

createApp({ Gallery }).mount('#gallery')
