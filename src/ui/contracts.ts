import type { Action, Game, Result, Path } from '../game/types'

export type PanelName =
  | 'fleet'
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
export interface PanelProps {
  game: Game
  dispatch: (action: Action) => Result
  open: (panel: PanelName, track?: Path) => void
  victoryTrack?: Path
  close: () => void
}
