import { defineConfig, type Plugin } from 'vite'
import { resolve } from 'node:path'
import { minify as terserMinify } from 'terser'

/**
 * Final terser pass over the rollup output chunks.
 *
 * vite's built-in `minify: 'terser'` cannot be used here: it skips the ES
 * output entirely in lib mode and hardcodes `toplevel: false` for every
 * format except cjs. This plugin runs terser with per-format options so the
 * ES build gets module top-level name mangling (esbuild never mangles
 * module-scope names, which is why the ES output used to be ~48% larger
 * than the IIFE), while IIFE/UMD keep their wrapper-function scoping.
 */
const terserFinalPass = (): Plugin => ({
  name: 'terser-final-pass',
  enforce: 'post',
  async generateBundle(_options, bundle) {
    for (const file of Object.values(bundle)) {
      if (file.type !== 'chunk') continue
      const isEs = file.fileName.endsWith('.es.js')
      const result = await terserMinify(file.code, {
        module: isEs,
        toplevel: isEs,
        compress: true,
        mangle: true,
      })
      if (result.code != null) {
        file.code = result.code
      }
    }
  }
})

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production')
  },
  build: {
    target: 'esnext',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'PocketVue',
      formats: ['es', 'umd', 'iife'],
      fileName: (format) => {
        if (format === 'es') return 'pocket-vue.es.js'
        if (format === 'umd') return 'pocket-vue.umd.js'
        if (format === 'iife') return 'pocket-vue.iife.js'
        return `pocket-vue.${format}.js`
      }
    },
    rollupOptions: {
      plugins: [
        terserFinalPass(),
        {
          name: 'remove-collection-handlers',
          transform(code, id) {
            if (id.endsWith('reactivity.esm-bundler.js')) {
              return code
                .replace(`mutableCollectionHandlers,`, `null,`)
                .replace(`readonlyCollectionHandlers,`, `null,`)
            }
          }
        }
      ]
    }
  }
})
