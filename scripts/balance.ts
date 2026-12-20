import { run, type Strategy } from './playbook'
import { finance } from '../src/game/business'
import { victories } from '../src/game/ages'
import { when, short, pct, yuan } from '../src/game/format'

const choice = process.argv[2] as Strategy | undefined
const seed = Number(process.argv[3] ?? 20170612)
const all: Strategy[] = ['idle', 'stale', 'value', 'science', 'ecosystem', 'commerce']
if (choice && !all.includes(choice)) throw new Error('Unknown strategy. Choose ' + all.join(', ') + '.')
if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
  throw new Error('Use a whole seed between 0 and 4294967295.')
for (const key of choice ? [choice] : all) {
  for (const expert of [false, true]) {
    const s = run(key, seed, expert).game
    const value = finance(s).value
    if (choice)
      console.table(
        s.ledger.map(l => ({
          date: when(l.turn),
          cash: yuan(l.cash),
          income: yuan(l.income),
          pnl: yuan(l.profit),
          tech: l.tech,
          staff: l.team,
          cards: l.gpu,
          q: l.quality,
          users: short(l.users),
          trust: l.trust,
          value: yuan(l.value),
          founder: pct(l.founder),
        })),
      )
    console.log(
      key,
      expert ? '市场' : '标准',
      when(s.turn),
      s.status,
      yuan(value),
      victories(s, value),
      s.stages,
    )
  }
}
