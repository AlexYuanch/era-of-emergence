import { relatedTech } from '../../history/references'
import { timelineOf, timelinesAt } from '../../history/paths'
import { Evolution, Footnotes, Stepper } from './Evolution'
import { Applications } from './Applications'
import { corpusIds } from '../../lab/data'
import { useState, useRef } from 'react'
import {
  Check,
  ChevronRight,
  Clock,
  Cpu,
  Database,
  Gavel,
  Layers3,
  Landmark,
  Microscope,
  ShieldCheck,
  Warehouse,
} from 'lucide-react'
import { history } from '../../history'
import { atlasRows, tracks, trackOf, type Track } from '../../history/atlas'
import { tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { ACCELERATORS } from '../../lab'
import { FINAL_TURN, comma, when, year } from '../../game/format'
import { Segmented, Source } from '../Elements'
import type { PanelName, PanelProps } from '../contracts'
import './atlas.css'

const byTrack: Record<Track, PanelName> = {
  model: 'product',
  experiment: 'research',
  gpu: 'fleet',
  tpu: 'fleet',
  npu: 'fleet',
  trn: 'fleet',
  storage: 'center',
  data: 'train',
  ethics: 'evaluation',
  court: 'evaluation',
  industry: 'capital',
}
const icons = {
  model: Layers3,
  experiment: Microscope,
  gpu: Cpu,
  tpu: Cpu,
  npu: Cpu,
  trn: Cpu,
  storage: Warehouse,
  data: Database,
  ethics: ShieldCheck,
  court: Gavel,
  industry: Landmark,
}
const years = Array.from({ length: 10 }, (_, i) => i + 2017)

export function Atlas({ game: s, open, origin }: PanelProps & { origin?: string }) {
  const matrix = useRef<HTMLElement>(null)
  const detail = useRef<HTMLElement>(null)
  function showRecord(id: string) {
    select(id)
    if (matchMedia('(max-width: 830px)').matches)
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'start' }))
  }
  const [future, setFuture] = useState(false)
  const [selection, select] = useState<string | undefined>(origin)
  const [mode, setMode] = useState<'map' | 'path'>(origin ? 'path' : 'map')
  const [theme, setTheme] = useState<string | undefined>(() => timelineOf(origin ?? '')?.id)
  const cutoff = future ? FINAL_TURN : s.turn
  const rows = atlasRows(cutoff)
  const paths = timelinesAt(cutoff)
  const path = paths.find(t => t.id === theme) ?? timelineOf(selection ?? '', paths) ?? paths[0]
  const available = mode === 'path' ? path.records : history.filter(e => e.turn <= cutoff)
  const current = localizeEvent(available.find(e => e.id === selection) ?? available.at(-1)!)
  const switchMode = (next: 'path' | 'map') => {
    if (next === 'path') setTheme(timelineOf(current.id, paths)?.id ?? path.id)
    select(current.id)
    setMode(next)
  }
  const yr = year(current.turn)
  const track = trackOf(current)
  const inCell = rows.get(track + '-' + yr)!
  const labels: Record<Track, string> = {
    model: tr('大模型', 'Models'),
    experiment: tr('研究', 'Research'),
    gpu: 'GPU',
    tpu: 'TPU',
    npu: 'NPU',
    trn: 'Trn',
    storage: tr('数据中心', 'Facilities'),
    data: tr('训练语料', 'Datasets'),
    ethics: tr('伦理隐私', 'Ethics'),
    court: tr('司法案件', 'Legal'),
    industry: tr('产业政策', 'Industry'),
  }
  const links: Partial<Record<PanelName, string>> = {
    evaluation: tr('模型评测', 'Evaluation'),
    fleet: tr('算力中心', 'Compute'),
    train: tr('训练配方', 'Training'),
    product: tr('产品中心', 'Products'),
    research: tr('科技树', 'Tech tree'),
    center: tr('数据中心', 'Data center'),
    capital: tr('资本市场', 'Markets'),
  }
  const chip = ACCELERATORS.find(c => c.milestone === current.id)
  const edge = current.id.startsWith('npu-') || current.id === 'tpu-edge'
  const corpus = corpusIds.find(id => id === current.id)
  const hardware = ['gpu', 'tpu', 'npu', 'trn'].includes(track)
  const generic = !hardware && !(byTrack[track] === 'research' && relatedTech(current.id))
  const toChip = chip && chip.turn <= s.turn ? chip.id : undefined
  const Icon = icons[track]
  return (
    <div className="spread history-atlas">
      <section ref={matrix} className="stack">
        <div className="bar wrap">
          <Segmented
            label={tr('图谱视图', 'Map view')}
            value={mode}
            onChange={switchMode}
            options={[
              ['map', <span data-testid="atlas-heat">{tr('热力图', 'Heatmap')}</span>],
              ['path', <span data-testid="atlas-path">{tr('技术演进', 'Evolution')}</span>],
            ]}
          />

          {s.turn < FINAL_TURN && (
            <label className="spoilers">
              <input
                type="checkbox"
                data-testid="atlas-future"
                checked={future}
                onChange={e => {
                  setFuture(e.target.checked)
                  select(undefined)
                }}
              />
              {tr('含未来剧透', 'Include spoilers')}
            </label>
          )}
        </div>
        {mode === 'path' ? (
          <Evolution
            game={s}
            path={path}
            paths={paths}
            cutoff={cutoff}
            story={current}
            onStory={showRecord}
            onPath={id => {
              setTheme(id)
              select(undefined)
            }}
          />
        ) : (
          <>
            <div className="atlas-grid">
              <div className="atlas-columns">
                <small>{tr('年份', 'Year')}</small>
                {years.map(y => (
                  <small key={y} className={y === yr ? 'accent' : ''}>
                    {String(y).slice(-2)}
                  </small>
                ))}
              </div>
              {tracks.map((key, index) => {
                const Mark = icons[key]
                return (
                  <div className="atlas-columns" key={key} style={{ animationDelay: index * 33 + 'ms' }}>
                    <b>
                      <Mark size={13} /> {labels[key]}
                    </b>
                    {years.map(y => {
                      const items = rows.get(key + '-' + y)
                      if (!items) return <span key={y} className={y > year(cutoff) ? 'later' : ''} />
                      return (
                        <button
                          key={y}
                          data-cell={key + '-' + y}
                          aria-pressed={track === key && yr === y}
                          aria-label={y + ' · ' + labels[key] + ' · ' + items.length}
                          data-size={Math.min(4, Math.ceil(Math.log2(items.length + 1)))}
                          onClick={() => showRecord(items[0].id)}
                        >
                          {items.length}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
            <div className="bar wrap">
              <small className="dim">
                {tr(
                  available.length + ' 条 · 点数字查原名和来源',
                  available.length + ' records · Pick a count for details',
                )}
              </small>
              <small className="mono">{when(cutoff)}</small>
            </div>
          </>
        )}
      </section>
      <aside className="summary stack" ref={detail}>
        <button
          className="atlas-back inline-link"
          onClick={() => matrix.current?.scrollIntoView({ block: 'start' })}
        >
          ↑ {tr('返回图谱', 'Back to map')}
        </button>
        <h3>
          <span>
            <Icon size={18} /> {yr} · {labels[track]}
          </span>
          {mode === 'path' ? (
            <Stepper path={path} story={current} onStory={showRecord} />
          ) : (
            <small>
              {inCell.findIndex(e => e.id === current.id) + 1} / {inCell.length}
            </small>
          )}
        </h3>
        <article key={current.id} data-record={current.id} className="atlas-story">
          <div className="bar wrap">
            <small>
              {current.date} · {current.actor === 'Meta' && current.turn < 18 ? 'Facebook AI' : current.actor}
            </small>
            <Source url={current.url} />
          </div>
          <h3>{current.title}</h3>
          <p>{current.body}</p>
          {edge && (
            <small className="atlas-use">
              {tr(
                '终端与边缘设备 · 不计入可购训练集群',
                'Devices and edge systems · outside the training catalog',
              )}
            </small>
          )}
          {hardware && !edge && !chip && (
            <small className="atlas-use">
              {tr('产业动态 · 本条无独立采购项', 'Industry news · No separate catalog entry')}
            </small>
          )}
          {chip && chip.turn > cutoff && (
            <small className="atlas-use">
              {tr('已公布 · 训练设备暂未开放', 'Announced · no cluster offer yet')}
            </small>
          )}
          {chip && chip.turn <= cutoff && (
            <div className="spec-block">
              <b>
                {chip.name} <small>· {tr('游戏规格', 'In-game specs')}</small>
              </b>
              <small>
                <Clock size={12} /> {tr('游戏开放', 'In game')} {when(chip.turn)}
              </small>
              <div>
                <span>{chip.vram} GB</span>
                <span>{comma(chip.bandwidth)} GB/s</span>
                <span>
                  {comma(chip.tf)} TF · {chip.precision}
                </span>
              </div>
            </div>
          )}
          <Footnotes game={s} story={current} />
          {current.turn <= s.turn && (
            <div className="row-left">
              <Applications id={current.id} open={open} />
            </div>
          )}
          {current.turn <= s.turn && (generic || !!toChip) && (
            <button
              data-testid="atlas-apply"
              className="inline-link"
              onClick={() =>
                open(
                  byTrack[track],
                  undefined,
                  toChip
                    ? `chip:${toChip}`
                    : corpus
                      ? `corpus:${corpus}`
                      : track === 'court'
                        ? 'review'
                        : undefined,
                )
              }
            >
              {toChip
                ? tr('查看报价', 'Get a quote')
                : corpus && !s.job
                  ? tr('带入训练配方', 'Use in recipe')
                  : links[byTrack[track]]}
              <ChevronRight size={14} />
            </button>
          )}
        </article>
        {mode === 'map' && inCell.length > 1 && (
          <div className="atlas-list">
            {inCell.map(row => {
              const e = localizeEvent(row)
              return (
                <button key={e.id} aria-pressed={e.id === current.id} onClick={() => showRecord(e.id)}>
                  <small>{e.date.slice(5)}</small>
                  <span>{e.title}</span>
                  {e.id === current.id && <Check size={14} />}
                </button>
              )
            })}
          </div>
        )}
      </aside>
    </div>
  )
}
