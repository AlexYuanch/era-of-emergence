/** Independent solver for the visible board. Does not use the generator's path or seed. */
export function connect(cells: number[]) {
  const n = Math.sqrt(cells.length)
  const draft = cells.map(() => 0)
  const seen = new Set<number>()
  function walk(index: number, incoming: number): boolean {
    if (index < 0 || index >= cells.length || seen.has(index)) return false
    seen.add(index)
    for (let i = 0; i < 4; i++) {
      const ports = ((cells[index] << i) | (cells[index] >> (4 - i))) & 15
      if (!(ports & incoming)) continue
      draft[index] = i
      const out = ports - incoming
      if (out === 2 && index === cells.length - 1) return true
      if ((out === 2 && index % n === n - 1) || (out === 8 && index % n === 0)) continue
      const offset = out === 1 ? -n : out === 4 ? n : out === 2 ? 1 : -1
      const opposite = out === 1 ? 4 : out === 4 ? 1 : out === 2 ? 8 : 2
      if (walk(index + offset, opposite)) return true
    }
    draft[index] = 0
    seen.delete(index)
    return false
  }
  if (!walk(0, 8)) throw new Error('Unsolvable board ' + cells.join(','))
  return draft.join('')
}
