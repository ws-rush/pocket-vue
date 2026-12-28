import { basename } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('data.json', 'utf8'))
mkdirSync('.storybook/generated', { recursive: true })

// Storybook indexes named exports. Import the source through Vite so HTML edits reload.
const stories = catalog.components.map(({ slug, title, section, examples = [] }) => {
  const container = section === 'Layouts' ? 'layout' : 'example'
  const lines = [`export default { id: '${slug}', title: ${JSON.stringify(section + '/' + title)}, parameters: { container: '${container}' } }`]
  for (const entry of [{ slug, title: examples.length ? 'Default' : title }, ...examples]) {
    const key = entry.slug === slug ? 'Default' : basename(entry.slug).replaceAll('-', '_').replace(/^./, c => c.toUpperCase())
    lines.push(
      `import html${key} from '../../elements/${entry.slug}.html?raw'`,
      `export const ${key} = { name: ${JSON.stringify(entry.title)}, render: () => html${key}, parameters: { docs: { source: { code: html${key}, language: 'html' } } } }`
    )
  }
  const source = lines.join('\n') + '\n'
  const file = `generated/${slug}.stories.js`
  const output = `.storybook/${file}`
  if (!existsSync(output) || readFileSync(output, 'utf8') !== source) writeFileSync(output, source)
  return `./${file}`
})

export default {
  framework: '@storybook/html-vite',
  addons: ['@storybook/addon-docs'],
  previewHead: head => `${head}<link rel="icon" href="./favicon.svg">`,
  stories
}
