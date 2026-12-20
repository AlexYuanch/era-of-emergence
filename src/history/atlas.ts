import { history, type Milestone } from './index'

export const tracks = [
  'model',
  'experiment',
  'gpu',
  'tpu',
  'npu',
  'trn',
  'storage',
  'data',
  'ethics',
  'court',
  'industry',
] as const
export type Track = (typeof tracks)[number]
export function trackOf(e: Milestone): Track {
  if (e.topic === 'platform') return 'industry'
  if (e.kind === 'model') return 'model'
  if (e.id === 'a100' || e.id === 'h100') return 'gpu'
  if (e.id === 'pile' || e.id === 'sentencepiece') return 'data'
  if (e.id === 'mooncake' || e.id === 'deepseek-disk-cache') return 'storage'
  if (
    e.id === 'gdpr' ||
    e.id === 'pipl' ||
    e.id === 'china-genai' ||
    e.id === 'china-labels' ||
    e.id === 'eu-ai-act'
  )
    return 'ethics'
  if (e.topic === 'compute') {
    if (e.id.startsWith('trn')) return 'trn'
    if (e.id.startsWith('tpu')) return 'tpu'
    if (e.id.startsWith('ascend') || e.id.startsWith('npu-') || e.id === 'cloudmatrix') return 'npu'
    return 'gpu'
  }
  return e.topic ?? (e.kind === 'research' ? 'experiment' : 'industry')
}
export function matchesCategory(item: Milestone, key: string) {
  const track = trackOf(item)
  return (
    !key ||
    key === item.kind ||
    key === track ||
    (key === 'compute' && ['gpu', 'tpu', 'npu', 'trn'].includes(track))
  )
}

export function atlasRows(cutoff: number) {
  const grid = new Map<string, Milestone[]>()
  for (const e of history) {
    if (e.turn > cutoff) break
    const key = trackOf(e) + '-' + e.date.slice(0, 4)
    let rows = grid.get(key)
    if (!rows) grid.set(key, (rows = []))
    rows.push(e)
  }
  return grid
}
