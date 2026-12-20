// Build the team's portable HTML in a private staging directory without touching dist/.
import { mkdir, copyFile, cp, mkdtemp, rm } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
await mkdir('output/competition', { recursive: true })
const stage = await mkdtemp(resolve('output/competition/portable-'))
try {
  for (const name of ['src', 'public', 'index.html', 'package.json', 'scripts/standalone.mjs']) {
    await cp(name, stage + '/' + name, { recursive: true })
  }
  const result = spawnSync(process.execPath, ['scripts/standalone.mjs'], { cwd: stage, stdio: 'inherit' })
  if (result.status !== 0) throw Error('Standalone build failed')
  await copyFile(stage + '/dist/era-of-emergence.html', 'output/competition/era-of-emergence.html')
} finally {
  await rm(stage, { recursive: true, force: true })
}
