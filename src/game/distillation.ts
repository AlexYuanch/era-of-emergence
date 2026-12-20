import { history } from '../history'
import { tr } from '../i18n'
import { evaluate, serve, TECHS, type Parallel, type Plan } from '../lab'
import { dataPrice, labOf, trainingStatus } from './business'
import { cap, decimal, safeTitle, when } from './format'
import type { Game, Release, Training } from './types'

export const fractions = [0.5, 0.25] as const
export const distillReference = (teacher: Release) =>
  history.find(e => e.id === (teacher.route === 'encoder' ? 'distilbert' : 'minillm'))!
export const scoreKeys = ['quality', 'reasoning', 'coding', 'safety'] as const

/** Simulate a dense student trained on the lab's own checkpoint. Training time includes
 * teacher inference as equivalent student tokens. The source lineage stays on the child. */
export function distillQuote(
  s: Game,
  teacher: Release,
  ratio: (typeof fractions)[number],
  parallel: Parallel,
  requested = '',
) {
  const proof = distillReference(teacher)
  const id = s.models.length + 1
  const name = safeTitle(requested, 22) || 'FC-' + String(id).padStart(2, '0')
  const family = teacher.route === 'encoder' ? 'encoder' : 'dense'
  const params = decimal(teacher.active * ratio, 6)
  const samples = decimal(Math.max(0.001, Math.min(teacher.tokens, params * 12)), 6)
  const tech = [
    ...new Set([
      ...teacher.tech.filter(k => !['moe', 'experts'].includes(k)),
      ...TECHS.filter(t => t.branch === 'systems' && s.tech.includes(t.id)).map(t => t.id),
    ]),
  ]
  const lab = labOf(s)
  const plan: Plan = {
    route: family,
    params,
    parallel,
    context: teacher.context,
    tokens: samples,
    data: teacher.data,
    ...(teacher.source && { source: teacher.source }),
  }
  const student: Release = {
    ...evaluate({ ...lab, tech }, plan),
    id,
    name,
    turn: s.turn,
    parent: teacher.id,
    recipe: 'distill',
    teacher: teacher.id,
  }
  const boost = ratio === 0.5 ? 0.62 : 0.48
  for (const k of scoreKeys) {
    // The smaller student recovers part of the gap. No repeated compression bonuses.
    const base = student[k]
    const upper = Math.max(0, teacher[k] - (ratio === 0.5 ? 1.5 : 3))
    student[k] = decimal(cap(base + boost * (teacher[k] - base), 0, upper))
  }
  const workTokens = decimal(samples * (1 + 1 / (3 * ratio)), 6)
  const cost = dataPrice(s, Math.ceil(8500 + samples * 14000))
  const job: Training = { model: student, cost, progress: 0, workTokens }
  const status = trainingStatus({ ...s, job })!
  const before = serve(lab, teacher)
  const after = serve(lab, student)
  const error =
    s.turn < proof.turn
      ? tr('游戏开放于 ', 'Available in ') + when(proof.turn)
      : !fractions.includes(ratio)
        ? tr('无效压缩比', 'Invalid compression ratio')
        : teacher.teacher
          ? tr('请从未蒸馏的教师模型开始', 'Choose an undistilled teacher')
          : params < 0.001
            ? tr('学生模型至少 1M 参数', 'Student needs at least 1M parameters')
            : s.models.some(m => m.name === name)
              ? tr('请使用新的版本名称', 'Enter a new model name')
              : s.models.some(m => m.teacher === teacher.id && m.params === params)
                ? tr('已拥有此规模的学生模型', 'This student size already exists')
                : !before.ok
                  ? tr('教师模型无法在当前集群运行', 'This cluster cannot run the teacher')
                  : !status.e.ok
                    ? status.e.errors[0]
                    : s.cash < cost
                      ? tr('样本预算不足', 'Not enough cash for samples')
                      : ''
  return { proof, job, before, after, status, error }
}
