// N E S W. A cell exposes two ports. Rotation is the only permitted edit.
const ports = [1, 2, 4, 8]
const opposite = [4, 8, 1, 2]
const rotate = (mask: number, steps: number) => ((mask << steps) | (mask >> (4 - steps))) & 15

function neighbor(i: number, dir: number, n: number) {
  if (dir === 0) return i < n ? -1 : i - n
  if (dir === 1) return i % n === n - 1 ? -1 : i + 1
  if (dir === 2) return i >= n * (n - 1) ? -1 : i + n
  return i % n === 0 ? -1 : i - 1
}

export function routingBoard(seed: number, turn: number) {
  const n = turn < 19 ? 3 : 4
  let state = (seed ^ Math.imul(turn + 1, 0x9e3779b1)) >>> 0
  function pick(limit: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * limit)
  }
  // Grow a guaranteed route, then scramble it and give unused tiles plausible connectors.
  const route = [0]
  function extend(i: number): boolean {
    if (i === n * n - 1) return route.length >= n * 2 + 1
    const dirs = [0, 1, 2, 3]
    while (dirs.length) {
      const j = neighbor(i, dirs.splice(pick(dirs.length), 1)[0], n)
      if (j < 0 || route.includes(j)) continue
      route.push(j)
      if (extend(j)) return true
      route.pop()
    }
    return false
  }
  extend(0)
  const cells = Array.from({ length: n * n }, () => rotate(pick(2) ? 3 : 5, pick(4)))
  for (const [k, i] of route.entries()) {
    const dir = (j: number) => ports[[-n, 1, n, -1].indexOf(j - i)]
    const incoming = k === 0 ? 8 : dir(route[k - 1])
    const outgoing = k === route.length - 1 ? 2 : dir(route[k + 1])
    cells[i] = rotate(incoming | outgoing, pick(4))
  }
  // Never present a pre-solved board.
  if (cells[0] & 8) cells[0] = rotate(cells[0], cells[0] === 12 ? 2 : 1)
  return { n, cells }
}

export function traceRoute(board: ReturnType<typeof routingBoard>, turns: string) {
  if (turns.length !== board.cells.length || /[^0-3]/.test(turns)) return null
  const cells = board.cells.map((m, i) => rotate(m, Number(turns[i])))
  const path: number[] = []
  let index = 0,
    incoming = 8
  while (index >= 0 && !path.includes(index) && cells[index] & incoming) {
    path.push(index)
    const dir = ports.indexOf(cells[index] ^ incoming)
    if (dir === 1 && index === cells.length - 1) return { path, cells, solved: true }
    index = neighbor(index, dir, board.n)
    incoming = opposite[dir]
  }
  return { path, cells, solved: false }
}
