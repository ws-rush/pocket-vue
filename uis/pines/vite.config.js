import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { cpSync } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    {
      name: 'pines-content',
      writeBundle({ dir }) {
        for (const path of ['data.json', 'elements', 'getting-started', 'cover.jpg']) {
          cpSync(new URL(path, import.meta.url), resolve(dir, path), { recursive: true })
        }
      }
    }
  ]
})
