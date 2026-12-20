import { isEn, labels } from '../i18n'

export const cap = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v))
export const decimal = (n: number, digits = 1) => Number(n.toFixed(digits))
export const moneyRound = (n: number) => Math.round(n * 100) / 100
export const comma = (n: number) => n.toLocaleString(isEn() ? 'en-US' : 'zh-CN', { maximumFractionDigits: 2 })
export const pct = (v: number, digits = 0) => (v * 100).toFixed(digits) + '%'
export const year = (t: number) => 2017 + Math.floor((t + 1) / 4)
export const qtr = (t: number) => ((t + 1) % 4) + 1
export const when = (t: number) => year(t) + ' Q' + qtr(t)
export const FINAL_TURN = 38
export const short = (n: number, d = 2) => {
  const units = isEn()
    ? ([
        [1e12, 'T'],
        [1e9, 'B'],
        [1e6, 'M'],
        [1e3, 'K'],
      ] as const)
    : ([
        [1e12, '万亿'],
        [1e8, '亿'],
        [1e4, '万'],
      ] as const)
  for (const [scale, unit] of units) {
    if (Math.abs(n) >= scale) return comma(decimal(n / scale, d)) + unit
  }
  return comma(decimal(n, d))
}
export const exactYuan = (n: number) => (n < 0 ? '−' : '') + '¥' + comma(Math.abs(n))
export const yuan = (n: number) => (n < 0 ? '−' : '') + '¥' + short(Math.abs(n))
export const deltaMoney = (n: number) => (n > 0 ? '+' : '') + yuan(n)
export const tokenCount = (n: number) => {
  for (const [scale, unit] of [
    [1e15, 'P'],
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ] as const) {
    if (Math.abs(n) >= scale) return comma(decimal(n / scale, 2)) + unit
  }
  return comma(n)
}
export const channels = labels(
  { api: '按量 API', open: '开放权重', enterprise: '企业订阅' },
  { api: 'Metered API', open: 'Open weights', enterprise: 'Enterprise' },
)
export const routes = { dense: 'Dense', encoder: 'Encoder', moe: 'MoE' }
export const focuses = labels(
  { research: '基础研究', systems: '工程加速', sales: '商业拓展' },
  { research: 'Research', systems: 'Engineering', sales: 'Sales' },
)
export const branches = labels(
  { architecture: '模型架构', systems: '系统工程', data: '数据工程', alignment: '微调对齐' },
  { architecture: 'Architecture', systems: 'Systems', data: 'Data', alignment: 'Alignment' },
)
export const mixes = labels(
  { web: '网页语料', curated: '精选语料', synthetic: '合成混合' },
  { web: 'Web', curated: 'Curated', synthetic: 'Synthetic mix' },
)
export const modes = labels(
  { dp: '数据并行', shard: '模型分片', zero: 'ZeRO' },
  { dp: 'Data parallel', shard: 'Model parallel', zero: 'ZeRO' },
)
export const safeTitle = (s: string, max = 14) =>
  Array.from(
    s
      .normalize('NFC')
      .replace(/[\p{C}<>]/gu, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .slice(0, max)
    .join('')
