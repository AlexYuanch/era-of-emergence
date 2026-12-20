import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createCapital,
  financeView,
  financeAction,
  settleCapital,
  rivalValue,
  valuationMarks,
  marketMarks,
  USD_CNY,
  POSITION_CAP,
  TRADE_FEE,
} from '../src/finance'
import type { Capital, FinanceAction, FinanceInput, FinanceResult } from '../src/finance'
import { act, createGame } from '../src/game/engine'
import { finance, outlook } from '../src/game/business'

function sample(patch: Partial<FinanceInput> = {}): FinanceInput {
  return {
    turn: 0,
    cash: 500_000,
    arr: 0,
    users: 0,
    assets: 0,
    growth: 0,
    quality: 0,
    trust: 50,
    tech: 0,
    team: 1,
    ...patch,
  }
}
function close(actual: number, expected: number, tolerance = 0.00001) {
  assert.ok(Math.abs(actual - expected) < tolerance, [actual, expected].join(' ≠ '))
}
function rejected(result: FinanceResult, capital: Capital) {
  assert.equal(result.ok, false)
  assert.ok(result.message)
  assert.equal(result.cashDelta, 0)
  assert.deepEqual(result.capital, capital)
}

test('财务 · 从 50 万自有资金起步，研究能力、团队、模型或用户可独立解锁天使轮', () => {
  const c = createCapital()
  const start = financeView(c, sample())
  assert.equal(start.value, 500_000)
  assert.ok(start.offers.every(o => o.reason))
  rejected(financeAction(c, sample(), { type: 'raise', id: 'lean' }), c)
  for (const patch of [{ tech: 1, team: 2 }, { tech: 2 }, { quality: 8 }, { users: 100 }]) {
    const i = sample(patch)
    const [lean, scale] = financeView(c, i).offers
    assert.equal(lean.reason, '')
    assert.equal(scale.reason, '')
    assert.ok(scale.net > lean.net)
    assert.ok(scale.dilution > lean.dilution)
    assert.ok(scale.preMoney < lean.preMoney)
  }
})

test('财务 · 股权按投前估值和发行额稀释，手续费由公司承担，冷却后仍需经营增长', () => {
  const start = createCapital()
  const i = sample({ tech: 2 })
  const scale = financeView(start, i).offers[1]
  const action = { type: 'raise', id: 'scale' } as const
  const { ok, capital, cashDelta } = financeAction(start, i, action)
  assert.ok(ok)
  assert.equal(cashDelta, scale.amount - scale.fee)
  assert.equal(cashDelta, capital.raised)
  close(capital.founder, scale.preMoney / (scale.preMoney + scale.amount))
  assert.equal(capital.round, 1)
  assert.equal(start.founder, 1)
  rejected(financeAction(capital, i, action), capital)
  rejected(financeAction(capital, { ...i, turn: 1, tech: 5 }, action), capital)
  rejected(financeAction(capital, { ...i, turn: 2, cash: 1e9, sentiment: 1.6 }, action), capital)
  const next = financeAction(capital, { ...i, turn: 2, tech: 3 }, action)
  assert.ok(next.ok)
  assert.ok(next.capital.founder < capital.founder)
  rejected(financeAction({ ...start, founder: 0.12 }, i, action), { ...start, founder: 0.12 })
})

test('财务 · IPO 检查经营年限、规模、能力、信任和毛利，上市后只允许增发', () => {
  const c = createCapital()
  const i = sample({ turn: 12, arr: 5e7, quality: 50, trust: 65, margin: 0.3 })
  const action = { type: 'raise', id: 'ipo' } as const
  for (const patch of [{ turn: 7 }, { arr: 4.9e7 }, { quality: 49 }, { trust: 64 }, { margin: 0.29 }]) {
    rejected(financeAction(c, { ...i, ...patch }, action), c)
  }
  const ipo = financeAction(c, i, action)
  assert.ok(ipo.ok && ipo.capital.listed)
  assert.equal(ipo.capital.round, 0)
  assert.equal(ipo.cashDelta, ipo.capital.raised)
  assert.deepEqual(
    financeView(ipo.capital, i).offers.map(o => o.id),
    ['follow'],
  )
  const later = { ...i, turn: 16, arr: i.arr * 2 }
  rejected(financeAction(ipo.capital, later, action), ipo.capital)
  rejected(financeAction(ipo.capital, later, { type: 'raise', id: 'scale' }), ipo.capital)
  const follow = { type: 'raise', id: 'follow' } as const
  rejected(financeAction(ipo.capital, { ...later, turn: 15 }, follow), ipo.capital)
  assert.ok(financeAction(ipo.capital, later, follow).ok)
})

test('财务 · 贷款同时增加现金与负债，无循环授信或借款扩仓，超额敞口计息且幂等', () => {
  const c = createCapital()
  const i = sample({ assets: 150_000 })
  const v = financeView(c, i)
  const max = { type: 'draw', amount: v.available } as const
  rejected(financeAction(c, i, { ...max, amount: v.available + 1 }), c)
  const loan = financeAction(c, i, max)
  assert.ok(loan.ok)
  const borrowed = { ...i, cash: i.cash + loan.cashDelta }
  const b = financeView(loan.capital, borrowed)
  assert.equal(b.nav, v.nav)
  assert.equal(b.value, v.value)
  assert.deepEqual(
    b.stocks.map(s => s.maxBuy),
    v.stocks.map(s => s.maxBuy),
  )
  assert.equal(b.available, 0)
  rejected(financeAction(loan.capital, borrowed, { type: 'draw', amount: 1 }), loan.capital)
  const down = { ...borrowed, assets: 0, turn: 1 }
  const annual = loan.capital.debt * loan.capital.rate
  assert.equal(b.interest, Math.ceil(annual / 4))
  const penalty = Math.ceil(
    (annual + (loan.capital.debt - financeView(loan.capital, down).credit) * 0.08) / 4,
  )
  assert.ok(penalty > b.interest)
  const paid = settleCapital(loan.capital, down)
  assert.equal(paid.cashDelta, -penalty)
  rejected(settleCapital(paid.capital, down), paid.capital)
  rejected(financeAction(paid.capital, down, max), paid.capital)
  const repay = { type: 'repay', amount: loan.cashDelta } as const
  rejected(financeAction(loan.capital, { ...borrowed, cash: 1 }, repay), loan.capital)
  const cleared = financeAction(loan.capital, borrowed, repay)
  assert.ok(cleared.ok)
  assert.equal(cleared.capital.debt, 0)
  assert.equal(cleared.capital.rate, 0)
  assert.equal(cleared.cashDelta + loan.cashDelta, 0)
})

test('财务 · 追加贷款按本金加权，部分偿还保留平均年利率', () => {
  const c = createCapital()
  const i = sample()
  const loan = financeAction(c, i, { type: 'draw', amount: 20_000 })
  const better = sample({ turn: 1, trust: 97 })
  const rate = financeView(loan.capital, better).rate
  const another = financeAction(loan.capital, better, { type: 'draw', amount: 10_000 })
  assert.ok(rate < loan.capital.rate)
  close(another.capital.rate, (2 * loan.capital.rate + rate) / 3)
  const partial = financeAction(another.capital, better, { type: 'repay', amount: 15_000 })
  close(partial.capital.rate, another.capital.rate)
  assert.equal(partial.capital.debt, 15_000)
})

test('财务 · 整元利息与可整除的发行总额不产生浮点误差', () => {
  const c = createCapital()
  const loan = { ...c, debt: 200_000, rate: 0.1549 }
  const i = sample({ assets: 5_000_000 })
  assert.equal(financeView(loan, i).interest, 7_745)
  assert.equal(settleCapital(loan, i).cashDelta, -7_745)
  assert.equal(financeView({ ...loan, debt: 200_001 }, i).interest, 7_746)
  const lean = financeView(c, sample({ cash: 100_012 })).offers[0]
  assert.equal(lean.preMoney, 100_012)
  assert.equal(lean.amount, 13_638)
  const scale = financeView(c, sample({ cash: 100_003 })).offers[1]
  assert.equal(scale.preMoney, 90_003)
  assert.equal(scale.amount, 28_422)
})

test('财务 · 含费后恰好达到持仓上限可成交，少一分钱即拒绝', () => {
  const c = createCapital()
  const i = sample({ cash: 4706.94 })
  const order = { type: 'buy', id: 'CLOUD', shares: 21 } as const
  assert.equal(financeView(c, i).stocks[1].maxBuy, 21)
  const bought = financeAction(c, i, order)
  assert.ok(bought.ok)
  assert.equal(bought.cashDelta, -1178.94)
  const v = financeView(bought.capital, { ...i, cash: i.cash + bought.cashDelta })
  assert.equal(v.portfolio, v.nav * POSITION_CAP)
  rejected(financeAction(c, { ...i, cash: 4706.93 }, order), c)
  const large = sample({ seed: 0, turn: 2, cash: 239_666_128_522.83 })
  assert.equal(financeView(c, large).stocks[1].maxBuy, 1_000_486_344)
})

test('财务 · 从主游戏操作到报表，证券和本金只入资本流，利息只扣一次', () => {
  let s = createGame()
  for (const order of [
    { type: 'draw', amount: 64_000 },
    { type: 'repay', amount: 16_000 },
    { type: 'buy', id: 'CLOUD', shares: 21 },
  ] as const) {
    const r = act(s, { type: 'capital', order })
    assert.ok(r.ok)
    assert.equal(r.game.ap, s.ap)
    s = r.game
  }
  const f = outlook(s)
  assert.equal(f.interest, finance(s).interest)
  assert.equal(f.expenses, f.wages + f.compute + f.delivery + f.office + f.interest)
  const next = act(s, { type: 'next' })
  assert.ok(next.ok)
  const row = next.game.ledger[0]
  assert.equal(next.game.cash, f.cashEnd)
  assert.equal(row.capitalFlow, 46_821.06)
  assert.equal(row.profit, -f.expenses)
  close(row.cash, s.cashStart + row.profit + row.capitalFlow)
  assert.equal(next.game.capital.holdings.CLOUD, 21)
  assert.equal(next.game.capital.lastSettle, 0)
})

test('财务 · 整股成交、仓位、买卖手续费与部分卖出成本可逐笔复核', () => {
  const c = createCapital()
  const i = sample()
  const order = { type: 'buy', id: 'CORE', shares: 1000 } as const
  const buy = financeAction(c, i, order)
  assert.ok(buy.ok)
  const principal = 100_000
  assert.equal(-buy.cashDelta, principal * (1 + TRADE_FEE))
  assert.equal(buy.capital.basis.CORE, -buy.cashDelta)
  assert.deepEqual(c, createCapital())
  const next = { ...i, cash: i.cash + buy.cashDelta }
  const after = financeView(buy.capital, next)
  close(after.nav, i.cash - principal * TRADE_FEE)
  assert.equal(after.stocks[0].pnl, -(principal * TRADE_FEE))
  const open = after.stocks[1]
  rejected(
    financeAction(buy.capital, next, { type: 'buy', id: open.id, shares: open.maxBuy + 1 }),
    buy.capital,
  )
  const partial = financeAction(buy.capital, next, { type: 'sell', id: 'CORE', shares: 400 })
  assert.equal(partial.capital.basis.CORE, -buy.cashDelta * 0.6)
  const last = financeAction(partial.capital, next, { type: 'sell', id: 'CORE', shares: 600 })
  assert.equal(last.capital.basis.CORE, 0)
  assert.equal(last.capital.realized, -2 * principal * TRADE_FEE)
  assert.equal(last.cashDelta + partial.cashDelta + buy.cashDelta, last.capital.realized)
  rejected(financeAction(last.capital, next, { ...order, type: 'sell' }), last.capital)
})

test('财务 · 39 季 × 4 个种子 × 三个标的，最大买量合法且同季往返必有损耗', () => {
  for (const seed of [0, 1, 777, 236478]) {
    let prior: number[][] = [[], [], []]
    for (let turn = 0; turn < 39; turn++) {
      const i = sample({ turn, seed, cash: 500_000 * 1.37 ** turn })
      const c = createCapital()
      const { stocks } = financeView(c, i)
      for (const [index, s] of stocks.entries()) {
        assert.deepEqual(s.prices.slice(0, -1), prior[index])
        prior[index] = s.prices
        const order = { type: 'buy', id: s.id, shares: s.maxBuy } as const
        const buy = financeAction(c, i, order)
        assert.ok(buy.ok)
        const next = { ...i, cash: i.cash + buy.cashDelta }
        const held = financeView(buy.capital, next)
        assert.ok(held.portfolio <= held.nav * POSITION_CAP + 0.01)
        assert.equal(held.stocks[index].maxBuy, 0)
        const sell = financeAction(buy.capital, next, { ...order, type: 'sell' })
        assert.ok(sell.ok)
        assert.ok(buy.cashDelta + sell.cashDelta < 0)
        close(sell.capital.realized, buy.cashDelta + sell.cashDelta, 0.0001)
        assert.equal(sell.capital.basis[s.id], 0)
      }
    }
  }
  const price = (seed: number) => financeView(createCapital(), sample({ seed, turn: 38 })).stocks[2].prices
  assert.notDeepEqual(price(0), price(1))
})

test('财务 · 即便逐季预知最优标的，也无法只靠 50 万本金碾压主业', () => {
  // 故意去掉人力、经营和行动点成本。每季任选一个标的满仓买入，下一季卖出，或保持现金。
  for (let seed = 0; seed < 32; seed++) {
    const c = createCapital()
    let cash = 500_000
    for (let turn = 0; turn < 38; turn++) {
      const i = sample({ turn, seed, cash })
      let best = 0
      for (const { id, maxBuy: shares } of financeView(c, i).stocks) {
        const buy = financeAction(c, i, { type: 'buy', id, shares })
        const next = { ...i, turn: turn + 1, cash: cash + buy.cashDelta }
        const sell = financeAction(buy.capital, next, { type: 'sell', id, shares })
        assert.ok(buy.ok && sell.ok)
        close(sell.capital.realized, sell.cashDelta + buy.cashDelta)
        best = Math.max(best, sell.capital.realized)
      }
      cash += best
    }
    assert.ok(cash > 500_000 && cash < 5_000_000)
  }
})

test('财务 · 拒绝异常金额、越权交易和不可用存档，不改变原始数据', () => {
  const c = createCapital()
  const i = sample({ tech: 2 })
  for (const amount of [0, -1, 0.5, NaN, Infinity, 2 ** 54]) {
    for (const type of ['buy', 'sell'] as const) {
      rejected(financeAction(c, i, { type, id: 'CHIP', shares: amount }), c)
    }
    for (const type of ['draw', 'repay'] as const) {
      rejected(financeAction(c, i, { type, amount }), c)
    }
  }
  rejected(financeAction(c, i, { type: 'buy', id: 'FAKE', shares: 1 } as unknown as FinanceAction), c)
  rejected(financeAction(c, { ...i, cash: NaN }, { type: 'raise', id: 'scale' }), c)
  rejected(settleCapital(c, { ...i, assets: -1 }), c)
  assert.deepEqual(c, createCapital())
})

test('财务 · 股权可按三项复算，技术、开源用户、毛利和增长影响估值，终局可超越标杆', () => {
  const c = createCapital()
  const i = sample({
    turn: 38,
    quality: 97,
    trust: 95,
    tech: 30,
    users: 300e6,
    arr: 240e9,
    growth: 0.28,
    margin: 0.72,
    cash: 10e9,
  })
  const v = financeView(c, i)
  assert.equal(v.value, Math.round(v.nav + v.premium + v.business))
  assert.equal(v.business, Math.round(i.arr * v.multiple))
  for (const patch of [
    { growth: -0.1 },
    { trust: 25 },
    { quality: 50 },
    { tech: 3 },
    { users: 0 },
    { arr: 100e9 },
    { margin: 0.12 },
    { sentiment: 0.7 },
  ]) {
    assert.ok(financeView(c, { ...i, ...patch }).value < v.value)
  }
  assert.ok(financeView(c, { ...i, openSource: true }).value > v.value)
  assert.ok(v.value > rivalValue('Anthropic', 38))
  assert.ok(v.value > rivalValue('OpenAI', 38))
  assert.ok(financeView(c, { ...i, arr: 100e9 }).value < rivalValue('Anthropic', 38))
})

test('财务 · 时间节点与季度对应，竞争标杆在新节点公布前不回填，终局口径固定', () => {
  assert.ok(valuationMarks.length >= 17)
  let last = ''
  for (const mark of valuationMarks) {
    const [year, month] = mark.date.split('-').map(Number)
    assert.ok(mark.date >= last)
    assert.equal(mark.turn, (year - 2017) * 4 + Math.floor((month - 1) / 3) - 1)
    assert.equal(new URL(mark.url).protocol, 'https:')
    assert.equal(rivalValue(mark.actor, mark.turn), Math.round(mark.usdBillions * 1e9 * USD_CNY))
    last = mark.date
  }
  assert.equal(rivalValue('Anthropic', 15), 0)
  assert.equal(rivalValue('OpenAI', 34), 500e9 * USD_CNY)
  assert.equal(rivalValue('OpenAI', 38), 852e9 * USD_CNY)
  assert.equal(rivalValue('Anthropic', 37), 965e9 * USD_CNY)
  assert.equal(rivalValue('Anthropic', 38), 13_366_642_276 * 83 * USD_CNY)
})

test('财务 · 市场挑战仅替换终季两项估值，用同一份股本复核两档难度', () => {
  assert.equal(marketMarks.length, 2)
  for (const mark of marketMarks) {
    assert.equal(mark.turn, 38)
    assert.equal(new URL(mark.url).protocol, 'https:')
    for (let turn = 0; turn < 38; turn++) {
      assert.equal(rivalValue(mark.actor, turn, true), rivalValue(mark.actor, turn))
    }
    assert.ok(rivalValue(mark.actor, 38, true) > rivalValue(mark.actor, 38))
  }
  assert.equal(rivalValue('OpenAI', 38, true), 1250e9 * USD_CNY)
  assert.equal(rivalValue('Anthropic', 38, true), Math.round(13_366_642_276 * 155.07 * USD_CNY))
  const contender = sample({
    turn: 38,
    quality: 97,
    trust: 95,
    tech: 30,
    users: 300e6,
    arr: 240e9,
    growth: 0.28,
    margin: 0.72,
    cash: 10e9,
  })
  const c = createCapital()
  const threshold = rivalValue('Anthropic', 38, true)
  assert.ok(financeView(c, contender).value < threshold)
  assert.ok(financeView(c, { ...contender, arr: 420e9 }).value > threshold)
})
