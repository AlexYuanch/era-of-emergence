import { tr } from '../i18n'
import { comma, short, yuan } from '../game/format'
import type { Run } from './replay'
import { RULES, type Season } from './seasons'

export const boards = [
  'score',
  'value',
  'quality',
  'users',
  'efficiency',
  'cost',
  'speed',
  'open',
  'chapters',
  'weekly',
] as const
export type Board = (typeof boards)[number]
export function boardInfo(b: Board) {
  const [title, unit] = {
    score: [
      tr('综合成就', 'Overall'),
      tr(
        '胜利、能力、推理、用户、估值、开放、信任与技术',
        'Victories, capability, reasoning, users, value, open models, trust and tech',
      ),
    ],
    value: [tr('公司估值', 'Valuation'), tr('末季估值', 'Closing valuation')],
    quality: [tr('模型能力', 'Capability'), tr('最高综合能力', 'Best capability')],
    users: [tr('活跃用户', 'Active users'), tr('末季活跃用户', 'Closing active users')],
    efficiency: [
      tr('算力效率', 'Compute efficiency'),
      tr('累计用户人季 / PFLOPS·季', 'User-quarters per PFLOPS-quarter'),
    ],
    cost: [
      tr('研发成本', 'R&D cost'),
      tr('新模型达标后的累计训练支出，越低越好', 'Total training spend for a qualifying run, lower wins'),
    ],
    speed: [
      tr('技术突破', 'Breakthrough'),
      tr('新模型首次达标用时，越短越好', 'Quarters to the first qualifying new model, lower wins'),
    ],
    open: [tr('开源生态', 'Open ecosystem'), tr('累计开放用户人季', 'Open user-quarters')],
    chapters: [
      tr('历史挑战', 'Historical'),
      tr('每颗星 20,000 分，加综合成绩', '20,000 per star plus overall score'),
    ],
    weekly: [tr('每周挑战', 'Weekly'), tr('同一周、同种子、同限制', 'Same week, seed and restrictions')],
  }[b]
  return { title, unit, lower: b === 'cost' || b === 'speed' }
}
export function boardValue(b: Board, value: number) {
  if (b === 'value' || b === 'cost') return yuan(value)
  if (b === 'score' || b === 'weekly' || b === 'chapters') return comma(value)
  return b === 'speed' ? value + tr(' 季', ' q') : short(value)
}
export interface Division {
  rules: string
  season: Season
  expert: boolean
  historical: boolean
}
export interface Card extends Division {
  id: string
  player: string
  name: string
  time: number
  seed: number
  stars: number
  turns: number
  scores: Record<Board, number | null>
  ranked: boolean
}
export function target(season: Season) {
  if (season.startsWith('week-')) return 15
  const targets: Record<string, number> = {
    career: 70,
    attention: 20,
    scale: 55,
    chat: 70,
    embargo: 82,
    open: 75,
    reason: 88,
  }
  return targets[season]
}
export function scoreCard(r: Run, id: string, time: number, player: string): Card {
  const { season, trace } = r.entry
  const frames = r.frames.slice(r.start)
  const last = frames.at(-1)
  const sum = (key: 'users' | 'compute') => frames.reduce((s, f) => s + f[key], 0)
  const breakthrough = frames.findIndex(f =>
    f.models.some(m => m.turn >= r.start && m.quality >= target(season)),
  )
  const weekly = season.startsWith('week-')
  return {
    rules: r.entry.rules,
    season,
    expert: trace.expert,
    historical: !!trace.historical,
    id,
    time,
    player,
    name: r.session.game.name,
    seed: trace.seed,
    stars: r.stars,
    turns: frames.length,
    ranked: r.ranked,
    scores: {
      score: r.score,
      value: last?.value ?? null,
      quality: last?.quality || null,
      users: last?.users ?? null,
      efficiency: sum('compute') ? Math.round((sum('users') * 100000) / sum('compute')) / 100 : null,
      cost: breakthrough >= 0 && last && last.rd > 0 ? last.rd : null,
      speed: breakthrough >= 0 ? breakthrough + 1 : null,
      open: last?.openUsers || null,
      chapters: !weekly && season !== 'career' ? r.score : null,
      weekly: weekly ? r.score : null,
    },
  }
}
export function inDivision(a: Division, b: Division) {
  return (
    a.rules === b.rules && a.season === b.season && a.expert === b.expert && a.historical === b.historical
  )
}
export const standard: Division = { rules: RULES, season: 'career', expert: false, historical: true }
export type Ranked = Card & { points: number; rank: number; delta: number | null }
export function rank(cards: Card[], b: Board, division: Division, onePerPlayer = false): Ranked[] {
  const sign = boardInfo(b).lower ? 1 : -1
  const matches = cards
    .filter(c => c.ranked && inDivision(c, division) && c.scores[b] !== null)
    .sort((a, z) => z.time - a.time || z.id.localeCompare(a.id))
  function order(rows: Card[]) {
    const sorted = rows
      .map(c => ({ ...c, points: c.scores[b]! }))
      .sort((a, z) => sign * (a.points - z.points) || a.time - z.time || a.id.localeCompare(z.id))
    const seen = new Set<string>()
    let place = 0
    return sorted
      .filter(c => {
        if (onePerPlayer && seen.has(c.player)) return false
        seen.add(c.player)
        return true
      })
      .map((c, i, all) => {
        if (!i || c.points !== all[i - 1].points) place = i + 1
        return { ...c, rank: place }
      })
  }
  const key = (c: Card) => (onePerPlayer ? c.player : c.id)
  const prev = new Map(order(matches.slice(1)).map(c => [key(c), c.rank]))
  return order(matches).map(c => {
    const old = prev.get(key(c))
    return { ...c, delta: old === undefined ? null : old - c.rank }
  })
}
