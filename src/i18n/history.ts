import type { Milestone } from '../history'
import { isEn } from './index'
import { historyEn } from './history.en'

export function localizeEvent(e: Milestone): Milestone {
  const edition = historyEn[e.id]
  return isEn() && edition ? { ...e, ...edition } : e
}
