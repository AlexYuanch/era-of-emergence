import { entry, type Entry } from './seasons'
import type { Trace } from '../game/save'

// Accept schema-checked traces only. No local company name, model titles, renames,
// client summaries, record timestamps or opponent logs belong on the public board.
export function publicEntry(e: Entry): Entry {
  const { format, seed, historical, expert, expansionAt } = e.trace
  const actions: Trace['actions'] = e.trace.actions
    .filter(a => a.type !== 'rename')
    .map(a => ('name' in a ? { ...a, name: '' } : a))
  return entry({ format, seed, historical, expert, expansionAt, company: 'Player', actions }, e.season)
}
