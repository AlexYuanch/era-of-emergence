/** 所有货币为人民币元，所有率为小数，例如 0.15 = 15%。 */
export interface FinanceInput {
  turn: number
  cash: number
  arr: number
  growth: number
  users: number
  quality: number // 已验证能力 0~100
  trust: number // 客户信任 0~100
  assets: number // 自有设备当前残值，排除现金和证券
  tech: number // 已完成的研究数
  team?: number // 包括创始人
  openSource?: boolean
  margin?: number // 毛利率，例如 0.5
  seed?: number
  sentiment?: number // 当季融资环境系数，默认 1
}

export type Ticker = 'CORE' | 'CLOUD' | 'CHIP'
export type OfferId = 'lean' | 'scale' | 'ipo' | 'follow'
export interface Capital {
  founder: number
  round: number // 累计私募轮数
  listed: boolean
  debt: number
  rate: number // 在贷本金的加权年利率
  lastRaise: number
  lastTraction: number // 上一轮定价时的经营里程碑，排除现金和金融资产
  lastSettle: number
  raised: number // 累计股权融资到款，含上市与增发
  holdings: Record<Ticker, number> // 股数
  basis: Record<Ticker, number> // 未卖出部分的含费总成本
  realized: number // 累计已实现盈亏
}
export interface Offer {
  id: OfferId
  name: string
  preMoney: number
  amount: number // 发行总额
  fee: number
  net: number // 扣费后到款
  dilution: number
  founderAfter: number
  reason: string // 空串可执行，否则为锁定原因
}
export interface Stock {
  id: Ticker
  name: string
  price: number
  change: number // 季环比
  prices: number[] // 首季至本季的模拟收盘价
  shares: number
  marketValue: number
  pnl: number // 浮动盈亏
  maxBuy: number // 当前最多可买股数
}
export interface FinanceView {
  value: number // 公司股权价值
  multiple: number // ARR 倍数
  business: number // 收入估值
  premium: number // 技术、用户和团队估值
  portfolio: number // 持仓总市值
  nav: number // 净资产 = 货币资金 + 持仓 + 设备残值 - 债务
  interest: number // 当季应付利息
  credit: number // 贷款总授信上限
  available: number // 本季剩余可借
  rate: number // 新贷款报价，年化
  offers: Offer[]
  stocks: Stock[]
  sentiment: number // 综合市场系数
}
export type FinanceAction =
  | { type: 'raise'; id: OfferId }
  | { type: 'draw' | 'repay'; amount: number }
  | { type: 'buy' | 'sell'; id: Ticker; shares: number }
export interface FinanceResult {
  ok: boolean
  capital: Capital
  cashDelta: number
  message: string
}
export type Rival = 'OpenAI' | 'Anthropic'
export interface ValuationMark {
  actor: Rival
  turn: number
  date: string
  usdBillions: number
  label: string
  url: string
  kind: 'official' | 'reported' | 'estimate'
}
