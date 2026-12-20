import assert from 'node:assert/strict'
import test from 'node:test'
import { act, createGame } from '../src/game/engine'
import { exchange, finance, financialInput, labOf, outlook, trainingStatus } from '../src/game/business'
import { FINAL_TURN, moneyRound, when } from '../src/game/format'
import { maxAP, projectSchedule, researchInfo, victories } from '../src/game/ages'
import { branchAt, loadText, MAX_ACTIONS, newSession, runTrace, type Trace } from '../src/game/save'
import { START_PLAN, TECHS, evaluate } from '../src/lab'
import { benchmark } from '../src/game/world'
import type { Action, Fleet, Game } from '../src/game/types'
import { run, type Strategy } from '../scripts/playbook'
import { setLocale } from '../src/i18n'

const gpu: Fleet = { gpu: '1080ti', count: 4, ram: 32, cloud: false }
const buy: Action = { type: 'fleet', fleet: gpu }
const start: Action = { type: 'train', plan: START_PLAN, name: 'Test-80M' }
const pioneer = () => newSession(undefined, undefined, false, false)
const next: Action = { type: 'next' }
const launch: Action = { type: 'deploy', id: 1, channel: 'api', pricing: 1 }
const decline: Action = { type: 'choice', option: 2 }

function move(game: Game, ...actions: Action[]) {
  return actions.reduce((s, a) => {
    const r = act(s, a)
    assert.ok(r.ok, JSON.stringify(a) + ' · ' + r.message)
    return r.game
  }, game)
}
function rejected(s: Game, a: Action) {
  const before = JSON.stringify(s)
  const r = act(s, a)
  assert.equal(r.ok, false)
  assert.strictEqual(r.game, s)
  assert.equal(JSON.stringify(s), before)
  assert.ok(r.message)
}
function example(strategy: Strategy = 'value', expert = false, seed = 20170612) {
  const { game, actions } = run(strategy, seed, expert)
  const trace: Trace = { ...newSession(undefined, seed, expert).trace, actions }
  return { game, trace }
}

test('2017 Q2 · founder, procurement, memory, research boost and rejection without mutation', () => {
  const s = pioneer().game
  assert.equal(s.cash, 500000)
  assert.equal(s.team, 1)
  assert.equal(s.capital.founder, 1)
  assert.equal(when(s.turn), '2017 Q2')
  assert.equal(when(FINAL_TURN), '2026 Q4')
  assert.equal(finance(s).value, s.cash)
  rejected(s, start)
  rejected(s, launch)
  rejected(s, { type: 'research', id: 'mla' })
  for (const f of [
    { ...gpu, gpu: 'h100' },
    { ...gpu, count: 2.5 },
    { ...gpu, ram: 48 },
    { ...gpu, count: 500 },
  ])
    rejected(s, { type: 'fleet', fleet: f })
  const t = TECHS.find(x => x.id === 'ddp')!
  const base = researchInfo(s, t)
  const u = move(s, buy)
  assert.equal(s.fleet.count, 0)
  assert.equal(u.cash, 458048)
  assert.equal(u.ap, 2)
  const discount = researchInfo(u, t)
  assert.equal(discount.cost, Math.ceil(base.cost * 0.6))
  const v = move(u, { type: 'research', id: t.id })
  assert.equal(v.points, u.points - discount.cost)
  rejected(v, { type: 'research', id: t.id })
  rejected(v, { type: 'fleet', fleet: { ...gpu, count: 1 } })
  rejected(v, { ...start, plan: { ...START_PLAN, params: 7 } })
  rejected(v, { ...start, plan: { ...START_PLAN, tokens: 1e-18 } })
  const j = move(v, start)
  assert.equal(j.ap, 0)
  rejected(j, { type: 'audit' })
  rejected(j, launch)
  assert.equal(j.job?.model.quality, evaluate(labOf(v), START_PLAN).quality)
})

test('GPU resale, cloud rental, no double payment and training lock', () => {
  let s = move(createGame(), buy, next, decline)
  const rental = { ...gpu, cloud: true }
  const x = exchange(s, rental)
  assert.ok(x.refund > 0 && x.refund < 41952)
  const originalCash = s.cash
  s = move(s, { type: 'fleet', fleet: rental })
  assert.equal(s.cash, originalCash + x.refund)
  assert.equal(outlook(s).compute, x.rental)
  const expected = outlook(s).cashEnd
  s = move(s, next)
  assert.equal(expected, s.cash)
  assert.equal(outlook(s).compute, exchange(s, rental).rental)
  const released = move(s, { type: 'fleet', fleet: { ...gpu, count: 0 } })
  assert.equal(released.fleet.count, 0)
  assert.equal(released.cash, s.cash)
  assert.equal(outlook(released).compute, 0)
})

test('Multi-quarter training snapshots, allocation, canceling and lost fees', () => {
  const first = move(createGame(), buy)
  const active = move(first, { ...start, plan: { ...START_PLAN, params: 0.32, tokens: 50 } })
  const canceled = move(active, { type: 'cancel' })
  assert.equal(canceled.cash, active.cash)
  assert.ok(canceled.cash < first.cash)
  assert.equal(canceled.job, undefined)
  const slow = move(active, { type: 'allocation', value: 0.25 })
  assert.ok(trainingStatus(slow)!.delta < trainingStatus(active)!.delta)
  const developed = move(active, { type: 'research', id: 'bpe' })
  const s = move(developed, next, decline)
  assert.ok(s.job && s.job.progress > 0 && s.job.progress < 1)
  assert.equal(active.job!.progress, 0)
  rejected(s, { type: 'fleet', fleet: { ...gpu, count: 0 } })
  const trained = move(s, { type: 'focus', focus: 'systems' }, next)
  assert.equal(trained.models.length, 1)
  assert.ok(trained.tech.includes('bpe'))
  assert.ok(!trained.models[0].tech.includes('bpe'))
  assert.equal(trained.models[0].quality, active.job!.model.quality)
})

test('Revenue, financing and expenses reconcile with previews, interest is charged once', () => {
  let s = move(createGame(), buy, start, next)
  rejected(s, next)
  s = move(s, decline, launch)
  const offer = finance(s).offers.find(o => o.id === 'lean')!
  assert.equal(offer.reason, '')
  const before = s.cash
  s = move(s, { type: 'capital', order: { type: 'raise', id: offer.id } })
  assert.equal(s.cash, before + offer.net)
  assert.equal(s.capital.founder, offer.founderAfter)
  rejected(s, { type: 'capital', order: { type: 'raise', id: 'scale' } })
  s = move(
    s,
    { type: 'capital', order: { type: 'draw', amount: 30000 } },
    { type: 'capital', order: { type: 'buy', id: 'CORE', shares: 3 } },
  )
  const f = outlook(s)
  assert.ok(f.income > 0 && f.interest > 0)
  const u = move(s, next)
  const r = u.ledger.at(-1)!
  assert.equal(u.cash, f.cashEnd)
  assert.equal(r.users, f.users)
  assert.equal(r.income, f.income)
  assert.equal(r.expenses, f.wages + f.compute + f.delivery + f.office + f.interest)
  assert.equal(moneyRound(s.cashStart + r.profit + r.capitalFlow), u.cash)
  assert.equal(u.capital.debt, 30000)
  assert.equal(u.capital.holdings.CORE, 3)
  const z = move(
    u,
    { type: 'capital', order: { type: 'sell', id: 'CORE', shares: 3 } },
    { type: 'capital', order: { type: 'repay', amount: 30000 } },
  )
  assert.equal(outlook(z).interest, 0)
  assert.equal(z.capital.holdings.CORE, 0)
})

test('Switching channels does not reprice last quarter’s users before a raise', () => {
  const s = move(createGame(), buy, start, next, decline, launch, next)
  assert.ok(s.users > 0)
  const o = move(s, { ...launch, channel: 'open' })
  assert.equal(financialInput(o).openSource, false)
  assert.equal(finance(o).value, finance(s).value)
  assert.deepEqual(finance(o).offers, finance(s).offers)
  const served = move(o, next)
  assert.equal(financialInput(served).openSource, true)
  const sell = move(served, { ...launch, channel: 'enterprise' })
  assert.ok(outlook(sell).retention < 0.05)
  assert.ok(outlook(sell).returning < outlook(served).returning)
  const expensive = move(s, { ...launch, pricing: 1.6 })
  assert.ok(outlook(expensive).returning < outlook(s).returning)
})

test('A one-off contract changes cash and profit without inflating ARR or creating negative expenses', () => {
  let s = move(createGame(), next, decline, next, next, decline, next)
  const old = s.cash
  s = move(s, { type: 'choice', option: 2 })
  assert.equal(s.cash - old, 60000)
  s = move(s, next)
  const l = s.ledger.at(-1)!
  assert.equal(s.income, 0)
  assert.equal(l.otherIncome, 60000)
  assert.equal(l.expenses, 23000)
  assert.equal(l.profit, 37000)
  assert.equal(l.capitalFlow, 0)
})

test('Age transitions require a policy, grant AP or a catch-up discount and prevent double selection', () => {
  const golden = branchAt(example(), 11).game
  assert.equal(golden.age.grade, 'golden')
  assert.equal(maxAP(golden), 4)
  rejected(golden, next)
  const charter = { type: 'charter', charter: 'academy' } as const
  rejected(move(golden, charter), charter)
  const behind = branchAt(example('idle'), 11).game
  assert.equal(behind.age.grade, 'catchup')
  const x = researchInfo(
    behind,
    TECHS.find(t => t.id === 'causal')!,
  )
  assert.equal(x.cost, Math.ceil(x.base * 0.75))
})

test('Net cash decides survival, valuation requires a strict lead', () => {
  const s = createGame()
  const line = benchmark(FINAL_TURN)
  assert.deepEqual(victories(s, line), [])
  assert.deepEqual(victories(s, line + 1), ['value'])
  assert.deepEqual(victories({ ...s, cash: -0.01 }, line * 2), [])
  const broke = example('idle').game
  assert.equal(broke.status, 'bankrupt')
  assert.ok(broke.turn < FINAL_TURN)
  rejected(broke, next)
  const stale = example('stale').game
  assert.equal(stale.status, 'survived')
  assert.equal(stale.ledger.length, 39)
  assert.equal(stale.turn, 38)
})

for (const path of ['value', 'science', 'ecosystem', 'commerce'] as const) {
  test('Campaign · ' + path + ' · 39 turns, all cash flows and deterministic replay', () => {
    const s = example(path)
    assert.equal(s.game.status, 'won')
    assert.equal(s.game.ledger.length, 39)
    assert.ok(victories(s.game, finance(s.game).value).includes(path))
    assert.equal(s.game.ledger.at(-1)?.value, finance(s.game).value)
    let cash = 500000
    for (const [t, l] of s.game.ledger.entries()) {
      assert.equal(t, l.turn)
      assert.equal(moneyRound(cash + l.profit + l.capitalFlow), l.cash)
      assert.equal(l.profit, l.income + l.otherIncome - l.expenses)
      assert.ok(l.cash >= 0 && l.expenses >= 0 && l.trust >= 0 && l.trust <= 100)
      assert.ok(l.founder > 0 && l.founder <= 1)
      assert.ok(l.feedback && l.news.length)
      cash = l.cash
    }
    assert.deepEqual(loadText(JSON.stringify(s.trace)).game, s.game)
    rejected(s.game, next)
    const challenge = example(path, true)
    assert.equal(challenge.game.ledger.length, 39)
    if (path !== 'value') assert.ok(victories(challenge.game, finance(challenge.game).value).includes(path))
  })
}

test('A branch recreates the selected quarter without changing the original game', () => {
  const session = example('science')
  const end = JSON.stringify(session)
  const start = branchAt(session, 0)
  assert.deepEqual(start.game, createGame())
  const q = branchAt(session, 28)
  assert.equal(when(q.game.turn), '2024 Q2')
  assert.equal(q.game.status, 'playing')
  assert.equal(q.game.cash, session.game.ledger[27].cash)
  assert.equal(q.game.decision?.id, 'cache')
  assert.equal(q.trace.actions.at(-1)?.type, 'next')
  assert.throws(() => branchAt(session, 39))
  assert.equal(JSON.stringify(session), end)
})

test('Malformed and impossible saves are rejected. Serialized balances are never trusted.', () => {
  const trace = newSession('Example').trace
  const load = (p: object) => loadText(JSON.stringify({ ...trace, ...p }))
  assert.equal(load({ cash: 90000000, tech: ['mla'] }).game.cash, 500000)
  assert.throws(() => load({ actions: [start] }))
  assert.throws(() => load({ actions: [{ type: 'research', id: 'made-up' }] }))
  assert.throws(() => load({ actions: Array(MAX_ACTIONS + 1).fill(next) }))
  assert.throws(() => load({ actions: Array(MAX_ACTIONS - 1).fill({ type: 'focus', focus: 'sales' }) }))
  assert.throws(() => load({ seed: -1 }))
  assert.throws(() => load({ format: 'unknown' }))
  assert.throws(() => loadText('invalid'))
  assert.throws(() => loadText(' '.repeat(1000001)))
})

test('Translation and replay preserve every decision, price, score and model', () => {
  const session = example('commerce', false, 0)
  setLocale('en')
  try {
    const translated = runTrace(session.trace)
    const numbers = (g: Game) =>
      g.ledger.map(l => [
        l.cash,
        l.income,
        l.expenses,
        l.value,
        l.users,
        l.trust,
        l.tech,
        l.quality,
        l.founder,
      ])
    assert.deepEqual(numbers(translated.game), numbers(session.game))
    assert.deepEqual(translated.game.models, session.game.models)
    assert.equal(translated.game.name, session.game.name)
    assert.equal(translated.game.status, session.game.status)
    assert.notEqual(translated.game.ledger[0].feedback, session.game.ledger[0].feedback)
  } finally {
    setLocale('zh')
  }
})

test('Post-training carries forward the immutable architecture and applies new alignment once', () => {
  const first = move(pioneer().game, buy, start, next, decline, launch)
  const update = { type: 'tune', parent: 1, recipe: 'align', parallel: 'dp', name: 'adapted' } as const
  rejected(first, update)
  const trained = move(first, { type: 'research', id: 'finetune' })
  const t = move(trained, update)
  assert.equal(t.ap, 0)
  assert.ok(t.job!.workTokens! < START_PLAN.tokens)
  assert.ok(t.job!.cost > 0)
  const result = move(t, next)
  assert.equal(result.live, 1)
  const [base, adapted] = result.models
  assert.equal(adapted.parent, base.id)
  assert.equal(adapted.params, base.params)
  assert.equal(adapted.context, base.context)
  assert.ok(adapted.quality > base.quality)
  assert.ok(!base.tech.includes('finetune') && adapted.tech.includes('finetune'))
  rejected(result, { ...update, name: 'duplicate' })
  rejected(result, { ...update, name: 'refit', parent: 2 })
  rejected(result, { ...update, name: 'reason', recipe: 'reason' })
  const later = branchAt(example('science'), 32).game
  const old = later.models[0]
  assert.ok(!old.tech.includes('mla') && later.tech.includes('mla'))
  const changed = move(later, { ...update, parallel: 'zero', name: 'retrofit' })
  assert.ok(!changed.job!.model.tech.includes('mla'))
  assert.ok(changed.job!.model.tech.includes('sft'))
  const trace = pioneer().trace
  trace.actions = [buy, start, next, decline, launch, { type: 'research', id: 'finetune' }, update, next]
  assert.deepEqual(loadText(JSON.stringify(trace)).game, result)
})

test('Project placement locks on first build, takes time and changes subsequent research or training', async () => {
  const { researchGain } = await import('../src/game/business')
  const source = example('science')
  const cut = source.trace.actions.findIndex(a => a.type === 'project')
  const opening = { ...source.trace, actions: source.trace.actions.slice(0, cut) }
  const s = runTrace(opening).game
  const action = { type: 'project', path: 'science' } as const
  const north = move(s, { ...action, site: 0 })
  const south = move(s, { ...action, site: 1 })
  assert.deepEqual(s.sites, {})
  assert.equal(researchGain(north), researchGain(south))
  assert.equal(north.project!.remaining, 2)
  const upper = move(north, next, decline, next)
  const lower = move(south, next, decline, next)
  assert.equal(upper.stages.science, 1)
  assert.equal(researchGain(upper) - researchGain(lower), 2)
  assert.ok(upper.cash >= 0)
  const second = source.trace.actions.findIndex((a, i) => i > cut && a.type === 'project')
  const advanced = runTrace({ ...opening, actions: source.trace.actions.slice(0, second) }).game
  rejected(advanced, { ...action, site: 1 })
  assert.ok(move(advanced, { ...action, site: 0 }).project)
  const alternative = run('science', source.game.seed, false, 1)
  const variant = loadText(JSON.stringify({ ...source.trace, actions: alternative.actions }))
  assert.equal(variant.game.sites.science, 1)
  assert.ok(variant.game.stages.science === 3)
})

test('The two-quarter README walkthrough can be reproduced from the default seed', () => {
  const opened = move(pioneer().game, buy, { type: 'research', id: 'causal' }, start)
  assert.equal(opened.points, 0)
  assert.equal(opened.ap, 0)
  assert.equal(opened.job?.cost, 2960)
  const summer = move(opened, next)
  assert.equal(summer.cash, 431085)
  assert.equal(summer.decision?.id, 'grad')
  assert.equal(summer.models[0]?.quality, 17)
  const autumn = move(summer, { type: 'choice', option: 0 }, launch, next)
  assert.equal(autumn.users, 727)
  assert.equal(autumn.income, 62020)
  assert.equal(autumn.cash, 462316)
  assert.equal(autumn.points, 36)
})

test('Project deadlines account for the shared slot, first-quarter work, cash already paid and AP', () => {
  const g = createGame()
  const start = projectSchedule(g, 'science')
  assert.deepEqual(start, { work: 7, cost: 3205000000, latestStart: 32, finish: 32, tooLate: false })
  const late = { ...g, turn: 36, stages: { science: 2, ecosystem: 2, commerce: 2 } }
  const science = projectSchedule(late, 'science')
  assert.equal(when(science.latestStart!), '2026 Q2')
  assert.equal(when(science.finish!), '2026 Q4')
  assert.equal(science.tooLate, false)
  assert.equal(projectSchedule({ ...late, ap: 0 }, 'science').tooLate, true)
  assert.equal(when(projectSchedule(late, 'commerce').latestStart!), '2026 Q3')
  const busy: Game = { ...late, project: { path: 'ecosystem', remaining: 1 } }
  assert.equal(projectSchedule(busy, 'science').tooLate, true)
  assert.equal(projectSchedule(busy, 'commerce').tooLate, false)
  assert.deepEqual(projectSchedule(busy, 'ecosystem'), {
    work: 1,
    cost: 0,
    latestStart: null,
    finish: 36,
    tooLate: false,
  })
  const done = { ...g, stages: { ...g.stages, science: 3 } }
  assert.deepEqual(projectSchedule(done, 'science'), {
    work: 0,
    cost: 0,
    latestStart: null,
    finish: null,
    tooLate: false,
  })
})
