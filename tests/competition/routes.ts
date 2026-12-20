import type { Action } from '../../src/game/types'
import { act } from '../../src/game/engine'
import {
  entry,
  restriction,
  seasonInfo,
  startSeason,
  weeklyRule,
  type Season,
} from '../../src/competition/seasons'
import { replay } from '../../src/competition/replay'

// Reference solutions. These are test drivers only, never loaded by the player UI.
export function solve(id: Season) {
  const { end } = seasonInfo(id)
  const session = startSeason(id, 'Nova')
  let g = session.game
  function issue(a: Action) {
    const reason = restriction(id, g, a)
    if (reason) throw Error(reason)
    const r = act(g, a)
    if (!r.ok) throw Error(g.turn + ' ' + JSON.stringify(a) + ' ' + r.message)
    g = r.game
    session.trace.actions.push(a)
  }
  const fleet = (gpu: string, count: number, cloud = false) =>
    issue({ type: 'fleet', fleet: { gpu, count, ram: 64, cloud } })
  const train = (params: number, tokens: number, context = 2048, moe = false) =>
    issue({
      type: 'train',
      name: '',
      plan: {
        route: moe ? 'moe' : 'dense',
        data: g.turn ? 'curated' : 'web',
        context,
        parallel: g.turn ? 'zero' : 'dp',
        params,
        tokens,
      },
    })
  const live = (channel: 'open' | 'api' = 'api') =>
    issue({ type: 'deploy', id: g.models.length, pricing: 0.65, channel })
  const sales = () => {
    issue({ type: 'focus', focus: 'sales' })
    issue({ type: 'campaign' })
  }
  for (; g.turn <= end && g.status === 'playing';) {
    const t = g.turn
    if (g.age.index && !g.age.charter) issue({ type: 'charter', charter: 'community' })
    if (g.decision) issue({ type: 'choice', option: g.decision.choices.findIndex(x => !x.effort) })
    if (id.startsWith('week-')) {
      const rule = weeklyRule(id)
      if (t === 0) {
        fleet('1080ti', rule === 'small' ? 2 : 4, rule === 'rent')
        issue({ type: 'research', id: 'bpe' })
        issue({
          type: 'train',
          name: '',
          plan: {
            route: 'dense',
            params: 0.16,
            tokens: 3.2,
            context: 512,
            parallel: 'dp',
            data: 'curated',
            source: 'licensed',
          },
        })
      } else {
        if (t === 1) live(rule === 'open' ? 'open' : 'api')
        sales()
      }
    } else {
      if (t === 0) {
        fleet('1080ti', 4)
        issue({ type: 'research', id: 'bpe' })
        train(0.35, 7, 512)
      }
      if (t === 1) live()
      if (t === 11) {
        fleet('v100', 512)
        issue({ type: 'facility', facility: { center: 1, storage: 1 } })
        train(100, 500, 512)
        issue({ type: 'focus', focus: 'systems' })
        issue({ type: 'allocation', value: 1 })
      }
      if (t === 19) {
        issue({ type: 'research', id: 'rlhf' })
        issue({ type: 'research', id: 'scale' })
        train(12, 240)
      }
      if (t === 20) {
        live()
        issue({ type: 'staff', team: 60 })
      }
      if (t === 21) fleet('a100', 1024)
      if (t >= 20 && t <= 22) sales()
      if (t === 23) {
        fleet('ascend-910', 1024)
        issue({ type: 'facility', facility: { center: 2, storage: 2 } })
        train(70, 1400, 4096)
        issue({ type: 'focus', focus: 'systems' })
      }
      if (t === 25) live()
      if (t >= 27 && t <= 30) {
        if (t > 27) live('open')
        if (t < 30) train(20 + (t - 27) * 5, 400 + (t - 27) * 100, 4096)
        sales()
      }
      if (t === 31) train(45, 580, 8192, true)
      if (t === 32) live()
    }
    issue({ type: 'next' })
  }
  return replay(entry(session.trace, id))
}
