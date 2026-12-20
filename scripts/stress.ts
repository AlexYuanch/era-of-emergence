import assert from 'node:assert/strict'
import { run, type Strategy } from './playbook'
import { moneyRound } from '../src/game/format'
import { finance } from '../src/game/business'
import { victories } from '../src/game/ages'
import { newSession, loadText } from '../src/game/save'

const seeds = [...Array.from({ length: 77 }, (_, i) => (i * 5762593) >>> 0), 20170612, 4294967295, 42]
const strategies: Strategy[] = ['idle', 'stale', 'value', 'science', 'ecosystem', 'commerce']
const report = []
for (const historical of [true, false])
  for (const strategy of strategies)
    for (const expert of [false, true]) {
      const status = { won: 0, survived: 0, bankrupt: 0, playing: 0 }
      const successes = { value: 0, science: 0, commerce: 0, ecosystem: 0 }
      const values: number[] = []
      for (const [i, seed] of seeds.entries()) {
        const starting = newSession(undefined, seed, expert, historical)
        const { game: g, actions } = run(strategy, seed, expert, i % 2 === 0 ? 0 : 1, historical)
        const label = (historical ? 'historical / ' : 'pioneer / ') + strategy + ' / ' + seed + ' / ' + expert
        let cash = 500000
        for (const l of g.ledger) {
          assert.equal(moneyRound(cash + l.profit + l.capitalFlow), l.cash, label)
          assert.ok(
            l.expenses >= 0 && l.founder > 0 && l.founder <= 1 && l.trust >= 0 && l.trust <= 100,
            label,
          )
          assert.ok(
            Object.values(l).every(v => typeof v !== 'number' || Number.isFinite(v)),
            label,
          )
          cash = l.cash
        }
        status[g.status]++
        const value = finance(g).value
        values.push(value)
        for (const route of victories(g, value)) successes[route]++
        assert.notEqual(g.status, 'playing', label)
        if (i % 10 === 0) {
          const saved = JSON.stringify({ ...starting.trace, actions })
          assert.deepEqual(loadText(saved).game, g, label)
        }
      }
      if (strategy === 'idle') assert.equal(status.bankrupt, seeds.length)
      if (strategy === 'stale') assert.equal(status.survived, seeds.length)
      if (strategy !== 'idle' && strategy !== 'stale') assert.ok(successes[strategy] > 0)
      const median = values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
      report.push({ historical, strategy, expert, ...status, ...successes, median })
    }
console.table(report)
console.log(
  'Simulated ' +
    seeds.length * report.length +
    ' campaigns. Results describe the fixed policies in playbook.ts, not player win rates.',
)
