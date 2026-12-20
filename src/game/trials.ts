import { history } from '../history'
import { tr } from '../i18n'
import { ACCELERATORS, familyOf } from '../lab'
import { when } from './format'
import type { Game, Fleet, Channel, Release } from './types'

/** A trial is a reversible operating choice, distinct from an immutable model recipe.
 * All trade-offs are fictional campaign balancing. The source only dates the inspiration. */
type Rule = {
  topic: 'systems' | 'service' | 'market'
  cost: number
  label: string
  en: string
  family?: ReturnType<typeof familyOf>
  count?: number
  devices?: readonly string[]
  hardware?: string
  storage?: number
  channel?: Channel
  context?: number
  maxParams?: number
  generation?: boolean
  tech?: string
  gain: Partial<Record<'training' | 'serving' | 'demand' | 'price', number>>
}
const rules = {
  multimodel: {
    topic: 'market',
    cost: 3,
    label: '多任务演示',
    en: 'Multi-task demo',
    gain: { demand: 15, serving: -12 },
  },
  onnx: {
    topic: 'service',
    cost: 5,
    label: '跨框架交付',
    en: 'Portable inference',
    gain: { serving: 16, price: -4 },
  },
  horovod: {
    topic: 'systems',
    cost: 5,
    label: '跨机同步',
    en: 'Multi-host training',
    count: 8,
    gain: { training: 24, serving: -10 },
  },
  'tpu-edge': {
    topic: 'service',
    cost: 5,
    label: '端侧预处理',
    en: 'Edge preprocessing',
    maxParams: 0.35,
    gain: { serving: 22, price: -6 },
  },
  sbert: {
    topic: 'market',
    cost: 6,
    label: '企业向量检索',
    en: 'Semantic search',
    channel: 'enterprise',
    gain: { demand: 28, serving: -16 },
  },
  inf1: {
    topic: 'service',
    cost: 7,
    label: '推理分流',
    en: 'Inference offload',
    channel: 'api',
    gain: { serving: 36, price: -13 },
  },
  deepspeed: {
    topic: 'systems',
    cost: 7,
    label: '优化器卸载',
    en: 'Optimizer offload',
    storage: 1,
    tech: 'zero',
    gain: { training: 30, serving: -13 },
  },
  rag: {
    topic: 'market',
    cost: 8,
    label: '知识库问答',
    en: 'Grounded Q&A',
    tech: 'retrieve',
    storage: 1,
    gain: { price: 16, serving: -19 },
  },
  'zero-infinity': {
    topic: 'systems',
    cost: 10,
    label: '分层卸载',
    en: 'Tiered offload',
    storage: 2,
    tech: 'zero',
    gain: { training: 47, serving: -23 },
  },
  copilot: {
    topic: 'market',
    cost: 8,
    label: '编辑器插件',
    en: 'Editor extension',
    channel: 'api',
    tech: 'code',
    generation: true,
    gain: { demand: 34, price: -9 },
  },
  palm: {
    devices: ['tpu-v4', 'tpu-v5e', 'tpu-v5p', 'tpu-v6e', 'tpu7x'],
    hardware: 'TPU v4+',
    topic: 'systems',
    cost: 8,
    label: '跨 Pod 并行',
    en: 'Multi-pod scheduling',
    family: 'TPU',
    count: 32,
    gain: { training: 38, serving: -18 },
  },
  'react-agents': {
    topic: 'market',
    cost: 10,
    label: '工具调用',
    en: 'Tool use',
    tech: 'cot',
    generation: true,
    gain: { price: 24, serving: -30 },
  },
  llava: {
    topic: 'market',
    cost: 9,
    label: '视觉问答',
    en: 'Visual Q&A',
    generation: true,
    tech: 'finetune',
    gain: { price: 17, serving: -24 },
  },
  ulysses: {
    topic: 'systems',
    cost: 12,
    label: '长序列并行',
    en: 'Sequence parallelism',
    count: 16,
    storage: 1,
    tech: 'flash',
    gain: { training: 53, serving: -38 },
  },
  'llama-guard': {
    topic: 'service',
    cost: 10,
    label: '双向内容审核',
    en: 'Chat moderation',
    generation: true,
    tech: 'filter',
    gain: { demand: 19, serving: -9 },
  },
  sglang: {
    topic: 'service',
    cost: 11,
    label: '共享前缀池',
    en: 'Prefix pool',
    storage: 1,
    tech: 'paging',
    generation: true,
    gain: { serving: 52, price: -8 },
  },
  medusa: {
    topic: 'service',
    cost: 12,
    label: '多头草稿',
    en: 'Multi-head drafts',
    tech: 'speculate',
    generation: true,
    gain: { serving: 40, training: -14 },
  },
  gemma: {
    topic: 'market',
    cost: 10,
    label: '端侧应用包',
    en: 'On-device bundle',
    channel: 'open',
    maxParams: 8,
    gain: { demand: 44, price: -10 },
  },
  flash3: {
    devices: ['h100', 'h200', 'b200', 'b300', 'rubin'],
    hardware: 'H100 / H200 / B200+',
    topic: 'systems',
    cost: 12,
    label: '异步注意力',
    en: 'Async attention',
    tech: 'flash',
    family: 'GPU',
    gain: { training: 35, serving: -15 },
  },
  trn2: {
    devices: ['trn2', 'trn3'],
    hardware: 'Trainium2+',
    topic: 'systems',
    cost: 12,
    label: '云端编译优化',
    en: 'Cloud compilation',
    family: 'Trn',
    gain: { training: 32, serving: -10 },
  },
  dapo: {
    topic: 'market',
    cost: 14,
    label: '长推理服务',
    en: 'Long-form reasoning',
    tech: 'grpo',
    generation: true,
    gain: { price: 33, serving: -32 },
  },
  cloudmatrix: {
    devices: ['ascend-910c'],
    hardware: 'Ascend 910C',
    topic: 'systems',
    cost: 13,
    label: '超节点调度',
    en: 'Supernode scheduling',
    family: 'NPU',
    count: 64,
    gain: { training: 43, serving: -15 },
  },
  'kimi-linear': {
    topic: 'service',
    cost: 15,
    label: '长文推理池',
    en: 'Long-text inference',
    context: 16384,
    generation: true,
    gain: { serving: 61, price: -12 },
  },
  'engram-memory': {
    topic: 'service',
    cost: 16,
    label: '条件记忆预取',
    en: 'Memory prefetch',
    tech: 'engram',
    storage: 2,
    gain: { serving: 55, training: -18 },
  },
} as const satisfies Record<string, Rule>

export type TrialId = keyof typeof rules
const sources = new Map(history.filter(e => Object.hasOwn(rules, e.id)).map(e => [e.id, e]))
export const trialSource = (id: TrialId) => sources.get(id)!
export const trialIds = (Object.keys(rules) as TrialId[]).sort((a, b) =>
  trialSource(a).date.localeCompare(trialSource(b).date),
)
export function isTrial(id: string): id is TrialId {
  return Object.hasOwn(rules, id)
}
export const trialRule = (id: TrialId): Rule => rules[id]
export const trialName = (id?: TrialId) =>
  id ? tr(rules[id].label, rules[id].en) : tr('标准方案', 'Standard')

export function requirements(s: Game, id: TrialId, fleet = s.fleet) {
  const r = trialRule(id)
  const device = ACCELERATORS.find(g => g.id === fleet.gpu)
  const model = s.models.find(m => m.id === s.live)
  const req: { title: string; met: boolean; target: 'fleet' | 'center' | 'product' | 'research' }[] = []
  if (r.family || r.count) {
    const count = r.count ?? 1
    req.push({
      title: (count > 1 ? '≥ ' + count + ' × ' : '') + (r.hardware ?? r.family ?? tr('芯片', 'chips')),
      target: 'fleet',
      met:
        fleet.count >= count &&
        (!r.devices || r.devices.includes(fleet.gpu)) &&
        (!r.family || (!!device && familyOf(device) === r.family)),
    })
  }
  if (r.storage)
    req.push({
      title: tr('存储 ≥ ', 'Storage ≥ ') + (r.storage === 1 ? '16 TB' : '256 TB'),
      target: 'center',
      met: s.facility.storage >= r.storage,
    })
  if (r.tech) req.push({ title: r.tech, target: 'research', met: s.tech.includes(r.tech) })
  if (r.channel || r.generation || r.maxParams || r.context)
    req.push({
      title: [
        r.channel &&
          { api: 'API', enterprise: tr('企业', 'Enterprise'), open: tr('开放', 'Open') }[r.channel],
        r.generation && tr('生成模型', 'Generative'),
        r.maxParams && '≤ ' + r.maxParams + 'B',
        r.context && '≥ ' + r.context / 1024 + 'K',
      ]
        .filter(Boolean)
        .join(' · '),
      target: 'product',
      met: !!model && fits(r, model, s.channel),
    })
  return req
}
function fits(r: Rule, m: Release, channel: Channel) {
  return (
    (!r.channel || channel === r.channel) &&
    (!r.generation || m.route !== 'encoder') &&
    (!r.maxParams || m.params <= r.maxParams) &&
    (!r.context || m.context >= r.context)
  )
}
export function trialLock(s: Game, id: TrialId | 'standard') {
  if (s.status !== 'playing') return tr('本局已结束', 'Game over')
  if (s.flags.includes('trial')) return tr('本季已调整', 'Already changed this turn')
  if (id === (s.trial ?? 'standard')) return tr('正在使用', 'Already selected')
  if (id === 'standard') return ''
  if (!isTrial(id)) return tr('未知方案', 'Unknown trial')
  if (s.turn < trialSource(id).turn) return when(trialSource(id).turn) + tr(' 起可用', ' or later')
  if (!requirements(s, id).every(c => c.met)) return tr('先满足试点条件', 'Meet the requirements first')
  if (s.points < trialRule(id).cost) return tr('科研点不足', 'Not enough RP')
  if (!s.ap) return tr('行动点不足', 'Not enough AP')
  return ''
}
export function trialEffects(s: Game, fleet: Fleet = s.fleet) {
  const id = s.trial
  const active = !!id && requirements(s, id, fleet).every(c => c.met)
  const g = active ? trialRule(id).gain : {}
  return {
    active,
    training: 1 + (g.training ?? 0) / 100,
    serving: 1 + (g.serving ?? 0) / 100,
    demand: 1 + (g.demand ?? 0) / 100,
    price: 1 + (g.price ?? 0) / 100,
  }
}
