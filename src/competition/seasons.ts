import { tr } from '../i18n'
import type { Action, Game } from '../game/types'
import { newSession, runTrace, type Trace } from '../game/save'
import { ACCELERATORS } from '../lab'
import frozen from './official.json'

export const RULES = 'eoe-arena-1.0'
export const official = frozen as Trace
export const chapters = ['attention', 'scale', 'chat', 'embargo', 'open', 'reason'] as const
export type Chapter = (typeof chapters)[number]
export type Season = 'career' | Chapter | `week-${string}`
export type Entry = { rules: string; season: Season; trace: Trace }
export function entry(trace: Trace, season: Season = 'career'): Entry {
  return { rules: RULES, season, trace }
}

const day = 86400000
export function week(date = new Date()): Season {
  const monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * day)
  return `week-${monday.toISOString().slice(0, 10)}`
}
export function weekIndex(season: string) {
  return Math.floor(Date.parse(season.slice(5)) / (7 * day))
}
export function isSeason(id: unknown): id is Season {
  if (typeof id !== 'string') return false
  if (id === 'career' || chapters.some(c => c === id)) return true
  if (!/^week-2\d{3}-\d\d-\d\d$/.test(id)) return false
  const d = new Date(id.slice(5))
  return Number.isFinite(d.getTime()) && week(d) === id
}
export const weeklyRules = ['open', 'rent', 'license', 'bootstrap', 'small', 'vintage'] as const
export function weeklyRule(id: string) {
  return weeklyRules[weekIndex(id) % weeklyRules.length]
}
export function weeklySeed(id: string) {
  return Math.imul(weekIndex(id), 2654435761) >>> 0
}

export function seasonInfo(id: Season) {
  const data = {
    career: [
      0,
      38,
      tr('生涯模式', 'Career'),
      tr('从第一张显卡，到通用人工智能。', 'From your first GPU to general intelligence.'),
      tr('39 季 · 四条胜利路线', '39 quarters · Four paths to victory'),
      '',
    ],
    attention: [
      0,
      3,
      tr('注意力革命', 'Attention revolution'),
      tr(
        '自注意力让序列训练可以并行。赶在首代 GTP 之前，训练自己的 Transformer。',
        'Self-attention makes parallel training possible. Finish a Transformer before the first GTP.',
      ),
      tr('仅 Dense · 最多 8 颗芯片', 'Dense only · Up to 8 chips'),
      'https://arxiv.org/abs/1706.03762',
    ],
    scale: [
      11,
      14,
      tr('参数竞赛', 'The scale race'),
      tr(
        'GTP-3 将少样本学习推向千亿参数。用有限预算复现这条路线。',
        'GTP-3 brought few-shot learning to the 100B scale. Match that scale on a fixed budget.',
      ),
      tr('禁股权融资 · 最多 512 颗芯片', 'No equity funding · Up to 512 chips'),
      'https://arxiv.org/abs/2005.14165',
    ],
    chat: [
      19,
      22,
      tr('对话革命', 'The chat race'),
      tr(
        '对话助手走向公众。用指令微调打磨产品，接住首波流量。',
        'Chat previews reach the public. Turn instruction tuning into a mass-market product.',
      ),
      tr('只发 API · 最多 1,024 颗芯片', 'API releases only · Up to 1,024 chips'),
      'https://openai.com/index/chatgpt/',
    ],
    embargo: [
      23,
      26,
      tr('算力封锁', 'Supply squeeze'),
      tr(
        '先进芯片出口限制升级。迁移现有集群，用本土芯片完成前沿训练。',
        'Export controls tighten. Migrate to domestic chips and train a frontier model.',
      ),
      tr('仅 NPU 可训练或结算 · 上限 1,024 颗', 'NPU only for training and settlement · Max 1,024'),
      'https://www.bis.gov/node/20219',
    ],
    open: [
      27,
      30,
      tr('开源战争', 'Open weights'),
      tr(
        'Lamma 3.1 开放权重，开发者有了更多选择。把新系列交给社区。',
        'Lamma 3.1 opens its weights. Win developers by sharing a new model family.',
      ),
      tr('只发开放权重 · 禁用云租', 'Open releases only · No rentals'),
      'https://ai.meta.com/blog/meta-llama-3-1/',
    ],
    reason: [
      31,
      34,
      tr('推理革命', 'Reasoning frontier'),
      tr(
        '强化学习改变推理模型。用专家路由和低成本部署压缩开支。',
        'Reinforcement learning reshapes reasoning. Use expert routing and efficient serving to cut costs.',
      ),
      tr('最多 8,192 颗芯片 · 不可训练编码器', 'Up to 8,192 chips · No encoder training'),
      'https://arxiv.org/abs/2501.12948',
    ],
  } as const
  const special = {
    open: tr('只发开放权重', 'Open releases only'),
    rent: tr('硬件仅可云租', 'Rent all compute'),
    license: tr('预训练只用签约授权库', 'Pretrain on licensed data only'),
    bootstrap: tr('禁止股权融资与借款', 'No equity or loans'),
    small: tr('最多两颗芯片', 'Two-chip limit'),
    vintage: tr('仅可用首季硬件', 'Launch-quarter hardware only'),
  }
  const [start, end, title, story, restriction, url] = id.startsWith('week-')
    ? ([
        0,
        3,
        tr('每周挑战', 'Weekly challenge'),
        id.slice(5) + ' · UTC',
        special[weeklyRule(id)],
        '',
      ] as const)
    : data[id as keyof typeof data]
  return { id, start, end, title, story, restriction, url }
}
export function seasonName(id: Season) {
  const s = seasonInfo(id)
  return s.title + (id.startsWith('week-') ? ' · ' + id.slice(5) : '')
}

// Historical starts are prefixes of a single frozen, replayable standard career.
export function prefix(trace: Trace, turns: number): Trace {
  let end = 0
  while (turns > 0 && end < trace.actions.length) if (trace.actions[end++].type === 'next') turns--
  if (turns) throw Error(tr('季度超出存档范围', 'Quarter beyond available history'))
  return { ...trace, actions: trace.actions.slice(0, end) }
}
export function startingTrace(id: Season, name: string) {
  if (id.startsWith('week-')) return newSession(name, weeklySeed(id)).trace
  return { ...prefix(official, seasonInfo(id).start), company: name }
}
export function startSeason(id: Season, name: string) {
  return runTrace(startingTrace(id, name))
}
export function restriction(id: Season, g: Game, a: Action): string {
  if (id === 'career') return ''
  const info = seasonInfo(id)
  if (g.turn > info.end) return tr('本次挑战已经结束', 'Challenge finished')
  const f = a.type === 'fleet' ? a.fleet : g.fleet
  const chip = ACCELERATORS.find(x => x.id === f.gpu)
  const opening = a.type === 'sprint'
  const channel = a.type === 'deploy' || opening || a.type === 'pilot' ? a.channel : null
  const train = a.type === 'train' || a.type === 'tune' || a.type === 'distill'
  const raise = a.type === 'capital' && a.order.type === 'raise'
  const rule = id.startsWith('week-') ? weeklyRule(id) : null
  if (
    (id === 'attention' &&
      (f.count > 8 ||
        (a.type === 'train' && a.plan.route !== 'dense') ||
        (opening && channel === 'enterprise'))) ||
    (id === 'scale' && (f.count > 512 || raise)) ||
    (id === 'chat' && (f.count > 1024 || (channel && channel !== 'api'))) ||
    (id === 'embargo' &&
      (f.count > 1024 ||
        ((train || a.type === 'next' || a.type === 'fleet') && (!f.count || chip?.family !== 'NPU')))) ||
    (id === 'open' && (f.cloud || (channel && channel !== 'open'))) ||
    (id === 'reason' && (f.count > 8192 || (a.type === 'train' && a.plan.route === 'encoder'))) ||
    (rule === 'open' && channel && channel !== 'open') ||
    (rule === 'rent' && (opening || (f.count > 0 && !f.cloud))) ||
    (rule === 'license' && (opening || (a.type === 'train' && a.plan.source !== 'licensed'))) ||
    (rule === 'bootstrap' && (raise || (a.type === 'capital' && a.order.type === 'draw'))) ||
    (rule === 'small' && (f.count > 2 || (opening && channel !== 'open'))) ||
    (rule === 'vintage' && f.count && chip?.turn !== 0)
  )
    return info.restriction
  return ''
}
