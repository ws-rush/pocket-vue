import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('data.json', 'utf8'))
mkdirSync('.storybook/generated', { recursive: true })

// Storybook indexes named exports. Import the source through Vite so HTML edits reload.
const stories = catalog.components.map(({ slug, title }) => {
  const source = `import html from '../../elements/${slug}.html?raw'
export default { id: '${slug}', title: ${JSON.stringify(title)} }
export const Default = {
  name: ${JSON.stringify(title)},
  render: () => html,
  parameters: { docs: { source: { code: html, language: 'html' } } }
}
`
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
