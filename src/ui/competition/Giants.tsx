import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  ArrowDownRight,
  ChartSpline,
  ChartNoAxesColumnIncreasing,
  Radar as RadarIcon,
  Sparkles,
} from 'lucide-react'
import { Source } from '../Elements'
import { tr } from '../../i18n'
import { comma, when } from '../../game/format'
import { USD_CNY } from '../../finance'
import {
  metricName,
  metricValue,
  metrics,
  player,
  standings,
  historical,
  rivalry,
  milestones,
  type Metric,
  type Company,
} from '../../competition/history'
import type { Run } from '../../competition/replay'
import { FrameTitle, Timeline } from './common'
import { Plot, Radar, Rolling, colors } from './Charts'
import './charts.css'

function origin(row: Company, k: Metric) {
  if (k !== 'value' || !row.mark) return tr('模拟', 'Sim')
  return {
    official: tr('披露', 'Public'),
    estimate: tr('推算', 'Est.'),
    reported: tr('报道', 'Report'),
    simulated: tr('模拟', 'Sim'),
  }[row.mark.kind]
}
export function Delta({ delta }: { delta: number | null }) {
  return (
    <span className="eo-change" data-up={!!delta && delta > 0}>
      {delta ? delta > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} /> : null}
      {delta === null ? tr('新', 'New') : delta ? Math.abs(delta) : '–'}
    </span>
  )
}
export function Giants({ run }: { run: Run }) {
  const { frames } = run
  const [t, seek] = useState(Math.max(0, frames.length - 1))
  const [metric, choose] = useState<Metric>('quality')
  const [rival, focus] = useState('OpenAI')
  const [extra, pin] = useState('Google')
  const [mode, set] = useState<'line' | 'radar'>('line')
  const expert = run.session.game.expert
  const history = useMemo(
    () =>
      Array.from({ length: 39 }, (_, i) => [
        ...historical(i, expert),
        ...(frames[i] ? [player(frames[i])] : []),
      ]),
    [frames, expert],
  )
  const rows = history[t]
  const target = rows.find(x => x.key === rival) ?? rows[0]
  const ranked = standings(rows, metric)
  const order = [...ranked, ...rows.filter(x => x.values[metric] === null).map(r => ({ ...r, rank: 0 }))]
  const prev = standings(history[t - 1] ?? [], metric)
  const personal = ranked.find(x => x.key === 'me')
  const before = prev.find(x => x.key === 'me')
  const comparison = rivalry(frames.slice(run.start, t + 1), target.key, metric, expert)
  const events = useMemo(() => milestones(target.key), [target.key])
  const released = events.filter(x => x.turn <= t)
  const markers = [
    ...new Set([
      ...events.map(x => x.turn),
      ...frames.filter(f => f.models.some(m => m.turn === f.turn)).map(f => f.turn),
    ]),
  ]
  const format = (n: number) => metricValue(metric, n)
  const high = Math.max(...ranked.map(x => x.values[metric]!), 0)
  const low = Math.min(...ranked.map(x => x.values[metric]!), 0)
  const range = high - low || 1
  const zero = (-low / range) * 100
  const ids = [...new Set([...(rows.some(r => r.key === 'me') ? ['me'] : []), target.key, extra])].filter(
    id => rows.some(r => r.key === id),
  )
  const series = ids.map((id, i) => ({
    name: rows.find(r => r.key === id)!.name,
    color: colors[ids.includes('me') ? i : i + 1],
    dash: i === 2 ? '6 4' : undefined,
    points: history.map(list => list.find(r => r.key === id)?.values[metric] ?? null),
  }))
  const over = before && personal && before.rank > personal.rank
  const passed = comparison.passes.includes(t)
  const source = metric === 'value' && target.mark ? target.mark : target.source
  return (
    <div className="eo-stack" data-quarter={t}>
      <FrameTitle
        code={when(t) + ' / ' + tr('模拟竞争', 'Simulation')}
        tools={
          <select
            data-testid="eo-metric"
            aria-label={tr('指标', 'Metric')}
            value={metric}
            onChange={e => choose(e.target.value as Metric)}
          >
            {metrics.map(k => (
              <option key={k} value={k}>
                {metricName(k)}
              </option>
            ))}
          </select>
        }
      >
        {metricName(metric)} {personal && <em className="eo-red">#{personal.rank}</em>}
      </FrameTitle>
      <Timeline value={t} max={38} onChange={seek} markers={markers} />
      <div className="eo-race-grid">
        <div>
          <div className="eo-bar eo-muted">
            <small>
              <ChartNoAxesColumnIncreasing size={15} /> {tr('季度排名', 'Quarterly ranks')} ·{' '}
              {metric === 'perMillion' ? tr('越低越好', 'Lower wins') : tr('越高越好', 'Higher wins')}
            </small>
            {passed ? (
              <b key={metric + t + target.key} className="eo-overtake">
                <Sparkles size={15} /> {tr('超越 ', 'Passed ')}
                {target.name}
              </b>
            ) : over ? (
              <b key={t} className="eo-overtake">
                <Sparkles size={15} /> {tr('反超', 'Up')} +{before.rank - personal.rank}
              </b>
            ) : (
              <small>
                {t < run.start
                  ? tr('剧本继承的经营记录', 'Inherited scenario history')
                  : frames[t]
                    ? tr('按已结算数据', 'Settled data')
                    : tr('本季尚无玩家成绩', 'No player result this quarter')}
              </small>
            )}
          </div>
          <div className="eo-bars" style={{ height: 'calc(var(--bar) * ' + order.length + ')' }}>
            {order.map((r, i) => {
              const v = r.values[metric],
                old = prev.find(x => x.key === r.key)
              const Row = r.key === 'me' ? 'div' : 'button'
              return (
                <Row
                  key={r.key}
                  className="eo-rank"
                  data-me={r.key === 'me'}
                  data-focus={r.key === target.key}
                  style={{ transform: 'translateY(' + i * 100 + '%)' }}
                  onClick={r.key === 'me' ? undefined : () => focus(r.key)}
                  aria-label={r.name + ' ' + metricValue(metric, v)}
                >
                  <span>{r.rank || '—'}</span>
                  <b>{r.name}</b>
                  <div className="eo-track">
                    <i
                      style={{
                        marginLeft: zero + (Math.min(0, v ?? 0) / range) * 100 + '%',
                        width: (v === null ? 0 : (Math.abs(v) / range) * 100) + '%',
                      }}
                    />
                    {low < 0 && <span style={{ left: 'clamp(0px,' + zero + '%,100% - 1px)' }} />}
                  </div>
                  <span>
                    {v !== null && metric === 'value' && <small>{origin(r, metric)}</small>}
                    {v === null ? '—' : <Rolling n={v} format={format} />}
                  </span>
                  <Delta delta={r.rank ? (old ? old.rank - r.rank : null) : 0} />
                </Row>
              )
            })}
          </div>
          <p className="eo-note">
            {tr(
              '点击公司对照。模型、用户、芯片、成本与非标杆估值均为模拟。',
              'Select a rival. Models, users, chips, costs and non-benchmark values are simulated.',
            )}
          </p>
          <details className="eo-note">
            <summary>{tr('指标与来源', 'Methods and sources')}</summary>
            {tr(
              '估值以游戏汇率 1 美元兑 7 元换算，沿用最近节点。能力取自生涯对手曲线或补充模拟，技术领先度为能力减当季前沿。开放模型按年表开放类发布计数，不能代表实际总数。其余维度以当季市场、技术、硬件和参考实验室推演。空缺不参与排名。',
              'Valuations carry the latest mark at ¥7/USD. Capability uses career rivals or a simulated extension. Gap is capability minus frontier. Open counts use tagged model events only. Other estimates simulate a lab given contemporary chips, market and tech. Missing data is unranked.',
            )}
          </details>
        </div>
        <div className="eo-rival">
          <div className="eo-bar">
            <div>
              <h3>{target.name}</h3>
              <small>{target.family}</small>
            </div>
            <div className="eo-toggle">
              <button aria-pressed={mode === 'line'} onClick={() => set('line')}>
                <ChartSpline size={16} /> {tr('趋势', 'Trend')}
              </button>
              <button aria-pressed={mode === 'radar'} onClick={() => set('radar')} data-testid="eo-radar">
                <RadarIcon size={16} /> {tr('雷达', 'Radar')}
              </button>
            </div>
          </div>
          {mode === 'line' ? (
            <Plot series={series} turn={t} select={seek} format={format} />
          ) : (
            <Radar rows={rows} ids={ids} />
          )}
          <div className="eo-bar">
            <small>{tr('叠加公司', 'Compare with')}</small>
            <select
              aria-label={tr('叠加公司', 'Compare with')}
              value={rows.some(x => x.key === extra) && extra !== target.key ? extra : ''}
              onChange={e => pin(e.target.value)}
            >
              <option value="">—</option>
              {rows
                .filter(r => r.key !== 'me' && r.key !== target.key)
                .map(r => (
                  <option key={r.key} value={r.key}>
                    {r.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="eo-duo-stats">
            <div>
              <small>{tr('首次超越', 'First pass')}</small>
              <b>
                {comparison.firstPass === undefined ? (
                  '—'
                ) : (
                  <button className="eo-link" onClick={() => seek(comparison.firstPass!)}>
                    {when(comparison.firstPass)}
                  </button>
                )}
              </b>
            </div>
            <div>
              <small>{tr('领先季度', 'Ahead · q')}</small>
              <b>{comparison.ahead}</b>
            </div>
            <div>
              <small>{tr('落后季度', 'Behind · q')}</small>
              <b>{comparison.behind}</b>
            </div>
          </div>
          {comparison.first !== undefined && comparison.first !== comparison.firstPass && (
            <button className="eo-note eo-link" onClick={() => seek(comparison.first!)}>
              {tr('首次领先', 'First lead')} · {when(comparison.first)}
            </button>
          )}
          {metric === 'value' && target.mark && target.mark.kind !== 'simulated' && (
            <small className="eo-note">
              US${comma(target.mark.usdBillions * 1000)}M × {USD_CNY} ≈{' '}
              {metricValue('value', target.values.value)}
              {target.mark.conditionalShares && (
                <>
                  <br />
                  {tr('按超额配售权全部行使时股数推算。', 'Assumes the full overallotment option.')}
                </>
              )}
            </small>
          )}
          {source && (
            <small className="eo-note">
              {metric === 'value' && target.mark ? origin(target, metric) : tr('史料', 'History')} ·{' '}
              {source.date} <Source url={source.url}>{source.title}</Source>
            </small>
          )}
          {!!released.length && (
            <details className="eo-note eo-rival-events">
              <summary>
                {tr('技术节点', 'Technical milestones')} · {released.length}
              </summary>
              {released
                .slice()
                .reverse()
                .map(e => (
                  <div key={e.date + e.title}>
                    <button onClick={() => seek(e.turn)} className="eo-link">
                      {when(e.turn)}
                    </button>
                    <Source url={e.url}>{e.title}</Source>
                  </div>
                ))}
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
