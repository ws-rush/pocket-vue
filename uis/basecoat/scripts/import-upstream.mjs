import { access, readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const revision = 'dcb9261d0909a5bb11d14caaf19b96c5088db31c'
const upstream = resolve(process.argv[2] || '')
if (!process.argv[2]) throw new Error('Usage: pnpm basecoat run import /path/to/basecoat-checkout')
if (execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== revision) {
  throw new Error(`Expected upstream revision ${revision}`)
}
if (execFileSync('git', ['-C', upstream, 'status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' }).trim()) {
  throw new Error('Upstream checkout has tracked changes. Import from the pinned, unmodified revision.')
}
const docs = resolve(upstream, 'site/src/docs/components')
const interactive = new Set('accordion alert-dialog attachment calendar carousel code-block combobox command context-menu data-table date-picker dialog drawer dropdown-menu hover-card input-otp menubar message-scroller navigation-menu popover questionnaire resizable select sheet sidebar slider tabs theme-switcher toast'.split(' '))
const notes = {
  calendar: 'This port supports single-date selection, not date ranges or Flatpickr options.',
  'date-picker': 'This port supports single-date selection. Natural-language parsing and ranges are not implemented.',
  chart: 'This example is a static accessible SVG. It does not include Chart.js.',
  'data-table': 'This adapted example supports local filtering and sorting, not remote data or pagination.',
  questionnaire: 'This adapted example supports required fields and linear steps, not conditional branching.'
}
const catalog = []
for (const file of (await readdir(docs)).filter(file => file.endsWith('.mdx')).sort()) {
  const slug = file.replace('.mdx', '')
  const document = await readFile(resolve(docs, file), 'utf8')
  const title = document.match(/^# (.+)$/m)?.[1] || slug
  const description = document.match(/^description: "(.+)"$/m)?.[1] || `${title} component.`
  // The local utility markup is authoritative. Never overwrite it with upstream Preview blocks.
  await access(resolve(root, 'elements', `${slug}.html`))
  const adapted = interactive.has(slug) || slug === 'chart'
  catalog.push({ slug, title, description, note: notes[slug] || '', engine: interactive.has(slug) ? 'pocket-vue' : 'native', adapted, source: `https://basecoatui.com/components/${slug}` })
}
await writeFile(resolve(root, 'data.json'), `${JSON.stringify({ version: '1.5.2', revision, components: catalog }, null, 2)}\n`)
for (const file of ['avatar-1.png', 'avatar-2.png']) {
  const target = resolve(root, 'public/assets/images', file)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(resolve(upstream, 'site/public/assets/images', file), target)
}
await copyFile(resolve(upstream, 'LICENSE.md'), resolve(root, 'LICENSE.basecoat.md'))
console.log(`Refreshed metadata and assets for ${catalog.length} components from Basecoat ${revision}`)
