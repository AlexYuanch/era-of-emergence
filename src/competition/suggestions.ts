import type { Action, Game } from '../game/types'
import { act } from '../game/engine'
import { tr } from '../i18n'
import { restriction, weeklyRule, type Season } from './seasons'

// Optional shortcuts use exactly one regular command. No funds or AP are granted here.
export function suggestions(id: Season, g: Game) {
  const list: { action: Action; label: string }[] = []
  function suggest(action: Action, label: string) {
    if (!restriction(id, g, action) && act(g, action).ok) list.push({ action, label })
  }
  function fleet(gpu: string, count: number, cloud = false) {
    suggest(
      { type: 'fleet', fleet: { gpu, count, ram: 64, cloud } },
      count + ' × ' + gpu.toUpperCase() + (cloud ? tr(' · 云租', ' · Rent') : ''),
    )
  }
  function train(params: number, tokens: number, context: number, moe = false, licensed = false) {
    suggest(
      {
        type: 'train',
        name: '',
        plan: {
          route: moe ? 'moe' : 'dense',
          params,
          tokens,
          context,
          parallel: g.tech.includes('zero') ? 'zero' : 'dp',
          data: licensed || g.turn >= 11 ? 'curated' : 'web',
          ...(licensed && { source: 'licensed' }),
        },
      },
      (moe ? 'MoE ' : 'Dense ') + params + 'B · ' + tokens + 'B tokens',
    )
  }
  if (id === 'career') {
    if (g.turn === 0) suggest({ type: 'sprint', channel: 'api' }, tr('接口试发 · 3 AP', 'API pilot · 3 AP'))
    return list
  }
  if (!g.turn) {
    const w = id.startsWith('week-') ? weeklyRule(id) : null
    if (!g.fleet.count) fleet('1080ti', w === 'small' ? 2 : 4, w === 'rent')
    suggest({ type: 'research', id: 'bpe' }, tr('研究 BPE', 'Research BPE'))
    if (!g.models.length) {
      if (w) train(0.16, 3.2, 512, false, true)
      else train(0.35, 7, 512)
    }
  }
  if (id === 'scale') {
    if (g.fleet.count < 512) fleet('v100', 512)
    suggest(
      { type: 'facility', facility: { center: 1, storage: 1 } },
      tr('升级托管机柜与 NVMe', 'Colocation + NVMe'),
    )
    if (g.high.params < 100) train(100, 500, 512)
    if (g.job && g.focus !== 'systems')
      suggest({ type: 'focus', focus: 'systems' }, tr('工程加速', 'Engineering focus'))
    if (g.job && g.allocation !== 1)
      suggest({ type: 'allocation', value: 1 }, tr('全部算力用于训练', 'All compute to training'))
  }
  if (id === 'chat') {
    suggest({ type: 'research', id: 'rlhf' }, 'RLHF')
    suggest({ type: 'research', id: 'scale' }, tr('研究规模定律', 'Scaling laws'))
    if (g.models.at(-1)!.turn < 19) train(12, 240, 2048)
    if (g.fleet.count < 1024) fleet('a100', 1024)
  }
  if (id === 'embargo') {
    if (!g.fleet.gpu.startsWith('ascend')) fleet('ascend-910', 1024)
    if (g.high.params < 70) train(70, 1400, 4096)
  }
  if (id === 'open' && g.turn < 30) train(20 + (g.turn - 27) * 5, 400 + (g.turn - 27) * 100, 4096)
  if (id === 'reason' && g.models.at(-1)!.turn < 31) train(45, 580, 8192, true)
  const m = g.models.at(-1)
  if (m && m.id !== g.live) {
    const open = id === 'open' || (id.startsWith('week-') && weeklyRule(id) === 'open')
    suggest(
      { type: 'deploy', id: m.id, channel: open ? 'open' : 'api', pricing: 0.65 },
      (open ? tr('开放 ', 'Open ') : 'API · ') + m.name + ' · 65%',
    )
  }
  if (g.live && id !== 'scale' && id !== 'reason') {
    if (g.focus !== 'sales') suggest({ type: 'focus', focus: 'sales' }, tr('商业拓展', 'Sales focus'))
    suggest({ type: 'campaign' }, tr('渠道推广', 'Campaign'))
  }
  return list
}
