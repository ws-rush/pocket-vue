import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('data.json', 'utf8'))
mkdirSync('.storybook/generated', { recursive: true })

const guides = [
  { key: 'Introduction', title: 'Introduction', file: 'getting-started/introduction.html' },
  { key: 'How_To_Use', title: 'How to use', file: 'getting-started/how-to-use.html' },
  { key: 'Contribution', title: 'Contribution', file: 'getting-started/contribution.html' }
]

// Storybook indexes named exports. Import the source through Vite so HTML edits reload.
function storiesFor(slug, title, container, snippets) {
  const lines = [`export default { id: '${slug}', title: ${JSON.stringify(title)}, parameters: ${JSON.stringify({ container })} }`]
  for (const { key, title, file } of snippets) {
    lines.push(
      `import html${key} from '../../${file}?raw'`,
      `export const ${key} = { name: ${JSON.stringify(title)}, render: () => html${key}, parameters: { docs: { source: { code: html${key}, language: 'html' } } } }`
    )
  }
  const source = lines.join('\n') + '\n'
  const file = `generated/${slug}.stories.js`
  const output = `.storybook/${file}`
  if (!existsSync(output) || readFileSync(output, 'utf8') !== source) writeFileSync(output, source)
  return `./${file}`
}

const stories = [storiesFor('getting-started', 'Getting started', 'max-w-3xl p-10 prose', guides)]
for (const [slug, title] of Object.entries(catalog.elements)) {
  const examples = catalog.examples[slug] ?? []
  stories.push(storiesFor(slug, `Elements/${title}`, catalog.container[slug], [
    { key: 'Default', title: examples.length ? 'Default' : title, file: `elements/${slug}.html` },
    ...examples.map(number => ({
      key: `Example_${number}`, title: `Example ${number}`, file: `elements/${slug}-examples/example-${number}.html`
    }))
  ]))
}

export default {
  framework: '@storybook/html-vite',
  addons: ['@storybook/addon-docs'],
  previewHead: head => `${head}<link rel="icon" href="./favicon.svg">`,
  stories
}
