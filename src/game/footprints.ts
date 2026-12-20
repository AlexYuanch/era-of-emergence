import { type Milestone } from '../history'
import { evidenceFor, relatedTech } from '../history/references'
import { ACCELERATORS } from '../lab'
import { trialEffects } from './trials'
import type { Game } from './types'

export type Footprint = {
  kind: 'experiment' | 'research' | 'trial' | 'hardware' | 'decision' | 'data'
  turn?: number
}

// Derive the player's own record from the current branch. Never count a preview,
// a suspended trial, a related paper, or an unbuilt fleet as an application.
export function footprints(s: Game, event: Milestone): Footprint[] {
  if (event.turn > s.turn) return []
  const id = event.id
  const marks: Footprint[] = []
  const experiment = s.experiments.find(e => e.id === id)
  if (experiment) marks.push({ kind: 'experiment', turn: experiment.turn })
  const tech = relatedTech(id)
  if (tech && s.tech.includes(tech) && evidenceFor(tech)?.url === event.url) marks.push({ kind: 'research' })
  const tried = s.ledger.find(l => l.trial === id)
  if (tried || (s.trial === id && trialEffects(s).active))
    marks.push({ kind: 'trial', turn: tried?.turn ?? s.turn })
  const chip = ACCELERATORS.find(c => c.milestone === id)
  if (chip) {
    const used = s.ledger.find(l => l.device === chip.id && l.gpu > 0)
    if (used || (s.fleet.count > 0 && s.fleet.gpu === chip.id))
      marks.push({ kind: 'hardware', turn: used?.turn ?? s.turn })
  }
  const decision = s.governance.history.find(d => d.source === id)
  if (decision) marks.push({ kind: 'decision', turn: decision.turn })
  const version = s.models.find(m => m.source === id && m.parent === undefined)
  if (version) marks.push({ kind: 'data', turn: version.turn })
  return marks
}
