import { getLocale, tr } from '../i18n'
import { localizeEvent } from '../i18n/history'
import { history } from '../history'
import { marketMarks, valuationMarks } from '../finance'
import { actorName, alias, competitors, frontier, marketSize } from '../game/world'
import { cap, decimal, short, yuan } from '../game/format'
import { ACCELERATORS, TECHS, evaluate, serve, quote, type Lab, type Plan } from '../lab'
import type { Frame } from './replay'

export const metrics = [
  'quality',
  'value',
  'reasoning',
  'compute',
  'users',
  'open',
  'perMillion',
  'lead',
] as const
export type Metric = (typeof metrics)[number]
export function metricName(k: Metric) {
  return {
    quality: tr('模型能力', 'Capability'),
    value: tr('公司估值', 'Valuation'),
    reasoning: tr('推理能力', 'Reasoning'),
    compute: tr('峰值算力', 'Peak compute'),
    users: tr('活跃用户', 'Active users'),
    open: tr('开放模型', 'Open releases'),
    perMillion: tr('推理成本', 'Serving cost'),
    lead: tr('技术领先度', 'Frontier gap'),
  }[k]
}
export function metricValue(k: Metric, n: number | null) {
  if (n === null) return '—'
  if (k === 'value') return yuan(n)
  if (k === 'perMillion') return '¥' + n.toFixed(n < 1 ? 3 : 2) + '/M'
  if (k === 'compute') return short(n) + ' TF'
  return (k === 'lead' && n > 0 ? '+' : '') + short(n)
}
type Source = { title: string; date: string; url: string }
// These are dated public events, separate from the simulated numerical series.
export function milestones(actor: string) {
  const rows = history
    .filter(h => h.actor === actor && !h.simulated && (h.kind === 'model' || h.kind === 'research'))
    .map(h => ({ title: alias(localizeEvent(h).title), date: h.date, url: h.url, turn: h.turn }))
  const extra = additional.find(a => a.actor === actor)
  if (extra && !rows.some(r => r.url === extra.url))
    rows.push({ title: extra.family, date: extra.date, url: extra.url, turn: extra.turn })
  return rows.sort((a, b) => a.date.localeCompare(b.date))
}
export type Company = {
  key: string
  name: string
  family: string
  values: Record<Metric, number | null>
  source?: Source
  mark?: Source & {
    kind: 'official' | 'reported' | 'estimate' | 'simulated'
    usdBillions: number
    conditionalShares: boolean
  }
}
export function player(f: Frame): Company {
  const { quality, value, reasoning, users, open, compute, perMillion } = f
  return {
    key: 'me',
    name: f.name,
    family: f.models.at(-1)?.name ?? '—',
    values: {
      quality,
      value,
      reasoning,
      users,
      open,
      compute,
      perMillion,
      lead: decimal(quality - frontier(f.turn)),
    },
  }
}

// Admission is by an attributable public milestone, not a guessed incorporation date.
const additional = [
  {
    actor: 'Baidu',
    label: () => tr('度百', 'Baiud'),
    family: 'ENRIE',
    date: '2019-04-19',
    turn: 8,
    url: 'https://arxiv.org/abs/1904.09223',
  },
  {
    actor: 'Microsoft',
    label: () => actorName('Microsoft', 10),
    family: 'ZeRO',
    date: '2019-10-04',
    turn: 10,
    url: 'https://arxiv.org/abs/1910.02054',
  },
  {
    actor: 'xAI',
    label: () => 'xIA',
    family: 'Gork',
    date: '2023-11-03',
    turn: 26,
    url: 'https://x.ai/news/grok',
  },
]
function source(actor: string, t: number) {
  const x = history.findLast(h => h.actor === actor && !h.simulated && h.turn <= t)
  if (x) return { title: alias(localizeEvent(x).title), date: x.date, url: x.url }
  const extra = additional.find(a => a.actor === actor)
  if (extra) return { title: extra.family, date: extra.date, url: extra.url }
  const mark = valuationMarks.find(m => m.actor === actor && m.turn <= t)
  if (mark) return { title: mark.label, date: mark.date, url: mark.url }
}
function valuation(actor: string, t: number, expert: boolean): Company['mark'] {
  const mark =
    (expert && marketMarks.find(m => m.actor === actor && m.turn <= t)) ||
    valuationMarks.findLast(m => m.actor === actor && m.turn <= t)
  if (!mark) return
  // Dealroom estimates and the 2023 midpoint are derived, even if the source
  // itself is a report. Preserve the actual career benchmark and its data URL.
  const derived = mark.actor === 'OpenAI' && ['2019-03', '2021-01', '2023-04-28'].includes(mark.date)
  return {
    title: mark.label,
    date: mark.date,
    url: mark.url,
    usdBillions: mark.usdBillions,
    conditionalShares: mark.actor === 'Anthropic' && mark.turn === 38,
    kind: mark.turn === 0 ? 'simulated' : derived ? 'estimate' : mark.kind,
  }
}

// A separate, explicitly simulated reference lab prices inference on the same
// hardware catalog and transformer kernels as the player. It never feeds the economy.
function reference(t: number, ability: number, open: number, activity: number) {
  const gpu = ACCELERATORS.filter(c => c.turn <= t && !c.cloudOnly && (!c.family || c.family === 'GPU')).sort(
    (a, b) => b.tf - a.tf,
  )[0]
  const level = cap(ability / Math.max(1, frontier(t)), 0, 1.05)
  const lab: Lab = {
    gpu: gpu.id,
    ram: 128,
    count: 2 ** Math.round(cap(3 + t * 0.36 + Math.log2(level + 0.1) * 4, 1, 18)),
    turn: t,
    tech: TECHS.filter(x => x.turn <= t && x.turn <= t - Math.max(0, 1 - level) * 14).map(x => x.id),
  }
  const params = decimal(Math.max(0.08, 2 ** ((ability - 30) / 8)), 3)
  const plan: Plan = {
    params,
    route: lab.tech.includes('moe') && t >= 26 ? 'moe' : 'dense',
    parallel: 'shard',
    tokens: params * 16,
    context: lab.tech.includes('rope') ? 8192 : 1024,
    data: 'curated',
  }
  const model = evaluate(lab, plan)
  const serving = serve(lab, model)
  return {
    quality: ability,
    reasoning: decimal(
      cap(ability * (0.76 + (lab.tech.includes('cot') ? 0.09 : 0) + (lab.tech.includes('grpo') ? 0.13 : 0))),
    ),
    compute: gpu.tf * lab.count,
    open,
    lead: decimal(ability - frontier(t)),
    users: Math.round(
      marketSize(t) * (0.03 + 0.007 * Math.min(6, activity) + 0.004 * Math.min(5, open)) * level ** 3,
    ),
    perMillion: serving.ok && serving.capacity > 0 ? (quote(lab).fullPower * 1e6) / serving.capacity : null,
  }
}
const cache = new Map<string, Company[]>()
export function historical(t: number, expert = false) {
  const key = [getLocale(), t, expert].join('-')
  const known = cache.get(key)
  if (known) return known
  const base: Company[] = competitors(t, expert).map(r => {
    const activity = r.records.filter(x => x.turn >= t - 2 && !x.topic).length
    const open = r.records.filter(x => x.kind === 'model' && x.impact === 'open').length
    return {
      key: r.actor,
      name: r.name,
      family: r.family,
      source: source(r.actor, t),
      mark: valuation(r.actor, t, expert),
      values: { ...reference(t, r.capability, open, activity), value: r.value || null },
    }
  })
  for (const a of additional) {
    if (t < a.turn || base.some(b => b.key === a.actor)) continue
    const events = history.filter(x => x.actor === a.actor && x.turn <= t)
    const ability = decimal(
      cap(frontier(t) * 0.88 + Math.min(3, events.length) - Math.max(0, 4 - t + a.turn)),
    )
    base.push({
      key: a.actor,
      name: a.label(),
      family: a.family,
      source: source(a.actor, t),
      values: {
        ...reference(t, ability, 0, events.filter(x => x.turn >= t - 2).length),
        value: null,
        open: null,
      },
    })
  }
  cache.set(key, base)
  return base
}
export function compare(k: Metric, a: number, b: number) {
  return (a - b) * (k === 'perMillion' ? -1 : 1)
}
export function standings(rows: Company[], k: Metric) {
  const ranked = rows.filter(r => r.values[k] != null).sort((a, b) => compare(k, b.values[k]!, a.values[k]!))
  return ranked.map(r => ({ ...r, rank: ranked.findIndex(x => x.values[k] === r.values[k]) + 1 }))
}
export function rivalry(frames: Frame[], actor: string, k: Metric, expert = false) {
  let ahead = 0,
    behind = 0,
    tied = 0,
    first: number | undefined,
    firstPass: number | undefined,
    previous: number | undefined
  const passes: number[] = []
  for (const f of frames) {
    const theirs = historical(f.turn, expert).find(r => r.key === actor)?.values[k]
    const mine = player(f).values[k]
    if (mine == null || theirs == null) {
      previous = undefined
      continue
    }
    const d = compare(k, mine, theirs)
    if (d > 0) {
      ahead++
      first ??= f.turn
      if (previous !== undefined && previous <= 0) {
        firstPass ??= f.turn
        passes.push(f.turn)
      }
    } else if (d < 0) behind++
    else tied++
    previous = d
  }
  return { ahead, behind, tied, first, firstPass, passes }
}
