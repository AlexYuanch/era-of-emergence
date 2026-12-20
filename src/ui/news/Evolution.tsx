import { useLayoutEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  GitBranch,
  Microscope,
  CircleCheck,
  Clock,
  ChevronDown,
} from 'lucide-react'
import { tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { comma, when, year } from '../../game/format'
import { type Game } from '../../game/types'
import { footprints } from '../../game/footprints'
import { isExperiment } from '../../game/experiments'
import { isTrial } from '../../game/trials'
import { relatedTech } from '../../history/references'
import { type Milestone } from '../../history'
import { type Timeline } from '../../history/paths'
import { ACCELERATORS } from '../../lab'
import { Segmented } from '../Elements'
import './evolution.css'

type Props = {
  game: Game
  story: Milestone
  paths: Timeline[]
  path: Timeline
  cutoff: number
  onPath: (id: string) => void
  onStory: (id: string) => void
}

const chips = new Map(ACCELERATORS.filter(c => c.milestone).map(c => [c.milestone!, c]))

function Activity({ game, story }: { game: Game; story: Milestone }) {
  if (story.turn > game.turn) return <Clock size={15} aria-label={tr('未来节点', 'Future event')} />
  if (footprints(game, story).length)
    return <CircleCheck data-applied size={16} aria-label={tr('本局有记录', 'In this run')} />
  if (isExperiment(story.id)) return <FlaskConical size={15} aria-label={tr('实验', 'Experiment')} />
  if (isTrial(story.id)) return <GitBranch size={15} aria-label={tr('试点', 'Trial')} />
  if (relatedTech(story.id)) return <Microscope size={15} aria-label={tr('相关研究', 'Research')} />
  return <ChevronRight size={14} />
}

export function Footnotes({ game, story }: { game: Game; story: Milestone }) {
  const marks = footprints(game, story)
  if (!marks.length) return null
  const names = {
    experiment: tr('已完成实验', 'Experiment solved'),
    research: tr('已研究', 'Researched'),
    trial: tr('已试点', 'Trial used'),
    hardware: tr('已部署', 'Installed'),
    decision: tr('已作决策', 'Decision made'),
    data: tr('已用语料', 'Dataset used'),
  }
  return (
    <div className="atlas-career">
      <b>
        <CircleCheck size={14} />
        {tr('本局记录', 'Your run')}
      </b>
      {marks.map(m => (
        <span key={m.kind} data-footprint={m.kind}>
          {names[m.kind]} {m.turn !== undefined && <small>{when(m.turn)}</small>}
        </span>
      ))}
    </div>
  )
}

export function Stepper({ path, story, onStory }: Pick<Props, 'path' | 'story' | 'onStory'>) {
  const rows = path.records
  const i = rows.findIndex(e => e.id === story.id)
  return (
    <div className="atlas-stepper">
      <button
        type="button"
        disabled={i <= 0}
        aria-label={tr('上一事件', 'Previous event')}
        data-testid="evolution-prev"
        onClick={() => onStory(rows[i - 1].id)}
      >
        <ChevronLeft />
      </button>
      <small>
        {i + 1} / {rows.length}
      </small>
      <button
        type="button"
        disabled={i >= rows.length - 1}
        aria-label={tr('下一事件', 'Next event')}
        data-testid="evolution-next"
        onClick={() => onStory(rows[i + 1].id)}
      >
        <ChevronRight />
      </button>
    </div>
  )
}

export function Evolution({ game, story, paths, path, cutoff, onPath, onStory }: Props) {
  const [metric, setMetric] = useState<'vram' | 'bandwidth'>('vram')
  const list = useRef<HTMLDivElement>(null)
  const active = useRef<HTMLButtonElement>(null)
  // Only move the inner list. Moving the page as well hides the detail card on phones.
  useLayoutEffect(() => {
    if (!active.current || !list.current) return
    const a = active.current,
      box = list.current
    if (a.offsetTop < box.scrollTop || a.offsetTop + a.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = Math.max(0, a.offsetTop - (box.clientHeight - a.offsetHeight) / 2)
  }, [path.id, story.id, metric, cutoff])
  const chart = ['gpu', 'npu', 'tpu', 'trn'].includes(path.id)
  const rows = path.records.map(r => {
    const info = chips.get(r.id)
    return { r, chip: chart && info && info.turn <= cutoff ? info : undefined }
  })
  const max = Math.max(0, ...rows.map(({ chip }) => chip?.[metric] ?? 0))
  const years = Array.from({ length: 10 }, (_, i) => {
    const y = i + 2017
    return { y, items: path.records.filter(e => year(e.turn) === y) }
  })
  const top = Math.max(1, ...years.map(y => y.items.length))
  return (
    <div className="atlas-evolution">
      <label className="evolution-select">
        <GitBranch size={16} />
        <select
          aria-label={tr('选择演进主题', 'Choose a theme')}
          value={path.id}
          data-testid="evolution-path"
          onChange={e => onPath(e.target.value)}
        >
          {paths.map(t => (
            <option value={t.id} key={t.id}>
              {tr(t.zh, t.en)} · {t.records.length}
            </option>
          ))}
        </select>
        <ChevronDown size={15} />
      </label>
      {max > 0 ? (
        <div className="evo-compare">
          <small>{tr('游戏规格', 'In-game specs')}</small>
          <Segmented
            label={tr('比较单芯片规格', 'Compare per-chip specs')}
            value={metric}
            onChange={setMetric}
            options={[
              ['vram', tr('内存 GB', 'Memory GB')],
              ['bandwidth', <span data-testid="evolution-bw">{tr('带宽 GB/s', 'BW GB/s')}</span>],
            ]}
          />
        </div>
      ) : (
        <div className="evo-years" role="group" aria-label={tr('各年事件数', 'Records by year')}>
          {years.map(({ y, items }) => (
            <button
              key={y}
              data-evo-year={y}
              disabled={!items.length}
              aria-pressed={y === year(story.turn)}
              title={y + ' · ' + items.length}
              aria-label={y + ' · ' + items.length}
              onClick={() => onStory(items[0].id)}
            >
              <i style={{ height: items.length ? (items.length / top) * 32 + 6 + 'px' : '2px' }} />
              <small>{String(y).slice(2)}</small>
            </button>
          ))}
        </div>
      )}
      <div className="evolution-list" ref={list} key={path.id}>
        {rows.map(({ r, chip }) => {
          const selected = r.id === story.id
          const title = localizeEvent(r).title
          return (
            <button
              key={r.id}
              type="button"
              ref={selected ? active : null}
              data-evo-event={r.id}
              data-future={r.turn > game.turn}
              aria-pressed={selected}
              onClick={() => onStory(r.id)}
            >
              <small>{when(r.turn).slice(2)}</small>
              <i />
              {chip ? (
                <span className="evo-spec" title={title}>
                  <span>
                    {chip.name}
                    <strong>{comma(chip[metric])}</strong>
                  </span>
                  <span className="evo-level">
                    <i style={{ width: (100 * chip[metric]) / max + '%' }} />
                  </span>
                </span>
              ) : (
                <span>{title}</span>
              )}
              <Activity game={game} story={r} />
            </button>
          )
        })}
      </div>
      <div className="evolution-key">
        <span>
          <Check />
          {tr('本局有记录', 'Your run')}
        </span>
        {max > 0 ? (
          <span>{tr('日期按公开事件排序', 'By announcement date')}</span>
        ) : (
          <>
            <span>
              <FlaskConical />
              {tr('实验', 'Lab')}
            </span>
            <span>
              <GitBranch />
              {tr('试点', 'Trial')}
            </span>
            <span>
              <Microscope />
              {tr('研究', 'R&D')}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
