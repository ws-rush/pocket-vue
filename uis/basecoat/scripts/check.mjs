import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { Script } from 'node:vm'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(await readFile(resolve(root, 'data.json'), 'utf8'))
assert.equal(catalog.components.length, 66, 'Pinned upstream inventory has 66 components')
assert.equal(new Set(catalog.components.map(component => component.slug)).size, 66, 'Component routes are unique')
const files = await readdir(resolve(root, 'elements'))
assert.equal(files.filter(file => file.endsWith('.html')).length, 66, 'Every catalog entry has exactly one canonical HTML file')
for (const component of catalog.components) {
  const html = await readFile(resolve(root, 'elements', `${component.slug}.html`), 'utf8')
  assert.ok(!/v-basecoat|src\/runtime|window\.basecoat|\bbasecoat\.[a-z]/i.test(html), `${component.slug} has no component-runtime dependency`)
  const markup = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attributes, code) => {
    assert.ok(!/\bsrc\s*=|\btype\s*=/.test(attributes), `${component.slug} includes only plain inline scripts`)
    assert.ok(!/\bimport\s*(?:[({*]|[\w]+\s+from)|\b(?:eval|Function)\s*\(/.test(code), `${component.slug} has no hidden imports or dynamic code loader`)
    new Script(code, { filename: `elements/${component.slug}.html` })
    return ''
  })
  assert.ok(!/\son\w+=/.test(markup), `${component.slug} uses pocket-vue event bindings, not DOM event attributes`)
  if (component.engine === 'pocket-vue') {
    assert.ok(/\bv-scope(?:=|\s|>)/.test(markup), `${component.slug} declares its own pocket-vue scope`)
    assert.ok(/(?:@[a-z]|v-model|v-show|v-for|v-if)/.test(markup), `${component.slug} exposes its behavior in the HTML`)
  }
  for (const match of markup.matchAll(/v-scope="(Basecoat\w+)\(/g)) {
    assert.ok(new RegExp(`function\\s+${match[1]}\\s*\\(`).test(html), `${component.slug} contains its ${match[1]} factory`)
  }
  const ids = [...markup.matchAll(/(?<![:\w-])id="([^"]+)"/g)].map(match => match[1])
  assert.equal(ids.length, new Set(ids).size, `${component.slug} has unique static IDs`)
  for (const match of markup.matchAll(/(?<![:\w-])(?:aria-controls|aria-labelledby|for)="([^"]+)"/g)) {
    for (const id of match[1].split(/\s+/)) assert.ok(ids.includes(id), `${component.slug} resolves static reference ${id}`)
  }
  assert.ok(['native', 'pocket-vue'].includes(component.engine), `${component.slug} declares a behavior engine`)
}
assert.ok(!(await readdir(resolve(root, 'src'))).includes('runtime'), 'The old component runtime is deleted after migration')
for (const file of ['src/main.js', 'sandbox.html']) {
  const code = await readFile(resolve(root, file), 'utf8')
  assert.ok(!/\.directive\(|src\/runtime|\.\/runtime/.test(code), `${file} mounts examples using createApp alone`)
}
console.log('Verified 66 self-contained examples, inline script syntax, local IDs, and no shared component runtime')
