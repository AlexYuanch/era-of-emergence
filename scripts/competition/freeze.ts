// Verify by default. Only pass --write when intentionally freezing a new rules revision.
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { run } from '../playbook'
import { loadText, type Trace } from '../../src/game/save'
import { zenithStrategy } from './zenith'
import { replay } from '../../src/competition/replay'
import { entry } from '../../src/competition/seasons'

const vector: Trace = {
  format: 'eoe-1',
  company: 'Vector',
  seed: 20170612,
  expert: false,
  historical: true,
  expansionAt: 0,
  actions: run('value', 20170612, false, 0, true).actions,
}
for (const [file, trace] of [
  ['official', vector],
  ['zenith', zenithStrategy()],
] as const) {
  const target = new URL('../../src/competition/' + file + '.json', import.meta.url)
  const verified = loadText(JSON.stringify(trace))
  const r = replay(entry(verified.trace))
  assert.equal(r.frames.length, 39)
  assert(r.ranked)
  if (process.argv.includes('--write')) writeFileSync(target, JSON.stringify(trace, null, 2) + '\n')
  else assert.deepEqual(verified.trace, loadText(readFileSync(target, 'utf-8')).trace)
  console.log(
    trace.company,
    verified.trace.actions.length,
    'commands',
    r.frames.at(-1)!.victories,
    'victories',
    r.score,
    'points',
  )
}
