import { footprints } from '../src/game/footprints'
import { experimentIds } from '../src/game/experiments'
import { solveExercise } from './support/exercises'
import { timelinesAt, timelines, timelineOf } from '../src/history/paths'
import { questions } from '../src/game/evaluation'
import { evidenceFor } from '../src/history/references'
import { trialIds, trialSource, trialRule, trialEffects } from '../src/game/trials'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, createGame } from '../src/game/engine'
import {
  auditCost,
  exchange,
  financialInput,
  labOf,
  outlook,
  researchGain,
  trainingStatus,
  unitPrice,
} from '../src/game/business'
import { assignments, currentMedal, missionGoals, missionWindow } from '../src/game/missions'
import { cap, FINAL_TURN, moneyRound, when } from '../src/game/format'
import { researchInfo } from '../src/game/ages'
import { corpora, corpusIds } from '../src/lab/data'
import { ACCELERATORS, TECHS, estimate, familyOf, quote, serve, START_PLAN } from '../src/lab'
import { history } from '../src/history'
import { atlasRows, matchesCategory, trackOf, tracks } from '../src/history/atlas'
import { activeEvents } from '../src/game/world'
import { promptFor } from '../src/game/decisions'
import { modelReview, reviewBacklog } from '../src/game/responsibility'
import { openingSteps, pilotLoad, starts } from '../src/game/opening'
import { facilityQuote, facilityStats, workingSet } from '../src/game/facility'
import { routingBoard, traceRoute } from '../src/game/routing'
import { branchAt, loadText, newSession, runTrace, type Trace } from '../src/game/save'
import { getLocale, setLocale } from '../src/i18n'
import { connect } from './support/connect'
import { run } from '../scripts/playbook'
import type { Action, Fleet, Game } from '../src/game/types'

const appliedAt = (s: Game, id: string) =>
  footprints(
    s,
    history.find(e => e.id === id)!,
  )
const next = { type: 'next' } as const
const pick = (option: number): Action => ({ type: 'choice', option })
const install = (gpu: string, count = 4, cloud = false): Fleet => ({ gpu, count, cloud, ram: 32 })
const buy: Action = { type: 'fleet', fleet: install('1080ti') }
const pilot: Action = { type: 'sprint', channel: 'api' }
const research = (id: string): Action => ({ type: 'research', id })
const signed = (route: 'lab' | 'market'): Action => ({ type: 'mission', route })
const start = (name: string): Action => ({ type: 'train', plan: START_PLAN, name })
function move(s: Game, ...actions: Action[]) {
  for (const a of actions) {
    const r = act(s, a)
    assert.ok(r.ok, when(s.turn) + ' ' + JSON.stringify(a) + ' ' + r.message)
    s = r.game
  }
  return s
}
function blocked(s: Game, a: Action) {
  const before = structuredClone(s)
  const r = act(s, a)
  assert.equal(r.ok, false, JSON.stringify(a))
  assert.strictEqual(r.game, s)
  assert.deepEqual(r.game, before)
}
function play(actions: Action[], historical = true) {
  const trace = { ...newSession(undefined, undefined, false, historical).trace, actions }
  return loadText(JSON.stringify(trace))
}

test('史实与超前研发有不同时间锁，所有设备与语料都严格按季度开放', () => {
  const origin = createGame()
  assert.equal(origin.historical, true)
  for (const t of TECHS) {
    const ready = { ...origin, turn: t.turn, points: 1e4, tech: t.requires }
    assert.equal(researchInfo(ready, t).locked, '', t.id)
    if (t.turn > 0) blocked({ ...ready, turn: t.turn - 1 }, research(t.id))
    assert.equal(act(ready, research(t.id)).ok, true, t.id)
  }
  blocked(origin, research('causal'))
  assert.equal(move({ ...origin, historical: false }, research('causal')).points, 0)
  const count = (family: string) => ACCELERATORS.filter(x => familyOf(x) === family).length
  assert.deepEqual(['GPU', 'TPU', 'NPU', 'Trn'].map(count), [15, 7, 3, 3])
  for (const g of ACCELERATORS) {
    const f = install(g.id, g.slice ?? 4, !!g.cloudOnly)
    const before = { ...origin, turn: g.turn - 1, cash: 1e12 }
    const after = { ...before, turn: g.turn }
    if (g.turn > 0) {
      const ref = history.find(x => x.id === g.milestone)
      assert.ok(ref && ref.turn <= g.turn, g.id)
      blocked(before, { type: 'fleet', fleet: f })
      assert.equal(estimate(labOf(before, f), START_PLAN).ok, false)
    }
    const bought = move(after, { type: 'fleet', fleet: f })
    assert.equal(estimate(labOf(bought), START_PLAN).ok, true, g.id)
    if (g.cloudOnly) blocked(after, { type: 'fleet', fleet: { ...f, cloud: false } })
    if ((g.slice ?? 1) > 1) blocked(after, { type: 'fleet', fleet: { ...f, count: 1 } })
  }
  for (const key of corpusIds) {
    const c = corpora()[key]
    const plan = { ...START_PLAN, source: key, data: c.mix }
    const lab = { ...labOf(origin, install('1080ti')), turn: c.turn }
    if (c.turn) {
      assert.equal(history.find(m => m.id === key)?.turn, c.turn)
      assert.equal(estimate({ ...lab, turn: c.turn - 1 }, plan).ok, false)
    }
    assert.ok(estimate(lab, plan).ok, key)
    assert.equal(estimate(lab, { ...plan, data: c.mix === 'web' ? 'curated' : 'web' }).ok, false)
  }
})

test('首季三个方案等价于四个合法动作，试发、配额和账本只计算一次', () => {
  const users = [463, 1000, 228]
  for (const historical of [true, false])
    for (const [i, channel] of starts.entries()) {
      const s = createGame(undefined, undefined, false, historical)
      const action = { type: 'sprint', channel } as const
      const g = move(s, action)
      assert.deepEqual(g, move(s, ...openingSteps(channel, historical)))
      assert.equal(g.ap, 0)
      assert.deepEqual(g.released, [1])
      assert.equal(g.live, 1)
      assert.ok(!g.job && g.pilotLoad > 0 && g.pilotLoad <= 0.25)
      blocked(g, action)
      blocked(g, { type: 'pilot', channel })
      const f = outlook(g)
      assert.ok(f.utilization >= g.pilotLoad)
      if (historical) assert.equal(f.users, users[i])
      const settled = move(g, next)
      assert.equal(settled.cash, f.cashEnd)
      assert.equal(settled.income, f.income)
      assert.equal(settled.pilotLoad, 0)
      assert.deepEqual(play([action, next], historical).game, settled)
      assert.equal(settled.ledger[0].profit, f.net - g.investment)
      blocked({ ...s, cash: 1 }, action)
    }
  const manual = move(createGame(), buy, start('v1'))
  assert.equal(pilotLoad(manual), trainingStatus(manual)!.load)
  const extra = move(manual, { type: 'pilot', channel: 'open' }, start('v2'))
  assert.ok(outlook(extra).utilization <= 1)
  assert.equal(extra.job?.model.id, 2)
  const big = move(
    { ...createGame(), fleet: install('p100') },
    { type: 'train', name: 'v1', plan: { ...START_PLAN, params: 0.17 } },
  )
  blocked(big, { type: 'pilot', channel: 'api' })
})

test('装机、换平台、云租分组与退租使用相同报价，NPU 不重复收取进口溢价', () => {
  const base = { ...createGame(), turn: 25, fleet: install('v100'), cash: 1e9 }
  const cloud = install('tpu-v4', 8, true)
  const q = exchange(base, cloud)
  assert.equal(q.migration, 14000)
  const changed = move(base, { type: 'fleet', fleet: cloud })
  assert.equal(changed.cash, base.cash - q.cost)
  assert.equal(outlook(changed).compute, q.rental)
  assert.equal(facilityStats(changed).kw, 0)
  const nextTurn = { ...changed, flags: [] }
  const released = move(nextTurn, { type: 'fleet', fleet: { ...cloud, count: 0 } })
  assert.ok(released.fleet.cloud)
  assert.equal(outlook(released).compute, 0)
  assert.ok(!estimate(labOf(released), START_PLAN).ok)
  assert.equal(exchange(base, install('h100')).migration, 0)
  const tariffTurn = { ...base, turn: 22 }
  const local = install('ascend-910')
  assert.equal(unitPrice(tariffTurn, local).purchase, quote(labOf(tariffTurn, local)).purchase)
  const gpu = install('a100')
  assert.equal(unitPrice(tariffTurn, gpu).purchase, Math.round(quote(labOf(tariffTurn, gpu)).purchase * 1.27))
  assert.equal(unitPrice(base, install('unknown')).purchase, 0)
})

test('机房供电、工作集外租和本地扩容影响工期与支出，禁止降级和重复升级', () => {
  const s = {
    ...createGame(),
    turn: 28,
    fleet: install('h100', 1024),
    cash: 5e8,
    tech: ['mixed', 'zero', 'rope'],
  }
  const trained = move(s, {
    type: 'train',
    name: 'scale',
    plan: { ...START_PLAN, params: 70, tokens: 1400, parallel: 'zero' },
  })
  const current = outlook(trained)
  const site = { storage: 2, center: 2 }
  assert.equal(workingSet(trained.job!.model), 6720)
  assert.equal(current.facility.remote, 4720)
  assert.ok(current.facility.spill > 0)
  assert.equal(current.facility.rent, 8496)
  const q = facilityQuote(trained, site)
  assert.equal(q.cost, 4140000)
  const upgrade = move(trained, { type: 'facility', facility: site })
  const future = outlook(upgrade)
  assert.ok(future.training!.speed > current.training!.speed)
  assert.equal(future.facility.spill + future.facility.remote, 0)
  assert.ok(future.compute < current.compute)
  assert.equal(upgrade.investment - trained.investment, q.cost)
  blocked(upgrade, { type: 'facility', facility: { storage: 3, center: 3 } })
  blocked({ ...upgrade, flags: [] }, { type: 'facility', facility: { storage: 1, center: 3 } })
  blocked({ ...createGame(), cash: 1e10 }, { type: 'facility', facility: site })
  blocked(createGame(), { type: 'facility', facility: { storage: 99, center: 0 } })
  const end = move(upgrade, next)
  assert.equal(future.cashEnd, end.cash)
  const l = end.ledger[0]
  assert.equal(moneyRound(end.cashStart), l.cash)
  assert.equal(l.expenses, future.expenses + upgrade.investment)
})

test('每种子每季的布线均可解，转向、封存、变速、重放与重置一致', () => {
  for (const seed of [0, 1, 42, 20170612, 0xffffffff])
    for (let turn = 0; turn <= FINAL_TURN; turn++) {
      const board = routingBoard(seed, turn)
      assert.deepEqual(board, routingBoard(seed, turn))
      assert.equal(board.n, turn < 19 ? 3 : 4)
      assert.equal(traceRoute(board, '0'.repeat(board.cells.length))?.solved, false)
      const turns = connect(board.cells)
      assert.ok(traceRoute(board, turns)?.solved)
      assert.equal(traceRoute(board, turns + '0'), null)
      assert.equal(traceRoute(board, turns.slice(1) + '8'), null)
      const base = { ...move(createGame(), pilot), turn, seed, ap: 1 }
      const job = move(base, start('v2'))
      const action = { type: 'route', turns } as const
      const boosted = move(job, action)
      const before = outlook(job),
        after = outlook(boosted)
      assert.equal(after.servingTPS, before.servingTPS * 1.12)
      assert.equal(after.training!.speed, before.training!.speed * 1.12)
      assert.equal(boosted.ap, job.ap)
      blocked(boosted, action)
      if (turn < FINAL_TURN) assert.equal(move(boosted, next).routing, undefined)
    }
  const action = { type: 'route', turns: connect(routingBoard(20170612, 0).cells) } as const
  blocked(createGame(), action)
  assert.deepEqual(play([pilot, action]).game, move(createGame(), pilot, action))
  assert.throws(() => play([pilot, { type: 'route', turns: '111' }]))
  assert.throws(() => play([pilot, { type: 'route', turns: '000000000' }]))
})

test('从授权、去重到后训练，版本继承原语料，发布历史不可被热切换抹去', () => {
  const base = { ...createGame(), cash: 1e8, fleet: install('v100'), turn: 14 }
  const plan = { ...START_PLAN, data: 'curated', source: 'pile' } as const
  const licensed = { ...plan, source: 'licensed' } as const
  const a = move(base, { type: 'train', plan, name: 'mix' })
  const b = move(base, { type: 'train', plan: licensed, name: 'rights' })
  assert.ok(b.investment > a.investment)
  assert.ok(b.job!.model.safety > a.job!.model.safety)
  blocked(base, { type: 'train', plan: { ...plan, source: 'fineweb' }, name: 'early' })
  const g = move(a, next, pick(2), { type: 'deploy', id: 1, channel: 'api', pricing: 1 })
  assert.deepEqual(appliedAt(a, 'pile'), [])
  assert.deepEqual(appliedAt(g, 'pile'), [{ kind: 'data', turn: g.models[0].turn }])
  assert.equal(reviewBacklog(g), 76)
  const h = move(g, { type: 'audit' })
  assert.equal(h.cash, g.cash - auditCost(g))
  assert.equal(reviewBacklog(h), 60)
  assert.equal(reviewBacklog(g), 76)
  const refit = move({ ...h, ap: 3 }, research('finetune'), {
    type: 'tune',
    name: 'specialized',
    parallel: 'dp',
    parent: 1,
    recipe: 'align',
  })
  assert.equal(refit.job?.model.source, 'pile')
  assert.ok(outlook(refit).training?.e.ok)
  const safe = b.job!.model
  const swapped = { ...h, live: 2, released: [1, 2], models: [...h.models, { ...safe, id: 2 }] }
  assert.ok(serve(labOf(swapped), safe).ok)
  assert.equal(reviewBacklog(swapped), 60)
  assert.equal(modelReview(swapped, swapped.models[1]).audited, false)
  const filtered = { ...g.models[0], tech: ['filter', 'dedup'] }
  assert.ok(modelReview(g, filtered).load < reviewBacklog(g))
})

test('作家授权与历史审计改变模拟诉讼报价，保全记录后在下季听证，其他路径直接结案', () => {
  const g = move(createGame(), pilot)
  const start: Game = { ...g, turn: 25, cash: 1e8, ap: 4, age: { ...g.age, index: 2, charter: 'academy' } }
  const entry = { ...start, decision: promptFor(start) }
  const rights = move(entry, pick(0), { type: 'audit' }, next)
  const exposed = move(entry, pick(2), next)
  assert.equal(exposed.decision?.source, 'times-complaint')
  assert.equal(exposed.decision?.load, 70)
  const checked = move(exposed, { type: 'audit' })
  assert.equal(checked.decision!.load, 54)
  assert.ok(checked.decision!.choices[1].cost! < exposed.decision!.choices[1].cost!)
  assert.equal(exposed.decision!.load, 70)
  const records = move(
    { ...exposed, governance: { ...exposed.governance, safeguards: ['rights', 'trail'] } },
    pick(0),
    next,
  )
  assert.equal(records.decision!.load, 48)
  const verified = move(records, { type: 'audit' })
  assert.equal(verified.decision!.load, 32)
  assert.equal(verified.decision!.choices[0].cost, 0)
  assert.equal(verified.ap, records.ap - 1)
  assert.ok(records.decision!.choices[0].cost! > 0)
  assert.ok(rights.decision!.choices[1].cost! < exposed.decision!.choices[1].cost!)
  for (const [i, status] of [
    [1, 'settled'],
    [2, 'limited'],
  ] as const) {
    const result = move(exposed, pick(i), next)
    assert.equal(result.governance.dispute, status)
    assert.notEqual(result.decision?.id, 'publisher-hearing')
  }
  const hearing = move(exposed, pick(0), next)
  assert.equal(hearing.governance.dispute, 'pending')
  assert.equal(hearing.decision?.id, 'publisher-hearing')
  assert.ok(hearing.decision!.choices[0].cost! > 0)
  const proof = move(
    { ...rights, governance: { ...rights.governance, safeguards: ['rights', 'trail'] } },
    pick(0),
    next,
  )
  assert.equal(proof.decision?.choices[0].cost, 0)
  const result = move({ ...proof, cash: 0, points: 0, ap: 0 }, pick(0))
  assert.equal(result.governance.dispute, 'closed')
  assert.equal(result.governance.history.length, 3)
  assert.deepEqual(appliedAt(exposed, 'times-complaint'), [])
  assert.deepEqual(appliedAt(result, 'times-complaint'), [{ kind: 'decision', turn: 26 }])
  assert.equal(exposed.governance.dispute, 'clear')
  assert.notEqual(promptFor({ ...createGame(), turn: 26 })?.id, 'times-complaint')
})

test('限时委托同一期只能签约和验收一次，交付奖金不虚增 ARR，科研验收包含季末完工模型', () => {
  const opener = [pilot, next, pick(2)]
  const g = play(opener).game
  blocked(createGame(), signed('lab'))
  const market = move(g, signed('market'))
  assert.equal(market.ap, g.ap)
  blocked(market, signed('lab'))
  const f = outlook(market)
  assert.ok(f.medal?.success && f.medal.cash > 0)
  assert.equal(f.income, outlook(g).income)
  assert.equal(f.settlement, f.net + f.medal.cash)
  const closed = move(market, next)
  assert.equal(closed.cash, f.cashEnd)
  assert.equal(financialInput(closed).arr, f.income * 4)
  const l = closed.ledger.at(-1)!
  assert.equal(l.profit, f.net + f.medal.cash)
  assert.equal(l.otherIncome, f.medal.cash)
  assert.equal(l.capitalFlow, 0)
  assert.equal(l.operating, f.net)
  assert.equal(currentMedal(closed)?.success, true)
  blocked(closed, signed('market'))
  assert.deepEqual(closed, play([...opener, signed('market'), next]).game)
  const researchRun = move(g, signed('lab'), start('second'))
  assert.ok(outlook(researchRun).medal?.success)
  const lab = move(researchRun, next)
  assert.equal(lab.points, researchRun.points + researchGain(researchRun) + 12)
  assert.equal(lab.models.length, 2)
  assert.equal(lab.trust, cap(researchRun.trust + outlook(researchRun).trustChange))
})

test('委托截止季逾期扣信任，可跳过，下一期恢复接单，终局也能结算', () => {
  const s = move(createGame(), pilot, next, pick(2), signed('lab'), next, next, pick(2))
  assert.equal(s.turn, 3)
  const f = outlook(s)
  assert.equal(f.medal?.success, false)
  assert.equal(f.medal?.trust, -3)
  const skipped = outlook({ ...s, mission: undefined })
  assert.equal(f.trustChange, skipped.trustChange - 3)
  assert.equal(f.settlement, skipped.settlement)
  assert.equal(skipped.medal, undefined)
  const nextWindow = move(s, next)
  assert.ok(!nextWindow.mission && !currentMedal(nextWindow))
  assert.ok(move(nextWindow, signed('lab')).mission)
  const full = run('commerce')
  const final = branchAt(
    { game: full.game, trace: { ...newSession().trace, actions: full.actions } },
    FINAL_TURN,
  )
  const result = move(final.game, signed('lab'), next)
  assert.equal(result.ledger.length, 39)
  assert.equal(result.mission, undefined)
  assert.equal(result.ledger.at(-1)!.medal?.source, 'bartz-final')
  assert.ok(!result.ledger.at(-1)!.medal!.success)
})

test('史实图谱在未剧透时按季截断，13 期委托和改编情景均出自当时已有记录', () => {
  assert.equal(assignments.length, 13)
  assert.deepEqual(
    assignments.map(e => e.turn),
    Array.from({ length: 13 }, (_, i) => i * 3 + 1),
  )
  const topics = new Set(history.map(trackOf))
  assert.deepEqual([...topics].sort(), [...tracks].sort())
  assert.ok(
    matchesCategory(
      history.find(x => x.id === 'pile')!,
      'data',
    ),
  )
  assert.ok(
    matchesCategory(
      history.find(x => x.id === 'h100')!,
      'compute',
    ),
  )
  for (let turn = 0; turn <= FINAL_TURN; turn++) {
    const rows = atlasRows(turn)
    assert.deepEqual(
      Array.from(rows.values())
        .flat()
        .map(m => m.id)
        .sort(),
      history
        .filter(e => e.turn <= turn)
        .map(m => m.id)
        .sort(),
    )
    assert.ok(activeEvents(turn).every(e => !e.topic))
    const g: Game = { ...move(createGame(), pilot), turn }
    const event = promptFor(g)
    if (event?.source) {
      const record = history.find(e => e.id === event.source)!
      assert.ok(record.turn <= turn)
      assert.match(record.url, /^https:\/\//)
      assert.ok(act({ ...g, decision: event, ap: 0, cash: 0, points: 0 }, pick(event.choices.length - 1)).ok)
    }
    if (turn === 0) continue
    const w = missionWindow(turn)!
    assert.ok(w.start <= turn && w.end >= turn && w.end <= FINAL_TURN)
    for (const route of ['lab', 'market'] as const) {
      const goal = missionGoals(g, outlook(g), route)!
      assert.equal(goal.source, w.event.id)
      assert.ok(goal.title && goal.checks.length >= 2)
      assert.equal(
        goal.complete,
        goal.checks.every(x => x.met),
      )
    }
  }
})

test('旧命令保留原有季度与超前研究，存档续玩和新分支各自在正确时间启用扩展', () => {
  const recorded: Action[] = [buy, research('causal'), start('legacy'), next, pick(2), next, next, next]
  const trace: Trace = { format: 'eoe-1', company: 'Legacy', seed: 1234, expert: false, actions: recorded }
  const current = loadText(JSON.stringify(trace))
  assert.equal(current.trace.expansionAt, 5)
  assert.equal(current.game.historical, false)
  assert.equal(current.game.turn, 4)
  assert.deepEqual(current.game, move(createGame('Legacy', 1234, false, false, 5), ...recorded))
  assert.equal(current.game.governance.history.length, 0)
  const branch = branchAt(current, 3)
  assert.equal(branch.game.decision?.id, 'datasheets')
  assert.equal(branch.trace.expansionAt, 3)
  const more = runTrace({ ...current.trace, actions: [...recorded, pick(1), next, next] })
  assert.equal(more.game.decision?.id, 'model-cards')
  assert.deepEqual(loadText(JSON.stringify(more.trace)).game, more.game)
  assert.throws(() => loadText(JSON.stringify({ ...current.trace, historical: true })))
})

test('新玩法指令支持两种语言精确回放，受限字段与伪造指令被拒绝', () => {
  const first = getLocale()
  try {
    const solution = connect(routingBoard(20170612, 1).cells)
    const actions: Action[] = [
      pilot,
      next,
      pick(2),
      signed('lab'),
      { type: 'facility', facility: { storage: 1, center: 0 } },
      { type: 'route', turns: solution },
      { type: 'train', name: 'Archive', plan: { ...START_PLAN, data: 'curated', source: 'licensed' } },
      next,
      next,
      pick(0),
    ]
    setLocale('zh')
    const zh = play(actions)
    setLocale('en')
    const en = loadText(JSON.stringify(zh.trace))
    for (const k of [
      'cash',
      'team',
      'points',
      'governance',
      'models',
      'facility',
      'trust',
      'users',
      'income',
    ] as const)
      assert.deepEqual(en.game[k], zh.game[k], k)
    assert.equal(en.game.models[1].source, 'licensed')
    assert.doesNotMatch(en.game.ledger.flatMap(l => [...l.notes, ...l.actions]).join(' '), /\p{Script=Han}/u)
    for (const order of [
      { type: 'mission', route: 'other' },
      { type: 'facility', facility: { storage: 4, center: 0 } },
      { type: 'route', turns: '3000000000' },
      { type: 'train', name: 'bad', plan: { ...START_PLAN, source: 'invented' } },
    ]) {
      assert.throws(() => loadText(JSON.stringify({ ...en.trace, actions: [order] })))
    }
  } finally {
    setLocale(first)
  }
})

test('38 项研发均有不晚于游戏开放季度的依据，每个史实试点都按披露时间解锁', () => {
  assert.ok(history.length >= 335)
  assert.ok(trialIds.length >= 24)
  for (const [id, track] of Object.entries({
    'tpu-edge': 'tpu',
    'npu-kirin': 'npu',
    'npu-a11': 'npu',
    'npu-atlas': 'npu',
  })) {
    const item = history.find(e => e.id === id)!
    assert.equal(trackOf(item), track)
    assert.ok(item.turn < 9)
    assert.ok(!ACCELERATORS.some(device => device.milestone === id))
  }
  for (const tech of TECHS) {
    const ref = evidenceFor(tech.id)
    assert.ok(ref, tech.id)
    assert.match(ref.url, /^https:\/\//)
    const t =
      (Number(ref.date.slice(0, 4)) - 2017) * 4 + Math.floor((Number(ref.date.slice(5, 7)) - 1) / 3) - 1
    assert.ok(t <= tech.turn, tech.id)
  }
  for (const id of trialIds) {
    const ref = trialSource(id)
    assert.ok(ref, id)
    const r = trialRule(id)
    const g = move(createGame(), pilot)
    const gpu =
      r.family === 'TPU'
        ? 'tpu-v4'
        : r.family === 'Trn'
          ? 'trn2'
          : r.family === 'NPU'
            ? 'ascend-910c'
            : 'h100'
    const base: Game = {
      ...g,
      turn: 38,
      ap: 3,
      points: 99,
      flags: [],
      fleet: install(gpu, 64, ['TPU', 'Trn'].includes(r.family ?? '')),
      models: [{ ...g.models[0], context: 32768 }],
      tech: TECHS.map(t => t.id),
      channel: r.channel ?? 'api',
      facility: { center: 3, storage: 3 },
    }
    if (ref.turn > 0) blocked({ ...base, turn: ref.turn - 1 }, { type: 'trial', id })
    const obsolete = { palm: 'tpu-v2', flash3: '1080ti', cloudmatrix: 'ascend-910', trn2: 'trn1' }[
      id as 'palm' | 'flash3' | 'cloudmatrix' | 'trn2'
    ]
    const legacy = { ...base.fleet, gpu: obsolete }
    if (obsolete) blocked({ ...base, fleet: legacy }, { type: 'trial', id })
    const active = move(base, { type: 'trial', id })
    if (obsolete) assert.equal(trialEffects(active, legacy).active, false, id)
    assert.equal(active.trial, id)
    assert.equal(active.points, base.points - r.cost, id)
    assert.equal(active.ap, base.ap - 1)
    assert.ok(outlook(active).trial.active, id)
    const effect = trialEffects(active)
    for (const [k, v] of Object.entries(r.gain))
      assert.equal(effect[k as keyof typeof effect], 1 + v / 100, id)
    blocked(active, { type: 'trial', id: 'standard' })
    const reset = move({ ...active, flags: [], ap: 0 }, { type: 'trial', id: 'standard' })
    assert.equal(reset.trial, undefined)
    assert.equal(reset.ap, 0)
  }
})

test('技术试点影响真实训练工期、推理和现金，切换硬件或渠道后条件失效可恢复', () => {
  const t: Action = { type: 'trial', id: 'multimodel' }
  const base = play([pilot, next, pick(2)]).game
  const g = move(base, t)
  const before = outlook(base),
    after = outlook(g)
  assert.ok(after.reach > before.reach)
  assert.ok(after.servingTPS < before.servingTPS)
  const result = play([pilot, next, pick(2), t, next]).game
  assert.equal(result.cash, after.cashEnd)
  assert.equal(result.income, after.income)
  assert.equal(result.ledger[1].trial, 'multimodel')
  assert.deepEqual(appliedAt({ ...result, trial: undefined }, 'multimodel'), [{ kind: 'trial', turn: 1 }])
  const mid = move(
    { ...base, turn: 5, points: 50, cash: 1e9 },
    { type: 'fleet', fleet: install('v100', 8) },
    start('Trial'),
  )
  blocked({ ...mid, fleet: install('v100', 4) }, { type: 'trial', id: 'horovod' })
  const scaled = move(mid, { type: 'trial', id: 'horovod' })
  assert.ok(Math.abs(trainingStatus(scaled)!.speed / trainingStatus(mid)!.speed - 1.24) < 1e-8)
  const held = { ...scaled, fleet: install('v100', 4) }
  assert.equal(outlook(held).trial.active, false)
  assert.deepEqual(appliedAt(scaled, 'horovod'), [{ kind: 'trial', turn: 5 }])
  assert.deepEqual(appliedAt(held, 'horovod'), [])
  assert.deepEqual(appliedAt(scaled, 'p3-v100'), [{ kind: 'hardware', turn: 5 }])
  assert.equal(outlook(held).servingTPS, outlook({ ...held, trial: undefined }).servingTPS)
  assert.equal(outlook({ ...held, fleet: scaled.fleet }).trial.active, true)
  const sem = move({ ...base, turn: 13, channel: 'enterprise', points: 80 }, { type: 'trial', id: 'sbert' })
  assert.equal(outlook({ ...sem, channel: 'open' }).trial.active, false)
  assert.throws(() => play([{ type: 'trial', id: 'future' } as unknown as Action]))
})

test('回答盲评每季、每版本限一次，三题可重放，选项顺序与语言无关', () => {
  const first = getLocale()
  try {
    const samples = new Set<string>()
    for (let i = 1; i <= 96; i++) {
      setLocale('zh')
      const zh = questions(20170612, i)
      setLocale('en')
      const en = questions(20170612, i)
      assert.equal(zh.length, 3)
      en.forEach((q, j) => {
        assert.equal(q.answer, zh[j].answer)
        assert.notEqual(q.choices[0], q.choices[1])
        assert.doesNotMatch(JSON.stringify(q), /\p{Script=Han}/u)
        samples.add(q.question)
      })
    }
    assert.ok(samples.size >= 24)
    const g = move(createGame(), pilot)
    const answers = questions(g.seed, 1)
      .map(x => x.answer)
      .join('')
    const review: Action = { type: 'assess', model: 1, answers }
    const done = move(g, review)
    assert.equal(done.points, g.points + 3)
    assert.equal(done.trust, g.trust + 2)
    assert.equal(done.ap, g.ap)
    assert.deepEqual(play([pilot, review]).game, done)
    assert.deepEqual(g.assessments, [])
    blocked(g, { ...review, model: 2 })
    blocked(g, { ...review, answers: '1' })
    assert.throws(() => play([pilot, { ...review, answers: '210' }]))
    blocked(done, review)
    blocked(move(done, next), review)
    const two = { ...done, models: [...done.models, { ...done.models[0], id: 2 }] }
    blocked(two, { ...review, model: 2 })
    const wrong = answers
      .split('')
      .map(c => (c === '1' ? '0' : '1'))
      .join('')
    const miss = move(g, { ...review, answers: wrong })
    assert.equal(miss.points, g.points)
    assert.equal(miss.trust, g.trust)
    assert.equal(miss.assessments[0].score, 0)
  } finally {
    setLocale(first)
  }
})

test('教师蒸馏区分编码和生成时点，计入教师计算，版本不可反复压缩', () => {
  const action: Action = { type: 'distill', parent: 1, ratio: 0.5, name: 'Mini', parallel: 'dp' }
  const origin = move(createGame(), pilot)
  const teacher = { ...origin, turn: 23, ap: 3, cash: 1e7 }
  blocked(teacher, action)
  const encoded = move(createGame(), { type: 'sprint', channel: 'enterprise' })
  blocked({ ...encoded, ap: 3, turn: 9 }, action)
  const small = move({ ...encoded, ap: 3, turn: 10 }, action)
  assert.equal(small.job!.model.params, 0.06)
  assert.equal(small.job!.model.route, 'encoder')
  const base = { ...teacher, turn: 24 }
  const child = move(base, action)
  assert.equal(child.ap, base.ap - 1)
  const job = child.job!
  assert.equal(job.model.teacher, 1)
  assert.equal(job.model.params, 0.04)
  assert.ok(job.model.quality < base.models[0].quality)
  assert.ok(job.workTokens! > job.model.tokens)
  assert.equal(child.cash, base.cash - job.cost)
  assert.equal(job.model.data, base.models[0].data)
  const finished = move(child, next)
  assert.equal(finished.live, 1)
  assert.equal(finished.models.length, 2)
  blocked(finished, { ...action, parent: 2, name: 'Loop' })
  blocked(finished, { ...action, parent: 1, name: 'Duplicate' })
  blocked(base, { ...action, ratio: 1 } as unknown as Action)
  blocked(base, { ...action, parent: 10 })
  const { actions, game } = run('science')
  const branch = branchAt({ game, trace: { ...newSession().trace, actions } }, 24)
  const seq: Action[] = [...branch.trace.actions, { ...action, parent: 6, ratio: 0.25, parallel: 'zero' }]
  const reloaded = play(seq)
  assert.equal(reloaded.game.job?.model.recipe, 'distill')
  assert.equal(reloaded.game.job?.model.teacher, 6)
  assert.deepEqual(reloaded.game, move(branch.game, seq.at(-1)!))
})

test('跨季训练只在接线当季享受加速，下一季的剩余工期和占用天数可核对', () => {
  const prepared = move(
    { ...createGame(), cash: 1e7 },
    buy,
    { type: 'allocation', value: 0.25 },
    { type: 'train', name: 'Long', plan: { ...START_PLAN, tokens: 72 } },
  )
  const routed = move(prepared, {
    type: 'route',
    turns: connect(routingBoard(prepared.seed, prepared.turn).cells),
  })
  const current = trainingStatus(routed)!
  assert.equal(current.left, 3)
  assert.equal(Math.ceil(1 / current.delta), 2)
  assert.equal(current.load, 0.25)
  const second = move(routed, next, pick(2))
  const remaining = trainingStatus(second)!
  assert.equal(remaining.left, 2)
  assert.ok(Math.abs(remaining.days + 90 * current.load - current.days) < 1e-6)
  const third = move(second, next)
  assert.equal(trainingStatus(third)!.left, 1)
  assert.equal(move(third, next).models.length, 1)
})

test('技术演进 · 20 条时间线逐季过滤，实验、试点、设备、语料和研究可追溯', () => {
  assert.equal(timelines.length, 20)
  assert.equal(new Set(timelines.map(t => t.id)).size, timelines.length)
  const covered = new Set(timelines.flatMap(t => t.records.map(e => e.id)))
  assert.ok(covered.size >= 227)
  for (const id of [...trialIds, ...experimentIds, ...corpusIds.slice(1)]) assert.ok(covered.has(id), id)
  for (const chip of ACCELERATORS) {
    if (!chip.milestone) continue
    assert.ok(covered.has(chip.milestone), chip.id)
    const theme = timelineOf(chip.milestone)!
    assert.equal(theme.id, familyOf(chip).toLowerCase(), chip.id)
  }
  for (const tech of TECHS) {
    const e = evidenceFor(tech.id)!
    if ('id' in e) assert.ok(covered.has(e.id as string), tech.id)
  }
  for (let turn = 0; turn <= FINAL_TURN; turn++) {
    const current = timelinesAt(turn)
    assert.ok(current.length)
    assert.deepEqual(
      current.flatMap(t => t.records),
      timelines.flatMap(t => t.records.filter(e => e.turn <= turn)),
    )
    for (const t of current) {
      assert.ok(t.records.length)
      let last = ''
      for (const row of t.records) {
        assert.ok(row.date >= last)
        last = row.date
        assert.ok(timelineOf(row.id, current))
      }
    }
  }
})

test('技术演进 · 回放与撤销重建足迹，关联研究不代替实际实验或部署', () => {
  const start = createGame()
  const action: Action = {
    type: 'experiment',
    id: 'transformer',
    answer: solveExercise('transformer', start.seed),
  }
  const after = play([action])
  assert.deepEqual(appliedAt(after.game, 'transformer'), [{ kind: 'experiment', turn: 0 }])
  const undone = runTrace({ ...after.trace, actions: after.trace.actions.slice(0, -1) })
  assert.deepEqual(appliedAt(undone.game, 'transformer'), [])
  assert.deepEqual(appliedAt(branchAt(play([action, next]), 0).game, 'transformer'), [])
  const mid = { ...start, turn: 25, tech: ['flash'], fleet: install('h100', 0) }
  assert.deepEqual(appliedAt(mid, 'h100'), [])
  assert.deepEqual(appliedAt(mid, 'flash2'), [])
  assert.deepEqual(appliedAt(mid, 'flashattention'), [{ kind: 'research' }])
  assert.deepEqual(appliedAt({ ...mid, turn: 1 }, 'flashattention'), [])
})
