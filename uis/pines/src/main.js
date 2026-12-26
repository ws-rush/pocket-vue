import { createApp } from 'pocket-vue'
import { Gallery } from './app.js'

const app = createApp({ Gallery }).mount('#pines-gallery')
window.addEventListener('pagehide', event => {
  if (!event.persisted) app.unmount()
})
