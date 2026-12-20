import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  createCapital,
  financeAction,
  financeView,
  marketMarks,
  rivalValue,
  settleCapital,
  valuationMarks,
  type Capital,
  type FinanceAction,
  type FinanceInput,
} from '../src/finance'
import { getLocale, setLocale } from '../src/i18n'

const initial = getLocale()
afterEach(() => setLocale(initial))

const input: FinanceInput = {
  turn: 0,
  cash: 500_000,
  arr: 0,
  growth: 0,
  users: 0,
  quality: 0,
  trust: 50,
  assets: 0,
  tech: 2,
  team: 1,
}
const mature = { ...input, turn: 8, quality: 50, trust: 65, arr: 50_000_000, margin: 0.3 }
const han = /\p{Script=Han}/u

function bilingual(read: () => string) {
  setLocale('zh')
  const zh = read()
  assert.match(zh, han)
  setLocale('en')
  const en = read()
  assert.doesNotMatch(en, han)
  assert.match(en, /[a-z]/i)
  setLocale('zh')
  assert.equal(read(), zh)
  return en
}

test('估值与市场节点在原对象上随语言变化，标识、链接和报价保持不变', () => {
  for (const mark of [...valuationMarks, ...marketMarks]) {
    const { label, ...metadata } = mark
    const value = rivalValue(mark.actor, mark.turn, marketMarks.includes(mark))
    bilingual(() => {
      const { label: current, ...rest } = mark
      assert.deepEqual(rest, metadata)
      assert.equal(rivalValue(mark.actor, mark.turn, marketMarks.includes(mark)), value)
      return current
    })
    assert.equal(mark.label, label)
  }
})

test('各轮报价和证券名称可切换，所有报价数值、持仓上限及价格历史相同', () => {
  for (let round = 0; round <= 9; round++) {
    const c = { ...createCapital(), round, listed: round === 9 }
    const view = () => financeView(c, { ...mature, turn: 38 })
    const numbers = () => {
      const { stocks, offers, ...metrics } = view()
      return {
        ...metrics,
        stocks: stocks.map(({ name, ...data }) => data),
        offers: offers.map(({ name, reason, ...data }) => ({ ...data, locked: !!reason })),
      }
    }
    setLocale('zh')
    const baseline = numbers()
    setLocale('en')
    assert.deepEqual(numbers(), baseline)
    for (const key of ['stocks', 'offers'] as const) {
      for (const index of view()[key].keys()) bilingual(() => view()[key][index].name)
    }
  }
})

test('中英文融资门槛与拒绝反馈一致，包括 IPO、增发、冷却、增长和持股下限', () => {
  const c = createCapital()
  const check = (
    patch: Partial<FinanceInput>,
    capital: Capital = c,
    id: 'lean' | 'ipo' | 'follow' = 'lean',
  ) =>
    bilingual(() => {
      const i = { ...mature, ...patch }
      const offer = financeView(capital, i).offers.find(o => o.id === id)!
      const result = financeAction(capital, i, { type: 'raise', id })
      assert.equal(result.ok, false)
      assert.equal(result.message, offer.reason)
      return result.message
    })
  assert.match(check({ ...input, tech: 0 }), /research/i)
  assert.match(check({ ...input, cash: 0, tech: 0 }), /¥100K/)
  assert.match(check({ trust: 24 }), /25/)
  assert.match(check({}, { ...c, lastRaise: 7 }), /1 quarter$/)
  assert.match(check({}, { ...c, listed: true, lastRaise: 8 }, 'follow'), /4 quarters/)
  assert.match(check({ tech: 3 }, { ...c, lastTraction: 100_000_000 }), /130%.*50\.9%/)
  assert.match(check({}, { ...c, founder: 0.11 }), /10%/)
  assert.match(check({ turn: 7 }, c, 'ipo'), /8 quarters/)
  assert.match(check({ arr: 49_999_999 }, c, 'ipo'), /¥50M/)
  assert.match(check({ trust: 64 }, c, 'ipo'), /65/)
  assert.match(check({ quality: 49 }, c, 'ipo'), /50/)
  assert.match(check({ margin: 0.29 }, c, 'ipo'), /30%/)
})

test('私募、上市、增发、买卖、借还款和结息只改变回执语言', () => {
  const c = createCapital()
  const actions = [
    { type: 'raise', id: 'lean' },
    { type: 'raise', id: 'scale' },
    { type: 'buy', id: 'CLOUD', shares: 21 },
    { type: 'sell', id: 'CLOUD', shares: 1 },
    { type: 'draw', amount: 10_000 },
    { type: 'repay', amount: 2_500 },
  ] as const
  function step(capital: Capital, i: FinanceInput, action?: FinanceAction) {
    const run = () => (action ? financeAction(capital, i, action) : settleCapital(capital, i))
    setLocale('zh')
    const { message, ...baseline } = run()
    assert.ok(baseline.ok, message)
    const en = bilingual(() => {
      const { message, ...result } = run()
      assert.deepEqual(result, baseline)
      return message
    })
    return { ...baseline, en }
  }
  for (const action of actions.slice(0, 2)) step(c, input, action)
  const ipo = step(c, mature, { type: 'raise', id: 'ipo' })
  step(ipo.capital, { ...mature, turn: 12, arr: 100_000_000 }, { type: 'raise', id: 'follow' })
  const buy = step(c, input, actions[2])
  assert.match(buy.en, /21 shares.*¥1,178\.94/)
  assert.match(step(buy.capital, input, actions[3]).en, /1 share of Cloud.*¥55/)
  const loan = step(c, input, actions[4])
  const partial = step(loan.capital, input, actions[5])
  step(partial.capital, input)
  step(c, input)
  assert.equal(step({ ...c, debt: 200_000, rate: 0.1549 }, { ...input, assets: 5_000_000 }).cashDelta, -7_745)
})

test('异常输入、越限和重复结算都用当前语言拒绝，且不改资产', () => {
  const c = createCapital()
  const invalid: FinanceAction[] = [
    { type: 'raise', id: 'follow' },
    { type: 'draw', amount: -1 },
    { type: 'draw', amount: 100_000 },
    { type: 'repay', amount: 1 },
    { type: 'buy', id: 'CORE', shares: 0.5 },
    { type: 'buy', id: 'CORE', shares: 1_250 },
    { type: 'sell', id: 'CHIP', shares: 1 },
    { type: 'buy', id: 'INVALID', shares: 1 } as unknown as FinanceAction,
    { type: 'invalid' } as unknown as FinanceAction,
  ]
  for (const action of invalid)
    bilingual(() => {
      const r = financeAction(c, input, action)
      assert.equal(r.ok, false)
      assert.equal(r.cashDelta, 0)
      assert.deepEqual(r.capital, createCapital())
      return r.message
    })
  for (const i of [input, { ...input, cash: NaN }]) {
    const closed = { ...c, lastSettle: 0 }
    bilingual(() => settleCapital(closed, i).message)
    bilingual(() => financeAction(closed, i, { type: 'draw', amount: 100 }).message)
  }
})
