import { tr } from '../i18n'
import { evaluate, TECHS, type Parallel, type Plan } from '../lab'
import { dataPrice, labOf, trainingStatus } from './business'
import { cap, decimal, safeTitle } from './format'
import type { Game, Recipe, Release, Training } from './types'

const alignment = ['finetune', 'retrieve', 'sft', 'rlhf', 'dpo']
const reasoning = ['cot', 'verify', 'grpo', 'reasoning']

/**
 * Post-training reuses an immutable checkpoint. Architecture, tokenizer, pretraining
 * data and parameter count are inherited. New kernels may run the same model.
 * Work tokens include simulated rollout cost. Only the new samples are charged.
 */
export function quoteTune(s: Game, parent: Release, recipe: Recipe, parallel: Parallel, requested = '') {
  const generation = parent.route !== 'encoder'
  const methods = recipe === 'reason' ? reasoning : alignment
  const added = methods.filter(
    k => s.tech.includes(k) && !parent.tech.includes(k) && (generation || k !== 'rlhf'),
  )
  const system = TECHS.filter(x => x.branch === 'systems' && s.tech.includes(x.id)).map(x => x.id)
  const tech = [...new Set([...parent.tech, ...added, ...system])]
  const lab = { ...labOf(s), tech }
  const base: Plan = {
    route: parent.route,
    params: parent.params,
    tokens: parent.tokens,
    context: parent.context,
    data: parent.data,
    ...(parent.source && { source: parent.source }),
    parallel,
  }
  const id = s.models.length + 1
  const name = safeTitle(requested, 22) || 'FC-' + String(id).padStart(2, '0')
  const model: Release = {
    ...evaluate({ ...lab, ram: Math.max(64, lab.ram) }, base),
    turn: s.turn,
    id,
    name,
    parent: parent.id,
    recipe,
  }
  if (parent.teacher) {
    model.teacher = parent.teacher
    const baseline = evaluate({ ...lab, tech: parent.tech }, base)
    for (const key of ['quality', 'safety', 'reasoning', 'coding'] as const) {
      model[key] = decimal(cap(parent[key] + model[key] - baseline[key]))
    }
  }
  const fraction = (recipe === 'align' ? 0.012 : 0.019) * Math.max(1, added.length)
  const samples = decimal(Math.max(0.001, Math.min(250, parent.tokens * fraction)), 6)
  const multiplier = recipe === 'reason' ? (added.includes('grpo') ? 6 : 3) : added.includes('rlhf') ? 3 : 1
  const workTokens = decimal(samples * multiplier, 6)
  const cost = dataPrice(s, Math.ceil(6500 + samples * (recipe === 'align' ? 105000 : 180000)))
  const job: Training = { model, progress: 0, cost, workTokens }
  const status = trainingStatus({ ...s, job })!
  const already = s.models.some(
    m => m.parent === parent.id && m.recipe === recipe && added.every(k => m.tech.includes(k)),
  )
  const error =
    recipe === 'reason' && !generation
      ? tr('编码模型不支持生成式推理。', 'Reasoning requires a generative model.')
      : recipe === 'reason' && !parent.tech.includes('sft')
        ? tr('先让基座具备指令微调 SFT。', 'Apply SFT to the base model first.')
        : !added.length
          ? tr(
              '没有可追加的方法，请先研究新的对齐技术。',
              'Research new alignment methods to upgrade this model.',
            )
          : already
            ? tr('该基座已经完成相同后训练。', 'This checkpoint already has that upgrade.')
            : s.models.some(m => m.name === name)
              ? tr('请使用新的版本名称', 'Enter a new model name')
              : !status.e.ok
                ? status.e.errors[0]
                : s.cash < cost
                  ? tr('标注预算不足', 'Insufficient funds for annotations')
                  : ''
  return { job, added, status, error, samples, multiplier }
}
