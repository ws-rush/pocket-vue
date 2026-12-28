import { defineConfig } from 'vite'
import { copyFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  build: {
    cssCodeSplit: false,
    cssMinify: 'lightningcss',
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        assetFileNames: asset => {
          const name = asset.names?.[0] ?? asset.name ?? ''
          if (name === 'pocket-vue.iife.js') return name
          if (name.endsWith('.css')) return 'vanilla-tailwind.css'
          if (name.endsWith('.woff2')) return 'fonts/ubuntu/[name][extname]'
          if (/\.(?:png|jpe?g|svg)$/i.test(name)) return 'images/vanilla/[name][extname]'
          return 'assets/[name]-[hash][extname]'
        }
      }
    }
  },
  plugins: [tailwindcss(), {
    name: 'vanilla-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] === '/vanilla-tailwind.css') request.url = '/src/style.css?direct'
        next()
      })
    },
    closeBundle() {
      copyFileSync(new URL('../../packages/pocket-vue/LICENSE', import.meta.url), new URL('dist/LICENSE.pocket-vue', import.meta.url))
      copyFileSync(new URL('node_modules/highlight.js/LICENSE', import.meta.url), new URL('dist/LICENSE.highlight.js', import.meta.url))
      for (const file of ['LICENSE.vanilla', 'LICENSE.GPL-3.0']) copyFileSync(new URL(file, import.meta.url), new URL(`dist/${file}`, import.meta.url))
    }
  }]
})
