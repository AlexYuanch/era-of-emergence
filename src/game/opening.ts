import { tr } from '../i18n'
import { START_PLAN } from '../lab'
import { trainingStatus } from './business'
import type { Action, Channel, Game } from './types'

export const pilotFee = 9000
export const starts = ['api', 'open', 'enterprise'] as const
export function blueprints(historical = true) {
  return {
    api: {
      count: 4,
      tech: historical ? 'bpe' : 'causal',
      title: tr('开发者接口', 'Developer API'),
      plan: START_PLAN,
    },
    open: {
      count: 2,
      tech: 'bpe',
      title: tr('开放社区', 'Open community'),
      plan: { ...START_PLAN, params: 0.06, tokens: 1.2 },
    },
    enterprise: {
      count: 4,
      tech: historical ? 'checkpoint' : 'finetune',
      title: tr('企业检索', 'Enterprise search'),
      plan: { ...START_PLAN, route: 'encoder' as const, params: 0.12, tokens: 2.4, data: 'curated' as const },
    },
  }
}

export function openingSteps(channel: Channel, historical = true): Action[] {
  const { count, tech, plan } = blueprints(historical)[channel]
  return [
    { type: 'fleet', fleet: { gpu: '1080ti', count, ram: 32, cloud: false } },
    { type: 'research', id: tech },
    { type: 'train', plan, name: 'FC-01' },
    { type: 'pilot', channel },
  ]
}
export function canSprint(s: Game) {
  return s.status === 'playing' && !s.turn && s.ap === 3 && !s.job && !s.fleet.count && !s.models.length
}

/** A short run can use a one-off campus launch slot. Its compute and power are still charged. */
export function pilotLoad(s: Game) {
  if (
    s.status !== 'playing' ||
    s.turn ||
    s.models.length ||
    !s.job ||
    s.job.progress ||
    s.job.model.params > 0.16
  )
    return 0
  const q = trainingStatus(s)!
  return q.e.ok && q.left === 1 && q.load <= 0.25 ? q.load : 0
}
