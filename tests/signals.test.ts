import assert from 'node:assert/strict'
import { test } from 'node:test'
import { outlook } from '../src/game/business'
import { act, createGame } from '../src/game/engine'
import { FINAL_TURN } from '../src/game/format'
import { openingSteps } from '../src/game/opening'
import { activeEvents, effectText } from '../src/game/world'
import { actionSignals, marketSignals } from '../src/ui/pulse/catalog'

test('campus previews are free and shortcuts use the same actions and costs as a manual opening', () => {
  const initial = createGame()
  const snapshot = structuredClone(initial)
  const opening = openingSteps('api', initial.historical)
  const buy = actionSignals(initial, outlook(initial)).find(x => x.site === 'fleet')?.shortcut
  assert.deepEqual(initial, snapshot)
  assert.ok(buy)
  assert.deepEqual(buy.action, opening[0])
  const fleet = act(initial, buy.action)
  assert.ok(fleet.ok)
  assert.equal(fleet.game.cash, 458048)
  assert.equal(fleet.game.ap, 2)
  const after = actionSignals(fleet.game, outlook(fleet.game))
  assert.ok(!after.some(x => x.shortcut?.action.type === 'fleet'))
  const tech = after.find(x => x.site === 'research')
  assert.equal(tech?.section, 'tech:bpe')
  assert.ok(tech?.shortcut)
  assert.deepEqual(tech.shortcut.action, opening[1])
  const research = act(fleet.game, tech.shortcut.action)
  assert.ok(research.ok)
  assert.equal(research.game.points, 7)
  assert.equal(research.game.ap, 1)
  assert.deepEqual(initial, snapshot)
})

test('a predicted shortfall takes priority even with zero actions left', () => {
  const s = { ...createGame(), ap: 0, cash: 0 }
  const f = outlook(s)
  assert.ok(f.cashEnd < 0)
  const signals = actionSignals(s, f)
  assert.equal(signals[0].site, 'capital')
  assert.equal(signals[0].warning, true)
  assert.ok(!signals.some(x => x.shortcut))
  assert.ok(signals.some(x => x.target === 'next'))
  assert.deepEqual(actionSignals({ ...s, status: 'won' }, f), [])
})

test('the map links only applied effects to their own dated stories across all quarters', () => {
  const s = createGame()
  for (let turn = 0; turn <= FINAL_TURN; turn++) {
    const game = { ...s, turn }
    const signals = marketSignals(game)
    const events = activeEvents(turn)
    assert.deepEqual(
      signals.map(x => x.section),
      events.map(e => 'story:' + e.id),
    )
    assert.deepEqual(
      signals.map(x => x.title),
      events.map(e => effectText(e, game)),
    )
    assert.ok(signals.every(x => x.target === 'news' && x.site))
    assert.equal(new Set(events.map(e => e.impact)).size, events.length)
  }
  const joined = marketSignals({ ...s, turn: 28 }).filter(x => x.site === 'product')
  assert.equal(joined.length, 2)
  assert.notEqual(joined[0].section, joined[1].section)
})
