import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, createGame } from '../src/game/engine'
import { runTrace, newSession, loadText } from '../src/game/save'
import {
  experimentIds,
  experimentSource,
  experimentRP,
  boardFor,
  isSolved,
  firstAttempt,
} from '../src/game/experiments'
import { solveExercise } from './support/exercises'
import type { Action } from '../src/game/types'
import { run } from '../scripts/playbook'

test('每个实验只在公开后解锁，64 个种子均可用独立规则求解，不接受越界、重复、错误操作', () => {
  assert.equal(experimentIds.length, 15)
  assert.equal(new Set(experimentIds).size, 15)
  for (const id of experimentIds) {
    const turn = experimentSource(id).turn
    assert.ok(turn >= 0 && turn <= 38)
    for (let i = 0; i < 64; i++) {
      const seed = (i * 8130763) >>> 0
      const s = { ...createGame('Bench', seed), turn, ap: 0 }
      const board = boardFor(id, seed)
      assert.equal(isSolved(id, board, firstAttempt(id)), false, id)
      const answer = solveExercise(id, seed)
      const action = { type: 'experiment', id, answer } as const
      assert.equal(isSolved(id, board, answer), true, id)
      if (turn > 0) assert.ok(!act({ ...s, turn: turn - 1 }, action).ok)
      for (const invalid of [NaN, -1, 65536, 0.001, Infinity, answer + 0x100000000, firstAttempt(id)]) {
        const result = act(s, { ...action, answer: invalid })
        assert.equal(result.game, s)
        assert.ok(!result.ok)
      }
      const success = act(s, action)
      assert.ok(success.ok)
      const g = success.game
      assert.equal(g.points - s.points, experimentRP)
      assert.equal(g.cash, s.cash)
      assert.equal(g.ap, 0)
      assert.equal(g.experiments.length, 1)
      assert.equal(s.experiments.length, 0)
      assert.ok(!act({ ...g, turn: turn + 1 }, action).ok)
      if (turn > 0)
        assert.ok(
          !act(g, { type: 'experiment', id: 'transformer', answer: solveExercise('transformer', seed) }).ok,
        )
    }
  }
})
test('全季公开操作与实验混合回放，首次通过可撤销，成就记录与点数按步骤恢复', () => {
  const initial = newSession('TestLab')
  const { actions } = run('science')
  const timeline: Action[] = []
  const left = [...experimentIds]
  let t = 0
  for (const action of actions) {
    const id = left[0]
    if (action.type === 'next' && id && experimentSource(id).turn <= t) {
      timeline.push({ type: 'experiment', id, answer: solveExercise(id, initial.game.seed) })
      left.shift()
    }
    timeline.push(action)
    if (action.type === 'next') t++
  }
  assert.equal(left.length, 0)
  const trace = { ...initial.trace, actions: timeline }
  const full = runTrace(trace).game
  assert.equal(full.experiments.length, experimentIds.length)
  assert.equal(full.ledger.length, 39)
  assert.deepEqual(loadText(JSON.stringify(trace)).game, full)
  const first = timeline.findIndex(a => a.type === 'experiment')
  assert.equal(runTrace({ ...trace, actions: timeline.slice(0, first) }).game.experiments.length, 0)
  for (const answer of [0, 65536, 1.1, -1])
    assert.throws(() =>
      loadText(
        JSON.stringify({ ...initial.trace, actions: [{ type: 'experiment', id: 'transformer', answer }] }),
      ),
    )
})
