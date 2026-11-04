/**
 * Entry point for the Pines UI Library reference site.
 *
 * Powered by pocket-vue.
 */
import { createApp } from 'pocket-vue'
import './app.js'

const app = createApp()

window.mountPocketVue = (el = document.documentElement) => app.mount(el)
