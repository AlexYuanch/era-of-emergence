import { isEn, tr } from '../i18n'
import { exact as money, shareCount } from '../i18n/finance'
import { equityRequirement } from './eligibility'
import type {
  Capital,
  FinanceAction,
  FinanceInput,
  FinanceResult,
  FinanceView,
  Offer,
  OfferId,
  Stock,
  Ticker,
} from './types'

export const TRADE_FEE = 0.0025
export const POSITION_CAP = 0.25

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const round2 = (n: number) => Math.round(n * 100) / 100
const percent = (n: number) => (100 * n).toFixed(1) + '%'

export function createCapital(): Capital {
  return {
    founder: 1,
    round: 0,
    listed: false,
    debt: 0,
    rate: 0,
    lastRaise: -10,
    lastTraction: 0,
    lastSettle: -1,
    raised: 0,
    holdings: { CORE: 0, CLOUD: 0, CHIP: 0 },
    basis: { CORE: 0, CLOUD: 0, CHIP: 0 },
    realized: 0,
  }
}

// 同一局、同一季、同一标的的价格固定，不随打开面板、读档或玩家买卖变化。
function noise(seed: number, turn: number, stream: number): number {
  let x = seed ^ Math.imul(0x9e3779b1, turn + 1) ^ Math.imul(0x85ebca77, stream + 1)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 0x80000000 - 1
}

const securities = [
  {
    id: 'CORE',
    get name() {
      return tr('宽基指数', 'Broad Index')
    },
    start: 100,
    drift: 0.016,
    beta: 0.68,
    risk: 0.047,
  },
  {
    id: 'CLOUD',
    get name() {
      return tr('云计算', 'Cloud')
    },
    start: 56,
    drift: 0.025,
    beta: 1.08,
    risk: 0.125,
  },
  {
    id: 'CHIP',
    get name() {
      return tr('半导体', 'Chips')
    },
    start: 32,
    drift: 0.036,
    beta: 1.5,
    risk: 0.205,
  },
] as const

// 叙事中的宏观周期仅影响收益分布。以下均为平衡参数，并非历史指数点位或个股回报。
const cycle: Record<number, number> = {
  6: -0.11,
  7: 0.08,
  11: -0.21,
  12: 0.145,
  13: 0.07,
  19: -0.08,
  20: -0.14,
  21: -0.07,
  23: 0.095,
  24: 0.08,
  28: 0.075,
  31: -0.045,
  35: 0.075,
  38: -0.05,
}

function pricesFor(input: FinanceInput): Stock[] {
  const seed = input.seed ?? 2026
  return securities.map(({ id, name, start, drift, beta, risk }, index) => {
    const prices: number[] = [start]
    for (let t = 1; t <= Math.min(input.turn, 38); t++) {
      const common = (cycle[t] ?? 0) + 0.115 * noise(seed, t, 0)
      const move = drift + beta * common + risk * noise(seed, t, index + 1)
      prices.push(Math.max(4, round2(prices[t - 1] * (1 + clamp(move, -0.53, 0.58)))))
    }
    const price = prices[prices.length - 1]
    const change = price / (prices[prices.length - 2] ?? price) - 1
    return { id, name, price, prices, change, shares: 0, marketValue: 0, pnl: 0, maxBuy: 0 }
  })
}

// 交易用整数分计算，单边手续费最低一元。
function tradeBill(price: number, shares: number) {
  const gross = Math.round(price * 100) * shares
  const fee = Math.max(100, Math.ceil(gross * TRADE_FEE))
  return { gross, fee, cost: (gross + fee) / 100, proceeds: (gross - fee) / 100 }
}

function maxOrder(price: number, cashCents: number, roomCents: number): number {
  // 手续费也会降低净资产和仓位上限。向下取整的一股边界用同一套成交函数复核。
  if (!Number.isFinite(cashCents) || !Number.isFinite(roomCents)) return 0
  let lo = 0
  let hi = Math.max(
    0,
    Math.floor(Math.min(cashCents, roomCents, Number.MAX_SAFE_INTEGER / 1.01) / Math.round(price * 100)),
  )
  while (lo < hi) {
    const mid = lo + Math.ceil((hi - lo) / 2)
    const { gross, fee } = tradeBill(price, mid)
    if (gross + fee <= cashCents && gross + POSITION_CAP * fee <= roomCents) lo = mid
    else hi = mid - 1
  }
  return lo
}

function stockView(c: Capital, i: FinanceInput) {
  const stocks = pricesFor(i)
  let portfolio = 0
  for (const s of stocks) {
    s.shares = c.holdings[s.id]
    s.marketValue = round2(s.shares * s.price)
    s.pnl = round2(s.marketValue - c.basis[s.id])
    portfolio += s.marketValue
  }
  portfolio = round2(portfolio)
  // 仓位上限只认净流动资金，借款和高估值不能扩大可投额度。
  const cashCents = Math.round(i.cash * 100)
  const heldCents = Math.round(portfolio * 100)
  const roomCents = POSITION_CAP * (cashCents + heldCents - c.debt * 100) - heldCents
  for (const s of stocks) s.maxBuy = maxOrder(s.price, cashCents, roomCents)
  return { portfolio, stocks }
}

function fundamentals(c: Capital, i: FinanceInput, portfolio: number) {
  const quality = clamp(i.quality / 100, 0, 1)
  const trust = clamp(i.trust / 100, 0, 1)
  const growth = clamp(i.growth, -0.6, 0.8)
  const margin = clamp(i.margin ?? 0.45, -1, 1)
  const team = Math.max(0, (i.team ?? 1) - 1)
  const climate = i.turn < 11 ? 0.75 : i.turn < 19 ? 1 : i.turn < 23 ? 0.72 : i.turn < 31 ? 1.1 : 1.25
  const mood = 1 + 0.08 * noise(i.seed ?? 2026, i.turn, 0)
  const sentiment = round2(clamp(climate * mood * (i.sentiment ?? 1), 0.5, 1.65))
  const disclosure = c.listed ? clamp(0.95 + 0.2 * growth + 0.11 * margin, 0.75, 1.15) : 1
  const base = 2.5 + 11.5 * quality ** 1.6 + 7 * trust + 8 * growth + 7 * margin + Math.min(2, i.tech / 12)
  const multiple = round2(clamp(base * sentiment * disclosure, 1.5, 55))
  const nav = round2(i.cash + portfolio + i.assets - c.debt)
  const business = Math.round(i.arr * multiple)
  const ip = (10 ** (quality * 5.25) - 1) * 500_000
  const research = 780_000 * i.tech ** 1.35 + 170_000 * team ** 0.72
  const network = i.users * (i.openSource ? 1800 : 450)
  const premium = Math.round(
    (ip * (i.openSource ? 1.18 : 1) + research + network) * (0.58 + 0.65 * trust) * sentiment,
  )
  const value = Math.max(0, Math.round(nav + business + premium))
  // 贷款凭硬件残值和经常性收入授信，不允许用借来的现金反复质押。
  const credit =
    Math.floor(
      ((80_000 + 0.45 * i.assets + 0.18 * i.arr * clamp(0.6 + margin, 0, 1)) * (0.45 + 0.7 * trust)) / 1000,
    ) * 1000
  const available = Math.max(0, credit - c.debt)
  const rate =
    Math.round(
      clamp(0.16 - 0.095 * trust - 0.034 * (sentiment - 1) - (c.listed ? 0.012 : 0), 0.048, 0.2) * 10000,
    ) / 10000
  // 抵押物贬值或收入下滑导致超额敞口时对超额部分加收 8 个百分点年息。
  const due = (c.debt * c.rate + Math.max(0, c.debt - credit) * 0.08) / 4
  // 加权年息乘回本金时，消除整元边界上由浮点表示带来的额外 1 元。
  const interest = Math.ceil(due - Math.abs(due) * Number.EPSILON * 4)
  return { value, multiple, business, premium, nav, interest, credit, available, rate, sentiment }
}

// 再融资门槛仅跟踪经营指标。融资所得、贷款、证券收益与市场涨跌一概不计。
function traction(i: FinanceInput) {
  return i.arr + i.users * 12 + i.tech * 50_000 + i.quality ** 2 * 300
}

function offersFor(c: Capital, i: FinanceInput, value: number): Offer[] {
  const stages = isEn()
    ? ['Angel', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E', 'Series F']
    : ['天使轮', '种子轮', 'A 轮', 'B 轮', 'C 轮', 'D 轮', 'E 轮', 'F 轮']
  const stage = stages[c.round] ?? tr('成长期', 'Growth')
  const { reason } = equityRequirement(c, i, value)
  const progress = traction(i) / Math.max(1, c.lastTraction)
  const growthLock =
    c.lastTraction > 0 && progress < 1.3
      ? tr('再融资需达到上轮经营指标的 130%，当前 ', 'Reach 130% of last round’s operating score. Now at ') +
        percent(progress)
      : ''
  const ipoLock =
    i.turn < 8
      ? tr('公司须经营满 8 季', 'Operate for at least 8 quarters')
      : i.arr < 50_000_000
        ? tr('ARR 需达到 5000 万元', 'ARR must reach ¥50M')
        : i.trust < 65
          ? tr('信任需达到 65', 'Trust must reach 65')
          : i.quality < 50
            ? tr('模型能力需达到 50', 'Model capability must reach 50')
            : (i.margin ?? 0.45) < 0.3
              ? tr('毛利率需达到 30%', 'Gross margin must reach 30%')
              : ''

  // 先做整数商余分解，避免 0.12 / 0.88 等二进制近似令整除的报价少 1 元。
  function share(n: number, p: number, q: number, round: (x: number) => number) {
    return Math.floor(n / q) * p + round(((n % q) * p) / q)
  }
  function offer(
    id: OfferId,
    name: string,
    stakePct: number,
    discountPct: number,
    feeBps: number,
    lock: string,
  ): Offer {
    const preMoney = share(value, 100 - discountPct, 100, Math.round)
    const amount = share(preMoney, stakePct, 100 - stakePct, Math.floor)
    const fee = share(amount, feeBps, 10_000, Math.ceil)
    const dilution = amount / Math.max(1, amount + preMoney)
    const founderAfter = c.founder * (1 - dilution)
    return {
      id,
      name,
      preMoney,
      amount,
      fee,
      net: amount - fee,
      dilution,
      founderAfter,
      reason:
        reason ||
        lock ||
        (founderAfter < 0.1
          ? tr('交易后创始人持股不得低于 10%', 'The founder must retain at least 10%')
          : ''),
    }
  }
  if (c.listed) return [offer('follow', tr('公开增发', 'Follow-on offering'), 8, 5, 250, growthLock)]
  return [
    offer('lean', stage + tr(' · 小额', ' · Lean'), 12, 0, 200, growthLock),
    offer('scale', stage + tr(' · 扩张', ' · Scale'), 24, 10, 200, growthLock),
    offer('ipo', tr('首次公开发行', 'Initial public offering'), 16, 7, 600, ipoLock),
  ]
}

export function financeView(c: Capital, i: FinanceInput): FinanceView {
  const book = stockView(c, i)
  const metrics = fundamentals(c, i, book.portfolio)
  return { ...metrics, ...book, offers: offersFor(c, i, metrics.value) }
}

function reject(capital: Capital, message: string): FinanceResult {
  return { ok: false, capital, cashDelta: 0, message }
}
function execute(capital: Capital, cashDelta: number, message: string): FinanceResult {
  return { ok: true, capital, cashDelta, message }
}

function invalidInput(c: Capital, i: FinanceInput) {
  return (
    !Number.isSafeInteger(i.turn) ||
    i.turn < 0 ||
    i.turn > 38 ||
    ![
      i.cash,
      i.growth,
      i.quality,
      i.trust,
      i.team ?? 1,
      i.margin ?? 0,
      i.sentiment ?? 1,
      c.founder,
      c.rate,
      c.realized,
      c.lastRaise,
      c.lastSettle,
      c.lastTraction,
    ].every(Number.isFinite) ||
    ![i.arr, i.assets, i.users, i.tech, c.debt, c.raised].every(n => Number.isFinite(n) && n >= 0) ||
    securities.some(
      ({ id }) =>
        !Number.isSafeInteger(c.holdings[id]) ||
        c.holdings[id] < 0 ||
        !Number.isFinite(c.basis[id]) ||
        c.basis[id] < 0,
    )
  )
}

function trade(c: Capital, i: FinanceInput, id: Ticker, shares: number, buy: boolean): FinanceResult {
  if (!Number.isSafeInteger(shares) || shares < 1)
    return reject(c, tr('请填写正整数股数', 'Enter a positive whole number of shares'))
  const stock = stockView(c, i).stocks.find(s => s.id === id)
  if (!stock) return reject(c, tr('该标的不可交易', 'This security is unavailable'))
  if (buy && shares > stock.maxBuy)
    return reject(
      c,
      tr(
        '现金不足或超出净流动资金 25% 仓位上限',
        'Insufficient cash or holdings would exceed 25% of net liquid assets',
      ),
    )
  if (!buy && shares > stock.shares) return reject(c, tr('可用持仓不足', 'Not enough shares to sell'))
  const { cost, proceeds } = tradeBill(stock.price, shares)
  const change = buy ? shares : -shares
  const holdings = { ...c.holdings, [id]: stock.shares + change }
  const applied = buy ? 0 : round2(c.basis[id] * (shares / stock.shares))
  const basis = { ...c.basis, [id]: round2(c.basis[id] + (buy ? cost : -applied)) }
  const realized = buy ? c.realized : round2(c.realized + proceeds - applied)
  const delta = buy ? -cost : proceeds
  const quantity = shareCount(shares)
  const amount = money(Math.abs(delta))
  return execute(
    { ...c, holdings, basis, realized },
    delta,
    tr(
      (buy ? '买入' : '卖出') + stock.name + ' ' + quantity + (buy ? '，支出 ' : '，到账 ') + amount,
      `${buy ? 'Bought' : 'Sold'} ${quantity} of ${stock.name} · ${buy ? 'Paid' : 'Received'} ${amount}`,
    ),
  )
}

export function financeAction(c: Capital, i: FinanceInput, action: FinanceAction): FinanceResult {
  if (invalidInput(c, i)) return reject(c, tr('财务数据无效', 'Invalid financial data'))
  if (i.turn <= c.lastSettle) return reject(c, tr('本季已结算', 'This quarter has already closed'))
  switch (action.type) {
    case 'buy':
    case 'sell':
      return trade(c, i, action.id, action.shares, action.type === 'buy')
    case 'draw':
    case 'repay': {
      const { amount } = action
      if (!Number.isSafeInteger(amount) || amount < 1)
        return reject(c, tr('请填写正整数金额', 'Enter a positive amount in whole yuan'))
      if (action.type === 'repay') {
        if (amount > i.cash || amount > c.debt)
          return reject(
            c,
            tr('还款额超出现金或未偿本金', 'Repayment exceeds available cash or outstanding principal'),
          )
        const debt = c.debt - amount
        return execute(
          { ...c, debt, rate: debt ? c.rate : 0 },
          -amount,
          tr('偿还本金 ', 'Principal repaid · ') + money(amount),
        )
      }
      const v = financeView(c, i)
      if (amount > v.available) return reject(c, tr('超出当前可用授信', 'Amount exceeds available credit'))
      const debt = c.debt + amount
      const rate = (c.rate * c.debt + v.rate * amount) / debt
      return execute(
        { ...c, debt, rate },
        amount,
        tr('贷款到账 ', 'Borrowed ') +
          money(amount) +
          tr('，新借款年息 ', ' · Annual rate on this loan ') +
          percent(v.rate),
      )
    }
    case 'raise': {
      const offer = financeView(c, i).offers.find(o => o.id === action.id)
      if (!offer || offer.reason)
        return reject(
          c,
          offer?.reason || tr('本阶段没有该融资方案', 'This offer is unavailable at this stage'),
        )
      const listed = c.listed || offer.id === 'ipo'
      const next = {
        ...c,
        founder: offer.founderAfter,
        listed,
        round: c.round + (listed ? 0 : 1),
        lastRaise: i.turn,
        lastTraction: traction(i),
        raised: c.raised + offer.net,
      }
      return execute(
        next,
        offer.net,
        offer.name +
          tr('到账 ', ' · Received ') +
          money(offer.net) +
          tr('，创始人持股 ', ' · Founder stake ') +
          percent(offer.founderAfter),
      )
    }
    default:
      return reject(c, tr('未知金融操作', 'Unknown financial action'))
  }
}

/** 在季度结算中只应用一次 cashDelta。利息预览已包含在 financeView，勿重复扣除。 */
export function settleCapital(c: Capital, i: FinanceInput): FinanceResult {
  if (invalidInput(c, i)) return reject(c, tr('财务数据无效', 'Invalid financial data'))
  if (i.turn <= c.lastSettle) return reject(c, tr('本季已结算', 'This quarter has already closed'))
  const { interest } = financeView(c, i)
  return execute(
    { ...c, lastSettle: i.turn },
    interest ? -interest : 0,
    interest
      ? tr('支付利息 ', 'Interest paid · ') + money(interest)
      : tr('本季无利息', 'No interest due this quarter'),
  )
}
