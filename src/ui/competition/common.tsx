import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Pause,
  Play,
  Star,
  X,
  TrendingUp,
  Atom,
  Network,
  Landmark,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import type { MetaProps } from '../App'
import { artUrl } from '../assets'
import { isEn, tr } from '../../i18n'
import { stages, victoryNames, victories } from '../../game/ages'
import { when, yuan } from '../../game/format'
import { benchmark } from '../../game/world'
import { finance } from '../../game/business'
import type { Game, Path } from '../../game/types'
import type { Goal } from '../../competition/replay'
import type { Season } from '../../competition/seasons'

export type Page =
  'home' | 'new' | 'chapters' | 'arena' | 'giants' | 'board' | 'hall' | 'records' | 'play' | 'replay'
export type Go = (page: Page) => void
export function titles(): Record<Page, string> {
  return {
    home: tr('模式大厅', 'Game modes'),
    new: tr('新建生涯', 'New career'),
    chapters: tr('历史挑战', 'Historical challenges'),
    arena: tr('竞技模式', 'Arena'),
    giants: tr('历史巨头 PK', 'Rival race'),
    board: tr('全球排行榜', 'Leaderboards'),
    hall: tr('成就殿堂', 'Hall of fame'),
    records: tr('历史战绩', 'Match history'),
    play: tr('对局', 'Match'),
    replay: tr('对局回放', 'Replay'),
  }
}
export function Top({ p, page, back }: { p: MetaProps; page: Page; back: () => void }) {
  return (
    <div className="eo-top">
      {page === 'home' ? (
        <div className="eo-brand">
          <img src={artUrl('icon.svg')} alt="" />
          <span>{tr('涌现纪元', 'Era of Emergence')}</span>
        </div>
      ) : (
        <button className="eo-back" onClick={back} data-testid="eo-back">
          <ArrowLeft size={19} />
          {titles()[page]}
        </button>
      )}
      <div className="eo-spacer" />
      <button className="eo-lang" onClick={p.changeLanguage}>
        <Globe2 size={16} />
        {isEn() ? '中文' : 'English'}
      </button>
      <button
        className="eo-icon"
        onClick={p.close}
        data-testid="eo-close"
        aria-label={tr('返回园区', 'Return to campus')}
        title={tr('返回园区', 'Return to campus')}
      >
        <X size={19} />
      </button>
    </div>
  )
}
export function Stars({ n }: { n: number }) {
  return (
    <span className="eo-stars" aria-label={n + '/3'}>
      {[1, 2, 3].map(i => (
        <Star key={i} size={17} fill={i <= n ? 'currentColor' : 'none'} data-on={i <= n} />
      ))}
    </span>
  )
}
export function Objectives({ goals }: { goals: Goal[] }) {
  return (
    <div className="eo-goals">
      {goals.map((g, i) => (
        <div key={i} data-met={g.met}>
          {g.met ? <Check size={17} /> : <Star size={16} />}
          <span>{g.label}</span>
          {(i === 0 || g.reading) && (
            <small>
              {i === 0 && tr('主目标', 'Main')}
              {g.reading && <b className="eo-reading">{g.reading}</b>}
            </small>
          )}
        </div>
      ))}
    </div>
  )
}
export function Setting({ expert, historical }: { expert: boolean; historical?: boolean }) {
  return (
    <>
      {expert ? tr('专家', 'Expert') : tr('普通', 'Standard')} ·{' '}
      {historical ? tr('史实', 'Historical') : tr('超前研发', 'Pioneer')}
    </>
  )
}
export function Victories({ game, open }: { game: Game; open?: (path?: Path) => void }) {
  const value = finance(game).value
  const target = benchmark(38, game.expert)
  const wins = victories(game, value)
  const Stage = open ? 'button' : 'div'
  const active = game.project
  const partial = active
    ? 1 - active.remaining / stages(game)[active.path][game.stages[active.path]].duration
    : 0
  const icons = { value: TrendingUp, science: Atom, ecosystem: Network, commerce: Landmark }
  return (
    <div className="eo-victories">
      {(['value', 'science', 'ecosystem', 'commerce'] as const).map(k => {
        const Icon = icons[k]
        const pct =
          k === 'value'
            ? Math.min(100, (value / target) * 100)
            : ((game.stages[k] + (active?.path === k ? partial : 0)) * 100) / 3
        const won = wins.includes(k)
        return (
          <Stage
            key={k}
            className="eo-path"
            onClick={open ? () => open(k === 'value' ? undefined : k) : undefined}
            data-testid={'eo-path-' + k}
            data-met={won}
            title={k === 'value' ? yuan(value) + ' / >' + yuan(target) : game.stages[k] + ' / 3'}
          >
            <Icon size={21} />
            <span>
              {victoryNames[k]}
              {won && <Check size={14} />}
            </span>
            <i>
              <b style={{ width: Math.max(0, pct) + '%' }} />
            </i>
          </Stage>
        )
      })}
      {open && (
        <button className="eo-icon" onClick={() => open()} aria-label={tr('查看胜利条件', 'Victory details')}>
          <ArrowUpRight size={18} />
        </button>
      )}
    </div>
  )
}
export function Timeline({
  min = 0,
  max,
  value,
  onChange,
  markers = [],
}: {
  min?: number
  max: number
  value: number
  onChange: (t: number) => void
  markers?: number[]
}) {
  const [auto, set] = useState(false)
  useEffect(() => {
    if (!auto) return
    if (value >= max) {
      set(false)
      return
    }
    const t = setTimeout(() => onChange(value + 1), 1250)
    return () => clearTimeout(t)
  }, [auto, value, max, onChange])
  function seek(t: number) {
    set(false)
    onChange(t)
  }
  return (
    <div className="eo-timeline">
      <button
        className="eo-play"
        data-testid="eo-auto"
        disabled={min === max}
        aria-label={auto ? tr('暂停', 'Pause') : tr('播放', 'Play')}
        onClick={() => {
          if (value === max) onChange(min)
          set(!auto)
        }}
      >
        {auto ? <Pause size={17} /> : <Play size={17} fill="currentColor" />}
      </button>
      <button
        className="eo-icon"
        disabled={value === min}
        aria-label={tr('上一季', 'Previous quarter')}
        onClick={() => seek(value - 1)}
      >
        <ChevronLeft size={18} />
      </button>
      <b>{when(value)}</b>
      <button
        className="eo-icon"
        disabled={value >= max}
        aria-label={tr('下一季', 'Next quarter')}
        onClick={() => seek(value + 1)}
      >
        <ChevronRight size={18} />
      </button>
      <div className="eo-range">
        <input
          type="range"
          data-testid="eo-time"
          aria-label={tr('季度', 'Quarter')}
          min={min}
          max={max}
          value={value}
          disabled={min === max}
          onChange={e => seek(+e.target.value)}
        />
        {markers
          .filter(t => t >= min && t <= max && min < max)
          .map(t => (
            <i key={t} style={{ left: ((t - min) / (max - min)) * 100 + '%' }} />
          ))}
      </div>
      <small>{when(max)}</small>
    </div>
  )
}
export function FrameTitle({
  code,
  children,
  tools,
}: {
  code: string
  children: ReactNode
  tools?: ReactNode
}) {
  return (
    <div className="eo-bar">
      <div>
        <div className="eo-kicker">{code}</div>
        <h2>{children}</h2>
      </div>
      {tools}
    </div>
  )
}
export const illustrations: Record<string, string> = {
  attention: 'research',
  scale: 'train',
  chat: 'product',
  embargo: 'fleet',
  open: 'ecosystem3',
  reason: 'science3',
  career: 'hq3',
}
export function building(id: Season) {
  return artUrl('campus/' + (illustrations[id] ?? 'commerce3') + '.webp')
}
