import { tr } from '../i18n'
import type { DataMix, Plan } from './types'

export const corpusIds = ['licensed', 'c4', 'pile', 'refinedweb', 'fineweb', 'common-pile'] as const
export type CorpusId = (typeof corpusIds)[number]
export type Corpus = {
  name: string
  mix: DataMix
  turn: number
  rate: number
  skill: number
  safety: number
  review: number
  note: string
}

// These are fictional acquisition and preparation strategies inspired by public recipes.
// Prices and review workload are game parameters, not claims about a publisher's rights.
export function corpora(): Record<CorpusId, Corpus> {
  return {
    licensed: {
      name: tr('签约授权库', 'Licensed collection'),
      mix: 'curated',
      turn: 0,
      rate: 1.35,
      skill: 0,
      safety: 3,
      review: 8,
      note: tr('逐项签约，保留用途清单。', 'Itemized agreements and usage records.'),
    },
    c4: {
      name: 'C4',
      mix: 'web',
      turn: 10,
      rate: 1.24,
      skill: 1.5,
      safety: 1,
      review: 58,
      note: tr('英文网页去噪，仍需追溯来源。', 'Clean English web text. Check provenance.'),
    },
    pile: {
      name: 'The Pile',
      mix: 'curated',
      turn: 14,
      rate: 0.51,
      skill: 1,
      safety: 0,
      review: 76,
      note: tr('跨领域混合，逐个核对许可。', 'Mixed sources. Review licenses separately.'),
    },
    refinedweb: {
      name: 'RefinedWeb',
      mix: 'web',
      turn: 24,
      rate: 1.42,
      skill: 2,
      safety: 2,
      review: 46,
      note: tr('过滤与近似去重，保留抽样记录。', 'Filtered and deduplicated with sampling logs.'),
    },
    fineweb: {
      name: 'FineWeb',
      mix: 'web',
      turn: 28,
      rate: 1.58,
      skill: 3,
      safety: 2,
      review: 44,
      note: tr('多期网页快照，按批次追踪。', 'Many web snapshots tracked by batch.'),
    },
    'common-pile': {
      name: 'Common Pile',
      mix: 'curated',
      turn: 32,
      rate: 0.89,
      skill: 0.5,
      safety: 2,
      review: 13,
      note: tr('公版与开放许可，核对署名条款。', 'Public-domain and open licenses. Check attribution.'),
    },
  }
}
export function sourceOf(plan: Pick<Plan, 'source'>) {
  return plan.source && corpusIds.includes(plan.source) ? corpora()[plan.source] : undefined
}
export function reviewLoad(plan: Pick<Plan, 'source' | 'data'>) {
  return sourceOf(plan)?.review ?? { web: 70, curated: 32, synthetic: 48 }[plan.data]
}
