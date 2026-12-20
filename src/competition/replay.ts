import zenith from './zenith.json'
import { pilotFee } from '../game/opening'
import { tr } from '../i18n'
import { decimal, short, when, yuan } from '../game/format'
import { act } from '../game/engine'
import { loadText, runTrace, type Session, type Trace } from '../game/save'
import type { Action, Game, Ledger, Release } from '../game/types'
import { outlook } from '../game/business'
import { victories } from '../game/ages'
import { ACCELERATORS } from '../lab'
import {
  entry,
  isSeason,
  official,
  prefix,
  restriction,
  RULES,
  seasonInfo,
  startingTrace,
  type Entry,
  type Season,
} from './seasons'

// Step data is derived on replay only. Persistent storage keeps the trace, never balances.
export type Step = {
  action: Action
  message: string
  cash: number
  cashChange: number
  ap: number
  apChange: number
  points: number
  pointsChange: number
  trustChange: number
}
export type Frame = Ledger & {
  name: string
  steps: Step[]
  commands: Action[]
  rd: number
  perMillion: number | null
  reasoning: number
  compute: number
  open: number
  openUsers: number
  serving?: Release
  models: Release[]
  techIds: string[]
  gpuId: string
  victories: number
  score: number
  operatingScore: number
}
export type Goal = { label: string; met: boolean; reading?: string }
export type Run = {
  entry: Entry
  session: Session
  frames: Frame[]
  start: number
  end: number
  goals: Goal[]
  stars: number
  complete: boolean
  score: number
  ranked: boolean
}
export function need(ok: unknown, message = tr('竞技记录无效', 'Invalid match record')): asserts ok {
  if (!ok) throw Error(message)
}
export function sameRules(a: Entry, b: Entry) {
  return (
    a.rules === b.rules &&
    a.season === b.season &&
    a.trace.seed === b.trace.seed &&
    a.trace.expert === b.trace.expert &&
    !!a.trace.historical === !!b.trace.historical &&
    (a.trace.expansionAt ?? 0) === (b.trace.expansionAt ?? 0)
  )
}

function validateStart(id: Season, t: Trace) {
  if (id === 'career') return
  const initial = startingTrace(id, t.company)
  need(
    sameRules(entry(t, id), entry(initial, id)),
    tr('种子、难度或史实规则不一致', 'Seed, difficulty or history mismatch'),
  )
  // Compare normalized command objects so JSON key order never affects verification.
  need(
    sameJSON(t.actions.slice(0, initial.actions.length), initial.actions),
    tr('剧本起点被改动', 'Scenario opening has changed'),
  )
}
export function sameJSON(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(k => Object.hasOwn(b, k) && sameJSON(a[k as keyof typeof a], b[k as keyof typeof b]))
  )
}

export function goalsFor(id: Season, frames: Frame[]): Goal[] {
  if (id === 'career') return []
  const start = seasonInfo(id).start
  const rounds = frames.filter(f => f.turn >= start)
  const last = rounds.at(-1)
  const models = last?.models.filter(m => m.turn >= start) ?? []
  const goal = (zh: string, en: string, met: boolean | undefined, reading?: string) => ({
    label: tr(zh, en),
    met: !!met,
    reading: last ? reading : undefined,
  })
  const users = last && short(last.users)
  const cash = last && yuan(last.cash)
  const cost = last && yuan(last.rd)
  function modelReading(m?: Release) {
    if (!m) return
    const params = m.params < 1 ? decimal(m.params * 1000, 2) + 'M' : m.params + 'B'
    return params + ' · ' + m.tokens + 'B ' + tr('词元', 'tokens')
  }
  switch (id) {
    case 'attention': {
      const qualifies = (m: Release) => m.params >= 0.35 && m.tokens >= 7 && m.route === 'dense'
      const trained = models.find(qualifies)
      return [
        goal(
          '完成 350M 预训练 · ≥ 7B 词元',
          'Train a 350M model on ≥ 7B tokens',
          !!trained,
          modelReading(trained ?? models.at(-1)),
        ),
        goal(
          '首季完成主目标',
          'Finish in the first quarter',
          trained?.turn === 0,
          trained && when(trained.turn),
        ),
        goal('季末活跃用户 ≥ 5,000', 'Close with ≥ 5,000 users', last && last.users >= 5000, users),
      ]
    }
    case 'scale': {
      const qualifies = (m: Release) => m.params >= 100 && m.tokens >= 500 && m.route === 'dense'
      const trained = models.find(qualifies)
      return [
        goal(
          '完成 100B Dense · ≥ 500B 词元',
          'Train a 100B Dense model on ≥ 500B tokens',
          !!trained,
          modelReading(trained ?? models.at(-1)),
        ),
        goal(
          '上半年完成主目标',
          'Finish training by June',
          trained && trained.turn <= 12,
          trained && when(trained.turn),
        ),
        goal('保留 4,000 万元现金', 'Keep ¥40M in cash', last && last.cash >= 4e7, cash),
      ]
    }
    case 'chat': {
      const peak = Math.max(
        0,
        ...rounds
          .filter(
            f =>
              f.channel === 'api' &&
              f.serving &&
              f.serving.turn >= start &&
              f.serving.route !== 'encoder' &&
              f.serving.tech.includes('sft'),
          )
          .map(f => f.users),
      )
      return [
        goal(
          '新 SFT 生成模型以 API 服务千万用户',
          'Serve 10M users via a new SFT generative API',
          peak >= 1e7,
          tr('峰值 ', 'Peak ') + short(peak),
        ),
        goal('末季用户 ≥ 1,500 万', 'Close with ≥ 15M users', last && last.users >= 15e6, users),
        goal('信任 ≥ 90', 'Reach 90 trust', last && last.trust >= 90, last && short(last.trust)),
      ]
    }
    case 'embargo': {
      const qualifies = (m: Release) => m.turn >= start && m.params >= 70 && m.quality >= 82
      const trained = models.find(qualifies) ?? models.at(-1)
      const peak = Math.max(0, ...rounds.filter(f => f.serving && qualifies(f.serving)).map(f => f.users))
      return [
        goal(
          '用 NPU 训练 ≥ 70B · 能力 ≥ 82',
          'Train a 70B+ model rated 82+ on NPUs',
          models.some(qualifies),
          trained && trained.params + 'B · ' + trained.quality,
        ),
        goal(
          '发布上述模型并服务百万用户',
          'Serve 1M users with a qualifying release',
          peak >= 1e6,
          tr('峰值 ', 'Peak ') + short(peak),
        ),
        goal('累计训练支出 ≤ 2,000 万元', 'Spend ≤ ¥20M on training', last && last.rd <= 2e7, cost),
      ]
    }
    case 'open': {
      const distinct = new Set(
        rounds.flatMap(f =>
          f.commands.flatMap(a =>
            a.type === 'deploy' && a.channel === 'open' && models.some(m => m.id === a.id && m.quality >= 75)
              ? [a.id]
              : [],
          ),
        ),
      )
      return [
        goal(
          '开放 3 款能力 ≥ 75 的新模型',
          'Open 3 new models rated 75+',
          distinct.size >= 3,
          distinct.size + ' / 3',
        ),
        goal(
          '开放用户累计 ≥ 5 亿人季',
          'Reach 500M open user-quarters',
          last && last.openUsers >= 5e8,
          last && short(last.openUsers),
        ),
        goal(
          '末季开放用户 ≥ 3 亿',
          'Close with 300M open users',
          last && last.channel === 'open' && last.users >= 3e8,
          last?.channel === 'open' ? users : '0',
        ),
      ]
    }
    case 'reason':
      return [
        goal(
          '上线新模型 · 推理 ≥ 95 · ≤ ¥0.40/百万词元 · 训练 ≤ 1,200 万元',
          'New live model · reasoning ≥ 95 · ≤ ¥0.40/M tokens · training ≤ ¥12M',
          last &&
            last.serving &&
            last.serving.turn >= start &&
            last.serving.reasoning >= 95 &&
            last.perMillion !== null &&
            last.perMillion <= 0.4 &&
            last.rd <= 12e6 &&
            last.users > 0,
          last?.serving && last.serving.turn >= start
            ? tr('推理 ', 'Reasoning ') + last.serving.reasoning
            : tr('新模型尚未上线', 'No new live release'),
        ),
        goal('训练支出 ≤ 800 万元', 'Spend ≤ ¥8M on training', last && last.rd <= 8e6, cost),
        goal(
          '推理 ≤ ¥0.30/百万词元',
          'Serve at ≤ ¥0.30/M tokens',
          last && last.perMillion !== null && last.perMillion <= 0.3,
          last?.perMillion != null ? '¥' + last.perMillion.toFixed(3) + '/M' : undefined,
        ),
      ]
    default:
      return [
        goal(
          '活跃用户 ≥ 2,000 · 能力 ≥ 15',
          'Reach 2,000 users and capability 15+',
          last && last.users >= 2000 && last.quality >= 15,
          last && users + ' · ' + last.quality,
        ),
        goal('保留 50 万元现金', 'Keep ¥500K in cash', last && last.cash >= 500000, cash),
        goal('活跃用户 ≥ 4,000', 'Reach 4,000 users', last && last.users >= 4000, users),
      ]
  }
}

// The same terms power the rule, the two-player breakdown and the local/online scores.
export function scoreParts(
  f: Pick<Frame, 'quality' | 'reasoning' | 'users' | 'value' | 'open' | 'trust' | 'tech'>,
) {
  return {
    quality: f.quality * 40,
    reasoning: f.reasoning * 15,
    users: Math.log10(1 + f.users) * 350,
    value: Math.log10(1 + Math.max(0, f.value)) * 300,
    open: Math.min(10, f.open) * 100,
    trust: f.trust * 5,
    tech: f.tech * 25,
  }
}

// The engine owns all settlement math. We only allocate actual compute expenses to the
// training load for the R&D statistic. Purchases, payroll and RP are not double-counted.
function snapshot(
  before: Game,
  after: Game,
  commands: Action[],
  steps: Step[],
  rd: number,
  openUsers: number,
): Frame {
  const l = after.ledger.at(-1)!
  const f = outlook(before)
  const n = after.status === 'won' ? victories(after, l.value).length : 0
  const reason = Math.max(0, ...after.models.map(m => m.reasoning))
  const open = after.openModels.length
  const operatingScore =
    after.status === 'bankrupt'
      ? 0
      : Math.round(Object.values(scoreParts({ ...l, open, reasoning: reason })).reduce((a, b) => a + b, 0))
  const score = operatingScore + n * 20000
  const load = (f.training?.load ?? 0) + before.pilotLoad
  return {
    ...l,
    name: after.name,
    commands,
    steps,
    models: after.models,
    techIds: after.tech,
    serving: f.m,
    reasoning: reason,
    compute: (ACCELERATORS.find(c => c.id === before.fleet.gpu)?.tf ?? 0) * l.gpu,
    gpuId: before.fleet.gpu,
    perMillion: f.serving?.ok && f.perMillion > 0 ? f.perMillion : null,
    rd: rd + Math.round(load * f.compute),
    open,
    openUsers: openUsers + (l.channel === 'open' ? l.users : 0),
    victories: n,
    score,
    operatingScore,
  }
}

// For already parsed internal traces only. External input must pass parseEntry first.
export function replay(e: Entry): Run {
  need(
    e.rules === RULES && isSeason(e.season),
    tr('竞技规则版本或剧本不兼容', 'Incompatible rules or scenario'),
  )
  const { trace, season } = e
  validateStart(season, trace)
  const { start, end } = seasonInfo(season)
  let g = runTrace({ ...trace, actions: [] }).game
  const frames: Frame[] = []
  let steps: Step[] = [],
    commands: Action[] = [],
    rd = 0,
    openUsers = 0
  for (const a of trace.actions) {
    if (g.turn >= start) {
      const lock = restriction(season, g, a)
      need(!lock, lock)
    }
    const r = act(g, a)
    need(r.ok, r.message)
    const next = r.game
    steps.push({
      action: a,
      message: r.message,
      cash: next.cash,
      cashChange: next.cash - g.cash,
      ap: next.ap,
      apChange: next.ap - g.ap,
      points: next.points,
      pointsChange: next.points - g.points,
      trustChange: next.trust - g.trust,
    })
    if (a.type === 'next') {
      const f = snapshot(g, r.game, commands, steps, rd, openUsers)
      frames.push(f)
      rd = g.turn === start - 1 ? 0 : f.rd
      openUsers = g.turn === start - 1 ? 0 : f.openUsers
      steps = []
      commands = []
    } else {
      commands.push(a)
      if (a.type === 'train' || a.type === 'tune' || a.type === 'distill') rd += r.game.job!.cost
      if (a.type === 'sprint') rd += r.game.investment - g.investment - pilotFee
    }
    g = r.game
  }
  const complete = g.status !== 'playing' || frames.length === end + 1
  const goals = goalsFor(season, frames)
  const stars = complete && g.status !== 'bankrupt' && goals[0]?.met ? goals.filter(x => x.met).length : 0
  const score = (frames.at(-1)?.score ?? 0) + stars * 20000
  if (stars) frames.at(-1)!.score = score
  const ranked =
    complete &&
    g.status !== 'bankrupt' &&
    trace.expansionAt === 0 &&
    typeof trace.historical === 'boolean' &&
    (season === 'career' || stars > 0)
  return { entry: e, session: { trace, game: g }, frames, start, end, goals, stars, complete, score, ranked }
}
export function parseEntry(body: string): Run {
  need(body.length <= 1_000_000, tr('文件过大', 'File too large'))
  let x
  try {
    x = JSON.parse(body)
  } catch {
    throw Error(tr('无法读取 JSON', 'Could not read JSON'))
  }
  const raw = x?.format === 'eoe-1' && x.rules === undefined && x.season === undefined
  if (!raw)
    need(
      x?.rules === RULES && isSeason(x?.season) && x?.trace,
      tr('规则版本或剧本不兼容', 'Incompatible rules or scenario'),
    )
  const { trace } = loadText(raw ? body : JSON.stringify(x.trace))
  return replay(entry(trace, raw ? 'career' : x.season))
}
export function challenger(body: string): Run {
  const r = parseEntry(body)
  need(
    r.entry.trace.expansionAt === 0 && typeof r.entry.trace.historical === 'boolean',
    tr('旧档仅支持生涯回顾，请用新版存档对战', 'Legacy save. Use a current save for duels.'),
  )
  need(r.frames.length > r.start, tr('对局尚未结算首季', 'No settled quarter yet'))
  // A friend's in-progress game ends at the last confirmed quarter.
  return replay(entry(prefix(r.entry.trace, r.frames.length), r.entry.season))
}
export type Opponent = 'Vector' | 'Zenith'
export function officialRun(name: Opponent = 'Vector') {
  return replay(entry(name === 'Vector' ? official : (zenith as Trace)))
}
export function newDuel(r: Run, name: string) {
  return runTrace({ ...prefix(r.entry.trace, r.start), company: name })
}
export function duelResult(me: Run, other: Run) {
  need(sameRules(me.entry, other.entry), tr('对局条件不一致', 'Mismatched match settings'))
  const l = me.frames.length
  need(l <= other.frames.length)
  if (!me.complete && l < other.frames.length) return null
  if (me.session.game.status === 'bankrupt' && l < other.frames.length) return -1
  return Math.sign(me.score - other.score)
}

// Only inspect mutually settled frames. In-progress games must never leak later moves.
export function leadHistory(me: Run, other: Run) {
  need(sameRules(me.entry, other.entry))
  let ahead = 0,
    tied = 0,
    behind = 0,
    side = 0
  const changes: number[] = []
  for (let t = me.start; t < Math.min(me.frames.length, other.frames.length); t++) {
    const next = Math.sign(me.frames[t].score - other.frames[t].score)
    if (!next) {
      tied++
      continue
    }
    if (next > 0) ahead++
    else behind++
    if (side && side !== next) changes.push(t)
    side = next
  }
  return { ahead, tied, behind, changes }
}
