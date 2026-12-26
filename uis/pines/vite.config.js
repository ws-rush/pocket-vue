import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { cpSync, readFile } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    {
      name: 'pines-content',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          const path = request.url?.split('?')[0]
          if (!/^\/(elements|getting-started)\/[a-z0-9/-]+\.html$/.test(path || '')) return next()
          readFile(new URL(`.${path}`, import.meta.url), (error, source) => {
            if (error?.code === 'ENOENT') return next()
            if (error) return next(error)
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.end(source)
          })
        })
      },
      writeBundle({ dir }) {
        for (const path of ['data.json', 'elements', 'getting-started', 'cover.jpg']) {
          cpSync(new URL(path, import.meta.url), resolve(dir, path), { recursive: true })
        }
      }
    }
  ]
})
