import { readFile, writeFile } from 'node:fs/promises'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'zod',
  '@fontsource-variable/inter',
  '@fontsource/ibm-plex-mono',
  'rolldown',
  'vite',
]
const read = name => readFile('node_modules/' + name, 'utf8')
const sections = await Promise.all(
  packages.map(async p => {
    const { version } = JSON.parse(await read(p + '/package.json'))
    const license = await read(p + (p === 'vite' ? '/LICENSE.md' : '/LICENSE'))
    const text = p === 'vite' ? license.split('# Licenses of bundled dependencies')[0] : license
    return [p + ' ' + version, '='.repeat(48), text.trim().replace(/[ \t]+$/gm, '')].join('\n')
  }),
)
await writeFile(
  'public/THIRD_PARTY_NOTICES.txt',
  ['Era of Emergence — Third-party notices', ...sections].join('\n\n') + '\n',
)
