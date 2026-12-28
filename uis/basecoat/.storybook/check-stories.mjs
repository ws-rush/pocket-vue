import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const files = readdirSync('elements').filter(file => file.endsWith('.html'))
const { entries } = JSON.parse(readFileSync('dist/index.json', 'utf8'))
const stories = Object.values(entries).filter(entry => entry.type === 'story')
const expected = files.map(file => file.replace(/\.html$/, '--default'))
assert.deepEqual(stories.map(story => story.id).sort(), expected.sort(), 'Every HTML example must have its own story')
console.log(`Verified ${stories.length} Basecoat stories against source files`)
