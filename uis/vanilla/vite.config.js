import { defineConfig } from 'vite'
import { copyFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  build: {
    cssMinify: 'lightningcss',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: 'src/style.css',
      output: {
        assetFileNames: asset => {
          const name = asset.names?.[0] ?? asset.name ?? ''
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
    writeBundle() {
      copyFileSync(new URL('../../packages/pocket-vue/LICENSE', import.meta.url), new URL('dist/LICENSE.pocket-vue', import.meta.url))
      copyFileSync(new URL('../../packages/pocket-vue/dist/pocket-vue.iife.js', import.meta.url), new URL('dist/pocket-vue.iife.js', import.meta.url))
      for (const file of ['LICENSE.vanilla', 'LICENSE.GPL-3.0']) copyFileSync(new URL(file, import.meta.url), new URL(`dist/${file}`, import.meta.url))
    }
  }]
})
