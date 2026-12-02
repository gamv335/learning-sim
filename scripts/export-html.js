import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

const root = new URL('../', import.meta.url)

const bundle = await build({
  root: fileURLToPath(root),
  configFile: false,
  mode: 'html-preview',
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [react()],
  build: {
    write: false,
    license: true,
    lib: {
      entry: fileURLToPath(new URL('src/html-preview.ts', root)),
      name: 'VentureLabPreview',
      formats: ['iife'],
    },
    rolldownOptions: {
      output: { codeSplitting: false },
    },
  },
})

const outputs = (Array.isArray(bundle) ? bundle : [bundle]).flatMap(({ output }) => output)
const chunks = outputs.filter((item) => item.type === 'chunk')
const [chunk] = chunks
if (chunks.length !== 1 || chunk.imports.length || chunk.dynamicImports.length) {
  throw new Error('The HTML preview requires a single script with all features included.')
}

const styles = outputs.find((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
if (!styles || typeof styles.source !== 'string') {
  throw new Error('The preview stylesheet could not be bundled.')
}
const licences = outputs.find((item) => item.type === 'asset' && item.fileName === '.vite/license.md')
if (!licences || typeof licences.source !== 'string') {
  throw new Error('The bundled dependency notices could not be included.')
}
const fontLicence = await readFile(new URL('node_modules/@fontsource-variable/manrope/LICENSE', root), 'utf8')
const notices = (licences.source + '\n## Manrope\n\n' + fontLicence).replace(/<\/script/gi, (tag) => tag.replace('/', '\\/'))

let script = chunk.code
let html = await readFile(new URL('index.html', root), 'utf8')
const entryTag = '<script type="module" src="/src/main.tsx"></script>'
if (!html.includes(entryTag)) throw new Error('The app entry could not be found in index.html.')

for (const [path, mimeType] of [
  ['/icons/venture-192.png', 'image/png'],
  ['/images/workshop.jpg', 'image/jpeg'],
]) {
  const asset = await readFile(new URL('public' + path, root))
  const embedded = 'data:' + mimeType + ';base64,' + asset.toString('base64')
  script = script.replaceAll(path, embedded)
  html = html.replaceAll(path, embedded)
}

const inlineScript = script.replace(/<\/script/gi, (tag) => tag.replace('/', '\\/'))
const inlineStyles = styles.source.replace(/<\/style/gi, (tag) => tag.replace('/', '\\/'))
html = html
  .replace(/^ +<link rel="(?:apple-touch-icon|manifest)"[^>]*>\r?\n/gm, '')
  .replace('<title>Venture Lab</title>', '<title>Venture Lab – HTML preview</title>')
  .replace('</head>', () =>
    '<style>\n' + inlineStyles + '\n</style>\n' +
    '<script type="text/plain" id="third-party-notices">\n' + notices + '\n</script>\n  </head>')
  .replace(entryTag, () => '<script>\n' + inlineScript + '\n</script>')

const output = new URL('exports/', root)
await mkdir(output, { recursive: true })
await writeFile(new URL('venture-lab.html', output), html)
console.log('HTML preview exported to exports/venture-lab.html.')
