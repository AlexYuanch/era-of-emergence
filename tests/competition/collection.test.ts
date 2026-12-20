// Proof of reachability: every badge must have a complete, legal witness. No
// edited game states or synthetic balances, including for the two secret badges.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../../scripts/playbook'
import { act } from '../../src/game/engine'
import { newSession, type Trace } from '../../src/game/save'
import type { Action } from '../../src/game/types'
import { badges, collect, emptyCollection } from '../../src/competition/badges'
import { chapters, entry, official, prefix } from '../../src/competition/seasons'
import { officialRun, parseEntry, type Run } from '../../src/competition/replay'
import { solve } from './routes'

function career(t: Trace) {
  const r = parseEntry(JSON.stringify(entry(t)))
  assert.equal(r.frames.length, 39)
  assert(r.ranked)
  return r
}

function founder() {
  // Enterprise pilot on the opening puzzle, no capital operations for 39 quarters.
  const s = newSession('Circuit')
  function issue(a: Action) {
    const r = act(s.game, a)
    assert(r.ok, r.message)
    s.game = r.game
    s.trace.actions.push(a)
  }
  issue({ type: 'sprint', channel: 'enterprise' })
  issue({ type: 'route', turns: '110300010' })
  while (s.game.status === 'playing') {
    if (s.game.age.index && !s.game.age.charter) issue({ type: 'charter', charter: 'community' })
    if (s.game.decision) {
      const option = s.game.decision.choices.findIndex(c => !c.cost && !c.effort)
      issue({ type: 'choice', option: Math.max(0, option) })
    }
    issue({ type: 'next' })
  }
  return career(s.trace)
}

function recovery() {
  // Spend most of the opening budget, then resell the surplus machines.
  const t = structuredClone(official)
  t.actions[0] = { type: 'fleet', fleet: { gpu: '1080ti', count: 32, ram: 128, cloud: false } }
  const first = prefix(t, 1).actions
  const expansion = prefix(t, 2).actions.slice(first.length)
  assert.deepEqual(
    expansion.map(a => a.type),
    ['choice', 'deploy', 'research', 'audit', 'focus', 'next'],
  )
  expansion[0] = { type: 'choice', option: 2 }
  expansion.splice(3, 1)
  expansion.splice(1, 0, official.actions[0])
  t.actions.splice(first.length, expansion.length, ...expansion)
  const r = career(t)
  assert(r.frames[0].cash > 0 && r.frames[0].cash < 50_000)
  assert.equal(r.session.game.status, 'won')
  return r
}

function deliveries() {
  let turn = 0
  const actions: Action[] = []
  for (const a of official.actions) {
    if (a.type === 'next') {
      if ([1, 8, 20].includes(turn)) actions.push({ type: 'mission', route: turn === 1 ? 'market' : 'lab' })
      turn++
    }
    actions.push(a)
  }
  const r = career({ ...official, actions })
  assert.deepEqual(
    r.frames.flatMap(f => (f.medal?.success ? [f.medal.source] : [])),
    ['tensor2tensor', 'xlm', 'cot-paper'],
  )
  return r
}

function mixedFleet() {
  const t = prefix(official, 35)
  t.actions.push(
    {
      type: 'train',
      plan: { route: 'dense', params: 1, tokens: 20, context: 32768, parallel: 'zero', data: 'curated' },
      name: 'Long',
    },
    { type: 'next' },
    { type: 'choice', option: 0 },
    { type: 'fleet', fleet: { gpu: 'tpu-v4', count: 1024, ram: 128, cloud: true } },
    { type: 'tune', parent: 1, recipe: 'align', parallel: 'zero', name: 'Adapted' },
    { type: 'next' },
    { type: 'choice', option: 0 },
    { type: 'fleet', fleet: { gpu: 'ascend-910', count: 1024, ram: 128, cloud: false } },
    { type: 'next' },
    { type: 'next' },
  )
  return career(t)
}

test('All 54 achievements have a legal witness, including four endings, expert, no funding and a cash recovery', () => {
  const expert = newSession('Research', 20170612, true).trace
  expert.actions = run('science', expert.seed, true).actions
  const runs: Run[] = [
    officialRun(),
    officialRun('Zenith'),
    career(expert),
    founder(),
    recovery(),
    deliveries(),
    mixedFleet(),
    ...chapters.map(solve),
    solve('week-2026-12-14'),
  ]
  const all = badges(runs[0])
  assert.equal(new Set(all.map(b => b.id)).size, 54)
  assert.equal(all.filter(b => b.hidden).length, 2)
  let collection = emptyCollection()
  for (const [i, r] of runs.entries()) {
    const verified = parseEntry(JSON.stringify(r.entry))
    const { next, fresh } = collect(collection, verified, 100 + i)
    for (const b of fresh) {
      const proof = next.unlocked[b.id]
      assert.equal(proof.time, 100 + i)
      assert.equal(proof.season, r.entry.season)
      assert.equal(next.best[b.id], b.target)
      if (r.entry.season === 'career') {
        const progress = (count: number) => badges(verified, count).find(row => row.id === b.id)!.progress
        assert(progress(proof.turn) < b.target, b.id)
        assert.equal(progress(proof.turn + 1), b.target, b.id)
      } else assert.equal(proof.turn, r.end)
    }
    collection = next
  }
  assert.deepEqual(
    all.filter(b => !collection.unlocked[b.id]).map(b => b.name),
    [],
  )
  assert.equal(Object.keys(collection.unlocked).length, 54)
  assert.equal(collection.unlocked.secret.turn, 38)
  assert.equal(collection.unlocked.boot.turn, 38)
  assert.equal(collection.unlocked.chips.turn, 37)
  assert.deepEqual(collection.weeks, { 'week-2026-12-14': 3 })
})
