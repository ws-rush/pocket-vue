import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const files = readdirSync('elements', { recursive: true })
  .filter(file => file.endsWith('.html'))
  .map(file => `elements/${file.replaceAll('\\', '/')}`)

const { entries } = JSON.parse(readFileSync('dist/index.json', 'utf8'))
const stories = Object.values(entries).filter(entry => entry.type === 'story')
const indexed = stories.map(({ id, exportName }) => {
  const [component] = id.split('--')
  if (exportName === 'Default') return `elements/${component}.html`
  const example = exportName.toLowerCase().replaceAll('_', '-')
  return `elements/${component}-examples/${example}.html`
})
assert.deepEqual(indexed.sort(), files.sort(), 'Every HTML example must have its own story')
console.log(`Verified ${stories.length} Vanilla stories against source files`)
