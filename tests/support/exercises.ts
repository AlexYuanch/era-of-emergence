import { boardFor, type ExperimentId } from '../../src/game/experiments'

// Separate oracle used by both the browser (click sequence) and the replay tests.
export function exerciseSteps(id: ExperimentId, seed: number) {
  const b = boardFor(id, seed)
  if (b.kind === 'grid') {
    if (id === 'transformer') return [1, 2, 3, 6, 7, 11]
    return b.weights.flatMap((v, i) => (v === 0.6 ? [i] : []))
  }
  if (b.kind === 'budget') {
    const expected: Partial<Record<ExperimentId, string>> = {
      gpipe: '4',
      zero: 'Z2',
      flashattention: '4',
      gqa: '2',
      pagedattention: '2',
    }
    return [b.options.indexOf(expected[id]!)]
  }
  if (b.kind === 'pair') {
    const steps = []
    for (let i = 0; i < b.source.length && b.source[i] === b.draft[i]; i++) steps.push(i)
    return steps
  }
  const chosen: string[] = []
  return b.tiles.flatMap((tile, i) => {
    const k = tile.tag ?? ''
    if (id === 'data-dedup') {
      if (k === 'D' || chosen.includes(k)) return []
      chosen.push(k)
      return [i]
    }
    if (id === 'common-pile') return ['CC0', 'CC BY', 'PD'].includes(k) ? [i] : []
    if (id === 'engram-memory') return b.target!.replaceAll(' ', '').endsWith(k) ? [i] : []
    if (id === 'dpr') return ['(2, 5)', '(4, 2)'].includes(k) ? [i] : []
    if (id === 'nsa') return tile.value >= 20 ? [i] : []
    if (id === 'deepseekmath') return tile.value >= 6 ? [i] : []
    throw new Error('Unknown experiment ' + id)
  })
}
export function solveExercise(id: ExperimentId, seed: number) {
  const steps = exerciseSteps(id, seed)
  if (boardFor(id, seed).kind === 'budget') return steps[0]
  return steps.reduce((answer, i) => answer ^ (1 << i), id === 'transformer' ? 65535 : 0)
}
