import { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  Download,
  GitBranch,
  History,
  LockKeyhole,
  RotateCcw,
  Swords,
  Trophy,
  Orbit,
  ShieldCheck,
} from 'lucide-react'
import { tr } from '../../i18n'
import { comma, short, when, yuan } from '../../game/format'
import { metricName } from '../../competition/history'
import { duelResult, leadHistory, scoreParts, type Frame, type Run } from '../../competition/replay'
import { seasonName } from '../../competition/seasons'
import { downloadRecord } from '../../competition/vault'
import { FrameTitle, Objectives, Setting, Stars, Timeline, Victories } from './common'
import { Plot, colors, Rolling } from './Charts'
import { Steps } from './Steps'
import './review.css'

const fields = [
  'score',
  'operatingScore',
  'value',
  'quality',
  'users',
  'rd',
  'reasoning',
  'trust',
  'open',
] as const
type Field = (typeof fields)[number]
function label(k: Field) {
  return k === 'score'
    ? tr('综合分', 'Score')
    : k === 'operatingScore'
      ? tr('经营分', 'Operating score')
      : k === 'rd'
        ? tr('累计训练支出', 'Training spend')
        : k === 'trust'
          ? tr('信任', 'Trust')
          : metricName(k)
}
const formatter = (k: Field) =>
  k === 'value' || k === 'rd'
    ? yuan
    : k === 'score' || k === 'operatingScore'
      ? (n: number) => comma(Math.round(n))
      : short
function Breakdown({ f, r }: { f: Frame; r?: Frame }) {
  const a = scoreParts(f),
    b = r ? scoreParts(r) : undefined
  return (
    <div className="eo-summary">
      <div>
        <strong>{when(f.turn)}</strong>
        <strong>{f.name}</strong>
        {r && <strong>{r.name === f.name ? tr('历史记录', 'Ghost') : r.name}</strong>}
      </div>
      {(Object.keys(a) as (keyof typeof a)[]).map(k => (
        <div key={k}>
          <span>{k === 'tech' ? tr('科技', 'Tech') : label(k)}</span>
          <b>{comma(a[k])}</b>
          {b && <b>{comma(b[k])}</b>}
        </div>
      ))}
      <div>
        <strong>{tr('经营分', 'Operating score')}</strong>
        <b>{comma(f.operatingScore)}</b>
        {r && <b>{comma(r.operatingScore)}</b>}
      </div>
      <div>
        <span>{tr('终局奖励', 'Completion bonus')}</span>
        <b>{comma(f.score - f.operatingScore)}</b>
        {r && <b>{comma(r.score - r.operatingScore)}</b>}
      </div>
      <div>
        <strong>{tr('综合分', 'Overall')}</strong>
        <b>{comma(f.score)}</b>
        {r && <b>{comma(r.score)}</b>}
      </div>
    </div>
  )
}
export function Comparison({
  run,
  other,
  review = false,
  branch,
}: {
  run: Run
  other?: Run
  review?: boolean
  branch?: (t: number) => void
}) {
  const { frames, start } = run
  const last = frames.length - 1
  const [time, seek] = useState<number>()
  const t = Math.min(last, time ?? last)
  const [metric, set] = useState<Field>(other ? 'score' : 'value')
  const [actions, show] = useState(review)
  const f = frames[t],
    r = other?.frames[t]
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const belt = strip.current
    const selected = belt?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!belt || !selected) return
    if (
      selected.offsetLeft < belt.scrollLeft ||
      selected.offsetLeft + selected.offsetWidth > belt.scrollLeft + belt.clientWidth
    )
      belt.scrollLeft = selected.offsetLeft + selected.offsetWidth / 2 - belt.clientWidth / 2
  }, [t])
  if (last < start)
    return (
      <div className="eo-row eo-note">
        <LockKeyhole size={16} />
        {tr('结算后揭晓首季表现', 'First results appear after settlement')}
      </div>
    )
  const format = formatter(metric)
  const opponent = r && r.name === f.name ? tr('历史记录', 'Ghost') : r?.name
  const series = [run, ...(other ? [other] : [])].map((s, i) => ({
    name: i && opponent ? opponent : s.frames[t].name,
    color: colors[i],
    points: s.frames.slice(start, last + 1).map(v => v[metric]),
  }))
  const d = r ? f[metric] - r[metric] : 0
  const past = other && t > start ? frames[t - 1][metric] - other.frames[t - 1][metric] : undefined
  const over = metric !== 'rd' && past !== undefined && past <= 0 && d > 0
  const report = other ? leadHistory(run, other) : undefined
  const landmarks = [run, ...(other ? [other] : [])]
    .flatMap((s, j) =>
      s.frames
        .slice(start, last + 1)
        .flatMap(frame =>
          frame.models
            .filter(m => m.turn === frame.turn)
            .map(m => ({ ...m, owner: j ? opponent : frame.name, rival: !!j })),
        ),
    )
    .sort((a, b) => a.turn - b.turn)
  const keys = frames
    .filter(
      f =>
        f.turn >= start &&
        (f.models.some(m => m.turn === f.turn) ||
          f.medal ||
          f.commands.some(
            a =>
              a.type === 'project' ||
              a.type === 'deploy' ||
              (a.type === 'capital' && a.order.type === 'raise'),
          )),
    )
    .map(f => f.turn)
  return (
    <div className="eo-stack eo-review" data-quarter={t}>
      {report && review && (
        <div className="eo-debrief eo-bar">
          <span>
            {tr('领先 / 持平 / 落后', 'Ahead / Tied / Behind')} ·{' '}
            <b>
              {report.ahead} / {report.tied} / {report.behind}
            </b>{' '}
            {tr('季', 'q')}
          </span>
          {!!report.changes.length && (
            <div className="eo-wrap">
              {tr('领先方交替', 'Lead changes')}{' '}
              {report.changes.map(x => (
                <button
                  key={x}
                  className="eo-link"
                  onClick={() => {
                    seek(x)
                    set('score')
                  }}
                >
                  {when(x)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <Timeline
        min={start}
        max={last}
        value={t}
        onChange={seek}
        markers={[...new Set([...keys, ...landmarks.map(m => m.turn)])]}
      />
      <div className="eo-analysis">
        <div>
          <div className="eo-bar">
            <strong>{label(metric)}</strong>
            {r ? (
              <b className={over ? 'eo-overtake' : 'eo-red'} key={t}>
                {over
                  ? tr('反超！', 'Overtake! ')
                  : metric === 'rd'
                    ? tr('支出差 ', 'Spend gap ')
                    : d === 0
                      ? tr('持平 ', 'Tied ')
                      : d > 0
                        ? tr('领先 ', 'Ahead ')
                        : tr('落后 ', 'Behind ')}
                {metric === 'rd' && d > 0 ? '+' : ''}
                {format(metric === 'rd' ? d : Math.abs(d))}
              </b>
            ) : (
              <b>{format(f[metric])}</b>
            )}
          </div>
          <Plot series={series} start={start} turn={t} format={format} select={seek} />
          {r && (
            <div className="eo-advantage">
              <small>{tr('季度优势 · 综合分', 'Quarterly lead · Score')}</small>
              <div>
                {frames.slice(start, last + 1).map(v => {
                  const diff = v.score - other!.frames[v.turn].score
                  return (
                    <button
                      key={v.turn}
                      data-diff={Math.sign(diff)}
                      aria-label={when(v.turn) + ' ' + diff}
                      title={when(v.turn) + ' ' + diff}
                      onClick={() => seek(v.turn)}
                      aria-pressed={v.turn === t}
                    />
                  )
                })}
              </div>
            </div>
          )}
        </div>
        <div className="eo-stats">
          <div>
            <small>{when(t)}</small>
            <strong>{f.name}</strong>
            <strong>{opponent ?? tr('环比', 'Change')}</strong>
          </div>
          {fields.map(k => {
            const prev = frames[t - 1]
            return (
              <button key={k} aria-pressed={metric === k} onClick={() => set(k)}>
                <span>{label(k)}</span>
                <b>
                  <Rolling n={f[k]} format={formatter(k)} />
                </b>
                <b>
                  {r ? (
                    <Rolling n={r[k]} format={formatter(k)} />
                  ) : prev ? (
                    (f[k] > prev[k] ? '+' : '') + formatter(k)(f[k] - prev[k])
                  ) : (
                    '—'
                  )}
                </b>
              </button>
            )
          })}
        </div>
      </div>
      {!!landmarks.length && (
        <div ref={strip} className="eo-nodes" aria-label={tr('模型突破', 'Model milestones')}>
          {landmarks.map(m => (
            <button
              data-rival={m.rival}
              key={String(m.rival) + m.id}
              aria-pressed={m.turn === t}
              onClick={() => {
                seek(m.turn)
                set('quality')
              }}
              title={m.name}
            >
              <small>
                {when(m.turn)} · {m.params}B
              </small>
              <b>
                {other && m.owner + ' / '}
                {m.name} · {m.quality}
              </b>
            </button>
          ))}
        </div>
      )}
      <details className="eo-note eo-breakdown">
        <summary data-testid="eo-score-details">
          {tr('评分明细与训练开支', 'Score details and training costs')}
        </summary>
        <Breakdown f={f} r={r} />
        {tr(
          '经营分由七项相加后取整，破产归零。胜利每项、剧本与周赛每星各加 20,000 分。训练支出包括数据与标注费、按训练负载分摊的算力费用，排除工资和设备采购。',
          'The seven terms are summed and rounded. Bankruptcy resets the total. Each victory or star earns 20,000. Training includes data, labeling and compute allocated by load. Wages and chip purchases are excluded.',
        )}
      </details>
      <div className="eo-bar">
        <button
          className="eo-row"
          data-testid="eo-steps"
          onClick={() => show(!actions)}
          aria-expanded={actions}
        >
          <History size={17} />
          {tr('操作与关键事件', 'Actions and key events')} {actions ? '−' : '+'}
        </button>
        {branch && (
          <button className="eo-btn" data-testid="eo-branch" onClick={() => branch(t)}>
            <GitBranch size={16} />
            {tr('从 ', 'Retry from ')}
            {when(t)}
            {tr(' 重试', '')}
          </button>
        )}
      </div>
      {actions && <Steps key={t} f={f} r={r} />}
    </div>
  )
}
export interface ReviewProps {
  run: Run
  other?: Run
  duel: (r: Run) => void
  branch: (t: number) => void
  giants: () => void
  again?: () => void
  board?: () => void
}
export function Review({ run, other, branch, duel, giants, again, board }: ReviewProps) {
  const {
    session: { game: g },
    entry: e,
  } = run
  const result = other ? duelResult(run, other) : null
  const finished = run.complete || result !== null
  const win = result !== null ? result > 0 : e.season === 'career' ? g.status === 'won' : run.stars > 0
  const title =
    result !== null
      ? result === 0
        ? tr('平局', 'Draw')
        : win
          ? tr('对战胜利', 'Duel won')
          : tr('对战失利', 'Duel lost')
      : g.status === 'bankrupt'
        ? tr('破产', 'Bankrupt')
        : e.season !== 'career' && finished
          ? win
            ? e.season.startsWith('week-')
              ? tr('周赛达标', 'Weekly cleared')
              : tr('改写历史', 'Challenge cleared')
            : tr('挑战失败', 'Challenge failed')
          : finished
            ? win
              ? tr('生涯胜利', 'Career won')
              : tr('存续至终局', 'Survived')
            : tr('季度回顾', 'Quarter recap')
  const compatible = e.trace.expansionAt === 0 && typeof e.trace.historical === 'boolean'
  return (
    <div className="eo-stack">
      <FrameTitle
        code={seasonName(e.season) + ' / #' + e.trace.seed}
        tools={
          <div className="eo-wrap">
            <button className="eo-btn" onClick={() => downloadRecord(e)} data-testid="eo-export">
              <Download size={16} />
              {tr('导出', 'Export')}
            </button>
            <button className="eo-btn" onClick={giants}>
              <Orbit size={16} />
              {tr('历史巨头', 'Rivals')}
            </button>
            {compatible && (
              <button className="eo-btn" onClick={() => duel(run)}>
                <Swords size={16} />
                {tr('挑战此局', 'Race this run')}
              </button>
            )}
            {compatible && again && (
              <button className="eo-btn primary" data-testid="eo-again" onClick={again}>
                <RotateCcw size={16} />
                {tr('再来一局', 'Play again')}
              </button>
            )}
          </div>
        }
      >
        {title}
      </FrameTitle>
      <div className="eo-finish">
        <div className="eo-row">
          <Trophy size={28} />
          <div>
            <small>
              <Setting {...e.trace} />
            </small>
            <b>{g.name}</b>
          </div>
        </div>
        {e.season !== 'career' && <Stars n={run.stars} />}
        <span>
          {comma(run.score)}
          {other && (
            <>
              {' '}
              <small>VS</small> {comma(other.score)}
            </>
          )}
        </span>
        {board && run.ranked && (
          <button className="eo-row" onClick={board}>
            <ShieldCheck size={17} />
            {tr('查看排名', 'View ranking')}
            <ArrowRight size={15} />
          </button>
        )}
      </div>
      {e.season === 'career' ? <Victories game={g} /> : <Objectives goals={run.goals} />}
      <Comparison run={run} other={other} review branch={compatible ? branch : undefined} />
    </div>
  )
}
