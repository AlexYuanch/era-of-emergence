import { tr } from '../i18n'
import type { Capital, FinanceInput } from './types'

// 各种股权发行共用同一组前置条件。面板依此显示研究入口，不解析已翻译的原因。
export function equityRequirement(c: Capital, i: FinanceInput, value: number) {
  const team = i.team ?? 1
  const wait = c.lastRaise + (c.listed ? 4 : 2) - i.turn
  if (wait > 0)
    return {
      reason: tr(
        '距下次股权融资还有 ' + wait + ' 季',
        `Next equity round in ${wait} ${wait === 1 ? 'quarter' : 'quarters'}`,
      ),
    }
  if (value < 100_000) return { reason: tr('股权价值需达到 10 万元', 'Equity value must reach ¥100K') }
  if (i.trust < 25) return { reason: tr('信任需达到 25', 'Trust must reach 25') }
  if (i.tech < 2 && !(i.tech >= 1 && team >= 2) && i.quality < 8 && i.users < 100) {
    return {
      research: true,
      reason: tr(
        '需完成 2 项研究，或 1 项研究并组建 2 人团队，或模型能力达 8，或用户达 100',
        'Research 2 technologies, research 1 with a team of 2, reach model capability 8, or attract 100 users.',
      ),
    }
  }
  return { reason: '' }
}
