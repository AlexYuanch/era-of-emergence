import { history } from '../history'
import { tr } from '../i18n'
import type { Game } from './types'

/** Toy problems attached to real papers. These numbers are teaching examples,
 * independent of model quality, hardware performance and real licensing decisions. */
export const experimentIds = [
  'transformer',
  'gpipe',
  'zero',
  'dpr',
  'switch',
  'data-dedup',
  'flashattention',
  'speculative',
  'gqa',
  'pagedattention',
  'deepseekmath',
  'prompt-cache',
  'nsa',
  'common-pile',
  'engram-memory',
] as const
export type ExperimentId = (typeof experimentIds)[number]
export const experimentRP = 4
const sources = new Map(history.map(e => [e.id, e]))
export const experimentSource = (id: ExperimentId) => sources.get(id)!
export function isExperiment(id: string): id is ExperimentId {
  return experimentIds.some(key => key === id)
}

type Tile = { label: string; value: number; tag?: string }
export type Board =
  | { kind: 'grid'; columns: number; weights: number[]; rows: string[]; keys: string[] }
  | { kind: 'pair'; source: string[]; draft: string[] }
  | { kind: 'cards'; tiles: Tile[]; target?: string }
  | {
      kind: 'budget'
      options: string[]
      values: number[][]
      limits: [number, number]
      units: [string, string]
      groups: number[]
    }

export function bit(value: number, i: number) {
  return !!(value & (1 << i))
}
export function indexes(mask: number, n: number) {
  return Array.from({ length: n }, (_, i) => i).filter(i => bit(mask, i))
}
function permutation(seed: number) {
  let v = seed >>> 0
  return <T>(list: T[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      v = (Math.imul(v, 1664525) + 1013904223) >>> 0
      const j = Math.floor((v / 4294967296) * (i + 1))
      const tmp = list[i]
      list[i] = list[j]
      list[j] = tmp
    }
    return list
  }
}

/** The source and the company seed select the same exercise on every replay. */
export function boardFor(id: ExperimentId, seed: number): Board {
  const shuffle = permutation((seed + Math.imul(experimentIds.indexOf(id) + 1, 0x9e3779b9)) >>> 0)
  const labels = ['A', 'B', 'C', 'D', 'E', 'F']
  switch (id) {
    case 'transformer': {
      const tokens = ['T1', 'T2', 'T3', 'T4']
      return { kind: 'grid', columns: 4, weights: Array(16).fill(1), rows: tokens, keys: tokens }
    }
    case 'gpipe': {
      // Four forward stages. At m micro-batches the fill/drain overhead is 3 / (m + 3).
      const groups = [1, 2, 4, 8]
      return {
        kind: 'budget',
        options: groups.map(String),
        groups,
        values: groups.map(m => [Math.round(300 / (m + 3)), m]),
        limits: [45, 6],
        units: ['%', '×'],
      }
    }
    case 'zero': {
      // 4 data-parallel replicas. State comprises 12 GB optimizer, 2 GB gradients, 2 GB weights.
      const groups = [0, 1, 2, 3]
      return {
        kind: 'budget',
        options: ['DP', 'Z1', 'Z2', 'Z3'],
        groups,
        values: groups.map(stage => [[12, 2, 2].reduce((n, v, i) => n + (i < stage ? v / 4 : v), 0), stage]),
        limits: [6, 2],
        units: ['GB', ''],
      }
    }
    case 'dpr': {
      const vec = shuffle([
        [3, 1],
        [2, 5],
        [1, 2],
        [4, 2],
        [3, 2],
        [2, 0],
      ])
      return {
        kind: 'cards',
        target: 'Q = (2, 1)',
        tiles: vec.map(([a, b], i) => ({
          label: labels[i],
          value: 2 * a + b,
          tag: '(' + a + ', ' + b + ')',
        })),
      }
    }
    case 'switch': {
      const weights = [0, 1, 2, 3].flatMap(() => shuffle([0.15, 0.25, 0.6]))
      return { kind: 'grid', weights, columns: 3, rows: ['T1', 'T2', 'T3', 'T4'], keys: ['E1', 'E2', 'E3'] }
    }
    case 'data-dedup': {
      const ids = shuffle([1, 2, 1, 3, 4, 2])
      return {
        kind: 'cards',
        target: 'D',
        tiles: ids.map((v, i) => ({ label: labels[i], value: v, tag: labels[v - 1] })),
      }
    }
    case 'flashattention': {
      // A simplified pass over 16 rows. Reserve space for Q, K, V and output rows.
      const groups = [1, 2, 4, 8]
      return {
        kind: 'budget',
        options: groups.map(String),
        groups,
        values: groups.map(m => [4 * m, 16 / m]),
        limits: [16, 5],
        units: ['', '×'],
      }
    }
    case 'speculative':
    case 'prompt-cache': {
      const draft = shuffle(['A', 'B', 'C', 'D', 'E', 'F'])
      const source = draft.slice()
      const mismatch = shuffle([1, 2, 3, 4])[0]
      source[mismatch] = 'Z'
      return { kind: 'pair', source, draft }
    }
    case 'gqa': {
      const groups = [8, 4, 2, 1]
      return {
        kind: 'budget',
        options: groups.map(String),
        groups,
        values: groups.map(k => [k * 2, 8 / k]),
        limits: [5, 4],
        units: ['GB', ''],
      }
    }
    case 'pagedattention': {
      const groups = [1, 2, 4, 8]
      const lengths = [3, 5, 9]
      return {
        kind: 'budget',
        options: groups.map(String),
        groups,
        values: groups.map(size => {
          const pages = lengths.reduce((n, v) => n + Math.ceil(v / size), 0)
          return [pages * size - 17, pages]
        }),
        limits: [4, 10],
        units: ['', ''],
      }
    }
    case 'deepseekmath':
    case 'nsa': {
      const nums = shuffle(id === 'nsa' ? [5, 12, 20, 46, 7, 10] : [1, 3, 5, 6, 8, 7])
      return { kind: 'cards', tiles: nums.map((value, i) => ({ value, label: labels[i] })) }
    }
    case 'common-pile': {
      const records = shuffle([
        ['PD', 1],
        ['CC0', 1],
        ['CC BY', 1],
        ['?', 0],
        ['Private', 0],
        ['Pending', 0],
      ] as [string, number][])
      return {
        kind: 'cards',
        target: 'PD · CC0 · CC BY',
        tiles: records.map(([tag, value], i) => ({ label: labels[i], tag, value })),
      }
    }
    case 'engram-memory': {
      const sequence = shuffle(['A', 'B', 'C', 'D', 'E'])
      const [a, b, c, d, e] = sequence
      const suffixes = [d + e, c + d + e]
      const entries = shuffle([d + e, c + d + e, c + d, e + d, a + b, b + d + e])
      return {
        kind: 'cards',
        target: sequence.join(' '),
        tiles: entries.map((key, i) => ({
          label: labels[i],
          tag: key,
          value: Number(suffixes.includes(key)),
        })),
      }
    }
  }
}

export const firstAttempt = (id: ExperimentId) => (id === 'transformer' ? 65535 : 0)

/** Validation is authoritative here. A save submits only a choice / bitmask, never its reward. */
export function isSolved(id: ExperimentId, b: Board, answer: number) {
  if (!Number.isSafeInteger(answer) || answer < 0) return false
  if (b.kind === 'budget')
    return answer < b.options.length && b.values[answer].every((v, i) => v <= b.limits[i])
  if (b.kind === 'grid') {
    if (answer >= 1 << b.weights.length) return false
    return b.weights.every((v, i) => {
      const row = Math.floor(i / b.columns)
      const required =
        id === 'transformer'
          ? i % b.columns <= row
          : v === Math.max(...b.weights.slice(row * b.columns, (row + 1) * b.columns))
      return bit(answer, i) === required
    })
  }
  if (b.kind === 'pair') {
    const miss = b.source.findIndex((v, i) => v !== b.draft[i])
    return answer === (1 << (miss === -1 ? b.source.length : miss)) - 1
  }
  if (answer >= 1 << b.tiles.length) return false
  const picked = indexes(answer, b.tiles.length).map(i => b.tiles[i].value)
  const all = b.tiles.map(c => c.value)
  if (id === 'data-dedup') return picked.length === 3 && new Set(picked).size === 3 && !picked.includes(4)
  const threshold =
    id === 'deepseekmath'
      ? all.reduce((sum, x) => sum + x, 0) / all.length
      : id === 'nsa' || id === 'dpr'
        ? all.slice().sort((a, c) => c - a)[2]
        : 0
  return all.every((v, i) => bit(answer, i) === v > threshold)
}
export function experimentLock(s: Game, id: ExperimentId, answer: number) {
  if (s.status !== 'playing') return tr('本局已结束', 'Game over')
  if (!isExperiment(id) || experimentSource(id).turn > s.turn) return tr('尚未公开', 'Not yet released')
  if (s.experiments.some(x => x.id === id)) return tr('已完成实验', 'Experiment complete')
  if (s.experiments.some(x => x.turn === s.turn))
    return tr('本季已领，下季可再领', 'Next award available next quarter')
  if (!isSolved(id, boardFor(id, s.seed), answer)) return tr('调整实验参数', 'Adjust the setup')
  return ''
}
