import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createServer } from 'vite'

const root = new URL('../', import.meta.url)

test('development serves canonical component HTML without Vite script injection', async () => {
  const server = await createServer({
    root: root.pathname,
    configFile: new URL('vite.config.js', root).pathname,
    server: { host: '127.0.0.1', port: 0, watch: null }
  })
  try {
    await server.listen()
    const { port } = server.httpServer.address()
    const origin = `http://127.0.0.1:${port}`
    for (const path of ['elements/tabs.html', 'elements/tabs-examples/example-01.html', 'getting-started/introduction.html']) {
      const response = await fetch(`${origin}/${path}`)
      assert.equal(response.status, 200, `${path} loads`)
      assert.equal(await response.text(), await readFile(new URL(path, root), 'utf8'), `${path} preserves exact source bytes`)
    }
    const page = await fetch(origin).then(response => response.text())
    assert.ok(page.includes('/@vite/client'), 'The gallery itself retains Vite development behavior')
  } finally {
    await server.close()
  }
})
