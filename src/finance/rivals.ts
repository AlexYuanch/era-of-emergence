import { tr } from '../i18n'
import type { Rival, ValuationMark } from './types'

/** 固定游戏汇率，方便跨季度横向比较。 */
export const USD_CNY = 7
const dealroom = 'https://app.dealroom.co/companies/openai'
const forge = 'https://forgeglobal.com/anthropic_ipo/'
// 招股书所列，含同步私募与承销商全部超额配售。两种模式固定股本，仅切换股价。
const antShares = 13_366_642_276

/**
 * 只读参考节点，金额单位十亿美元。同季出现多个价格时保留一个节点。
 * 优先使用公司确认的融资结果。发行价、二级转让与情景值分别注明。
 * 不将合作方出资、捐赠承诺或尚在洽谈的报价直接视为股权估值。
 */
export const valuationMarks: readonly ValuationMark[] = [
  {
    actor: 'OpenAI',
    turn: 0,
    date: '2017-06',
    usdBillions: 0.1,
    get label() {
      return tr('非营利阶段 · 游戏模拟竞争规模', 'Nonprofit phase · simulated rival value')
    },
    kind: 'estimate',
    url: 'https://openai.com/index/introducing-openai/',
  },
  {
    actor: 'OpenAI',
    turn: 7,
    date: '2019-03',
    usdBillions: 0.5,
    get label() {
      return tr('种子轮 · Dealroom 估计', 'Seed round · Dealroom estimate')
    },
    kind: 'reported',
    url: dealroom,
  },
  {
    actor: 'OpenAI',
    turn: 15,
    date: '2021-01',
    usdBillions: 14,
    get label() {
      return tr('股份转让 · Dealroom 估计', 'Secondary sale · Dealroom estimate')
    },
    kind: 'reported',
    url: dealroom,
  },
  {
    actor: 'Anthropic',
    turn: 16,
    date: '2021-05-28',
    usdBillions: 0.62311,
    get label() {
      return tr('A 轮 · Forge 记录', 'Series A · Forge data')
    },
    kind: 'reported',
    url: forge,
  },
  {
    actor: 'Anthropic',
    turn: 23,
    date: '2023-02-03',
    usdBillions: 4.02,
    get label() {
      return tr('B 系列股权 · Forge 记录', 'Series B equity · Forge data')
    },
    kind: 'reported',
    url: forge,
  },
  {
    actor: 'OpenAI',
    turn: 24,
    date: '2023-04-28',
    usdBillions: 28,
    get label() {
      return tr('股份交易 · 媒体报道区间中点', 'Share sale · midpoint of reported range')
    },
    kind: 'reported',
    url: 'https://techcrunch.com/2023/04/28/openai-funding-valuation-chatgpt/',
  },
  {
    actor: 'Anthropic',
    turn: 24,
    date: '2023-05-23',
    usdBillions: 4.55,
    get label() {
      return tr('C 轮 · Forge 记录', 'Series C · Forge data')
    },
    kind: 'reported',
    url: forge,
  },
  {
    actor: 'Anthropic',
    turn: 26,
    date: '2023-10-27',
    usdBillions: 14.55,
    get label() {
      return tr('D-1 轮 · Forge 记录', 'Series D-1 · Forge data')
    },
    kind: 'reported',
    url: forge,
  },
  {
    actor: 'OpenAI',
    turn: 27,
    date: '2024-02-16',
    usdBillions: 80,
    get label() {
      return tr('股份转让 · 媒体报道下限', 'Secondary sale · low end of reported range')
    },
    kind: 'reported',
    url: 'https://finance.yahoo.com/news/1-openai-valued-80-billion-225756657.html',
  },
  {
    actor: 'Anthropic',
    turn: 27,
    date: '2024-03-27',
    usdBillions: 18.4,
    get label() {
      return tr('D-2 / D-3 轮 · Forge 记录', 'Series D-2 / D-3 · Forge data')
    },
    kind: 'reported',
    url: forge,
  },
  {
    actor: 'OpenAI',
    turn: 30,
    date: '2024-10-02',
    usdBillions: 157,
    get label() {
      return tr('融资公告 · 投后估值', 'Funding announcement · post-money valuation')
    },
    kind: 'official',
    url: 'https://openai.com/index/scale-the-benefits-of-ai/',
  },
  {
    actor: 'Anthropic',
    turn: 31,
    date: '2025-03-03',
    usdBillions: 61.5,
    get label() {
      return tr('E 轮 · 投后估值', 'Series E · post-money valuation')
    },
    kind: 'official',
    url: 'https://www.anthropic.com/news/anthropic-raises-series-e-at-usd61-5b-post-money-valuation',
  },
  {
    actor: 'OpenAI',
    turn: 31,
    date: '2025-03-31',
    usdBillions: 300,
    get label() {
      return tr('融资公告 · 投后估值', 'Funding announcement · post-money valuation')
    },
    kind: 'official',
    url: 'https://openai.com/index/march-funding-updates/',
  },
  {
    actor: 'Anthropic',
    turn: 33,
    date: '2025-09-02',
    usdBillions: 183,
    get label() {
      return tr('F 轮 · 投后估值', 'Series F · post-money valuation')
    },
    kind: 'official',
    url: 'https://www.anthropic.com/news/anthropic-raises-series-f-at-usd183b-post-money-valuation',
  },
  {
    actor: 'OpenAI',
    turn: 34,
    date: '2025-10-28',
    usdBillions: 500,
    get label() {
      return tr('重组 · 按微软持股比例推算', 'Restructuring · implied by Microsoft’s stake')
    },
    kind: 'estimate',
    url: 'https://openai.com/index/next-chapter-of-microsoft-openai-partnership/',
  },
  {
    actor: 'Anthropic',
    turn: 35,
    date: '2026-02-12',
    usdBillions: 380,
    get label() {
      return tr('G 轮 · 投后估值', 'Series G · post-money valuation')
    },
    kind: 'official',
    url: 'https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation',
  },
  {
    actor: 'OpenAI',
    turn: 35,
    date: '2026-03-31',
    usdBillions: 852,
    get label() {
      return tr('融资公告 · 投后估值', 'Funding announcement · post-money valuation')
    },
    kind: 'official',
    url: 'https://openai.com/index/accelerating-the-next-phase-ai/',
  },
  {
    actor: 'Anthropic',
    turn: 36,
    date: '2026-05-28',
    usdBillions: 965,
    get label() {
      return tr('H 轮 · 投后估值', 'Series H · post-money valuation')
    },
    kind: 'official',
    url: 'https://www.anthropic.com/news/series-h',
  },
  {
    actor: 'Anthropic',
    turn: 38,
    date: '2026-11-20',
    usdBillions: (antShares * 83) / 1e9,
    get label() {
      return tr('IPO · 按发行价与超额配售后股本推算', 'IPO price × shares after overallotment')
    },
    kind: 'estimate',
    url: 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm',
  },
]

/** 市场挑战仅覆盖 2026 Q4 两家公司的终局报价。行情快照和媒体报道均不代表年末收盘。 */
export const marketMarks: readonly ValuationMark[] = [
  {
    actor: 'OpenAI',
    turn: 38,
    date: '2026-11-06',
    usdBillions: 1250,
    get label() {
      return tr('新一轮首笔交割 · 媒体报道估值', 'First close of new round · reported valuation')
    },
    kind: 'reported',
    url: 'https://sg.finance.yahoo.com/news/openai-completes-us-11-bil-205707612.html',
  },
  {
    actor: 'Anthropic',
    turn: 38,
    date: '2026-12-18',
    usdBillions: (antShares * 155.07) / 1e9,
    get label() {
      return tr('12 月 18 日收盘价 × IPO 超配后股本', 'Dec 18 close × shares after IPO overallotment')
    },
    kind: 'estimate',
    url: 'https://finance.yahoo.com/quote/ANT/history/',
  },
]

/** 只取当季及之前最近的节点，尚无记录的公司显示 0，不向过去插入未来融资信息。 */
export function rivalValue(actor: Rival, turn: number, market = false): number {
  const final = market && marketMarks.find(mark => mark.actor === actor && turn >= mark.turn)
  if (final) return Math.round(final.usdBillions * 1e9 * USD_CNY)
  let result = 0
  for (const mark of valuationMarks) {
    if (mark.turn > turn) break
    if (mark.actor === actor) result = mark.usdBillions
  }
  return Math.round(result * 1e9 * USD_CNY)
}
