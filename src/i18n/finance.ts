import { isEn, tr } from './index'

/** 成交回执和订单明细显示完整金额，保留非整元金额的两位小数。 */
export function exact(n: number) {
  return (
    (n < 0 ? '−' : '') +
    '¥' +
    Math.abs(n).toLocaleString(isEn() ? 'en-US' : 'zh-CN', {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  )
}

export function shareCount(n: number) {
  return n.toLocaleString(isEn() ? 'en-US' : 'zh-CN') + tr(' 股', n === 1 ? ' share' : ' shares')
}
