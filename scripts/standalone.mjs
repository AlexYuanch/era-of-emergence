/** Produce one HTML file, including graphics, fonts, history, code and license notices. */
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import assert from 'node:assert/strict'

const art = {}
for (const name of [
  'icon.svg',
  ...(await readdir('public/campus'))
    .filter(n => n.endsWith('.webp'))
    .sort()
    .map(n => 'campus/' + n),
]) {
  const mime = name.endsWith('.svg') ? 'image/svg+xml' : 'image/webp'
  art[name] = 'data:' + mime + ';base64,' + (await readFile('public/' + name)).toString('base64')
}
const result = await build({
  configFile: false,
  plugins: [react()],
  base: './',
  logLevel: 'error',
  define: { __CAMPUS_ART__: JSON.stringify(art) },
  build: {
    target: 'es2022',
    write: false,
    copyPublicDir: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 10_000_000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = (Array.isArray(result) ? result : [result]).flatMap(r => r.output)
const js = files.filter(f => f.type === 'chunk')
const css = files
  .filter(f => f.fileName.endsWith('.css'))
  .map(f => f.source)
  .join('\n')
assert.equal(js.length, 1)
assert.ok(css.includes('data:font/'))
const notices = await readFile('public/THIRD_PARTY_NOTICES.txt', 'utf8')
const doc = files
  .find(f => f.fileName === 'index.html')
  .source.replace(/<link[^>]+rel="stylesheet"[^>]*>/g, '')
  .replace(/<link[^>]+rel="icon"[^>]*>/, () => '<link rel="icon" href="' + art['icon.svg'] + '">')
  .replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/g, '')
  .replace('</head>', () => '<style>' + css + '</style>\n</head>')
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="third-party-notices">' +
      notices +
      '<\/script>\n<script type="module">' +
      js[0].code.replace(/<\/script/gi, '<\\/script') +
      '<\/script>\n</body>',
  )
assert.ok(!doc.includes('src="./assets/'))
await mkdir('dist', { recursive: true })
await writeFile('dist/era-of-emergence.html', doc)
console.log('Standalone HTML · ' + (Buffer.byteLength(doc) / 1024 / 1024).toFixed(2) + ' MiB')
