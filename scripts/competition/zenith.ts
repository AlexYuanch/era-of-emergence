import { act } from '../../src/game/engine'
import { finance } from '../../src/game/business'
import { projectLock, victories } from '../../src/game/ages'
import { newSession } from '../../src/game/save'
import type { Action } from '../../src/game/types'
import { entry } from '../../src/competition/seasons'
import { replay } from '../../src/competition/replay'
import { run } from '../playbook'

// Use the public ecosystem playbook for its training and deployment calendar.
// Keep founder equity, wait for IPO eligibility and schedule all nine projects
// ahead of discretionary research and marketing. All moves go through act().
export function zenithStrategy() {
  const session = newSession('Zenith', 20170612, false, true)
  const calendar = replay(entry({ ...session.trace, actions: run('ecosystem').actions }))
  let g = session.game
  const research: Action[] = []
  function take(action: Action) {
    const step = act(g, action)
    if (!step.ok) throw Error('Zenith ' + g.turn + ' ' + step.message)
    session.trace.actions.push(action)
    g = step.game
  }
  for (const frame of calendar.frames) {
    for (const a of frame.commands) {
      if (a.type === 'charter' || a.type === 'choice') take(a)
    }
    for (const a of frame.commands) {
      if (a.type === 'capital' && a.order.type === 'raise' && ['ipo', 'follow'].includes(a.order.id)) continue
      if (['project', 'charter', 'choice', 'campaign', 'focus'].includes(a.type)) continue
      if (a.type === 'research') research.push(a)
      else take(a)
    }
    if (g.ap && finance(g).offers.some(o => o.id === 'ipo' && !o.reason))
      take({ type: 'capital', order: { type: 'raise', id: 'ipo' } })
    for (const path of ['ecosystem', 'commerce', 'science'] as const) {
      if (!projectLock(g, path)) {
        take({ type: 'project', path, site: 0 })
        break
      }
    }
    while (g.ap && research.length) take(research.shift()!)
    if (g.ap && frame.commands.some(a => a.type === 'campaign')) take({ type: 'campaign' })
    for (const a of frame.commands) if (a.type === 'focus') take(a)
    take({ type: 'next' })
  }
  if (g.status !== 'won' || victories(g, g.ledger.at(-1)!.value).length !== 4)
    throw Error('Zenith did not complete all four tracks')
  return session.trace
}
