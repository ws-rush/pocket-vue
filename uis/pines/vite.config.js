import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Use relative asset paths so the built site works when hosted
// from any directory (the library is served as static files).
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
})
