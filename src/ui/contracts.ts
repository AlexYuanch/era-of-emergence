import type { Action, Game, Result, Path } from '../game/types'

export type PanelName =
  | 'launch'
  | 'evaluation'
  | 'trials'
  | 'competition'
  | 'missions'
  | 'fleet'
  | 'center'
  | 'research'
  | 'train'
  | 'product'
  | 'staff'
  | 'capital'
  | 'race'
  | 'news'
  | 'settings'
  | 'help'
  | 'report'
  | 'decision'
  | 'next'
  | 'ending'

/** 子窗口仅渲染内容区。外层负责标题、关闭、通知、存档、撤销和页面跳转。 */
export type Section =
  | 'unlocks'
  | `experiment:${string}`
  | `chip:${string}`
  | `corpus:${string}`
  | 'network'
  | 'growth'
  | 'atlas'
  | 'review'
  | 'assessment'
  | 'distill'
  | `tech:${string}`
  | `trial:${string}`
  | `story:${string}`
export interface PanelProps {
  section?: Section
  hasCompetition?: boolean
  game: Game
  dispatch: (action: Action) => Result
  open: (panel: PanelName, track?: Path, section?: Section) => void
  victoryTrack?: Path
  close: () => void
}
