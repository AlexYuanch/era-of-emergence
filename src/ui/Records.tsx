import { ACCELERATORS } from '../lab'
import { corpora, type CorpusId } from '../lab/data'
import { trialName } from '../game/trials'
import { centerTiers, storageTiers } from '../game/facility'
import { mixes } from '../game/format'
import { tr, labels } from '../i18n'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, History, GitBranch } from 'lucide-react'
import type { Game } from '../game/types'
import { benchmark } from '../game/world'
import { cap, channels, deltaMoney, focuses, pct, short, when, yuan } from '../game/format'
import { KeyStat, Line, Segmented } from './Elements'

const metrics = labels(
  { value: '估值', income: '营收', users: '用户', cash: '现金', quality: '模型能力' },
  { value: 'Valuation', income: 'Revenue', users: 'Users', cash: 'Cash', quality: 'Capability' },
)
type Metric = keyof typeof metrics
function show(k: Metric, n: number) {
  return k === 'quality' || k === 'users' ? short(n) : yuan(n)
}
function Series({ s, index, onChange }: { s: Game; index: number; onChange: (i: number) => void }) {
  const [key, setKey] = useState<Metric>('value')
  const [log, setLog] = useState(true)
  const points = s.ledger.map(l => l[key])
  const peers = key === 'value' ? s.ledger.map(l => benchmark(l.turn, s.expert)) : []
  const transform = (n: number) => (log && key !== 'quality' ? Math.sign(n) * Math.log10(Math.abs(n) + 1) : n)
  const all = [...points, ...peers].map(transform)
  const low = log && key !== 'quality' ? Math.min(...all) - 0.15 : Math.min(...all, 0),
    high = Math.max(...all, low + 0.5)
  const x = (i: number) => 14 + (602 * i) / Math.max(1, points.length - 1)
  const y = (v: number) => 156 - (140 * (transform(v) - low)) / (high - low)
  const path = (a: number[]) => a.map((n, i) => x(i) + ',' + y(n)).join(' ')
  const dots = points.map((_, i) => i)
  const spot = points[index]
  function select(clientX: number, r: DOMRect) {
    onChange(
      cap(
        Math.round(((((clientX - r.left) / r.width) * 630 - 14) / 602) * (points.length - 1)),
        0,
        points.length - 1,
      ),
    )
  }
  return (
    <div className="stack tight">
      <Segmented
        label={tr('曲线指标', 'Chart metric')}
        value={key}
        options={(Object.keys(metrics) as Metric[]).map(k => [k, metrics[k]])}
        onChange={setKey}
      />
      <div className="bar wrap">
        <span className="dim">
          {when(index)}　{metrics[key]} <b>{show(key, spot)}</b>
        </span>
        {key !== 'quality' && (
          <label className="spoilers">
            <input type="checkbox" checked={log} onChange={e => setLog(e.target.checked)} />
            {tr('对数刻度', 'Log scale')}
          </label>
        )}
      </div>
      <div className="history-chart">
        <svg
          viewBox="0 0 630 172"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            metrics[key] +
            tr('随季度变化，当前选中 ', ' by quarter. Selected ') +
            when(index) +
            ' ' +
            show(key, spot)
          }
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId)
            select(e.clientX, e.currentTarget.getBoundingClientRect())
          }}
          onPointerMove={e => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              select(e.clientX, e.currentTarget.getBoundingClientRect())
          }}
        >
          {[16, 51, 86, 121, 156].map(n => (
            <line x1="14" x2="616" y1={n} y2={n} key={n} stroke="#e6e7e3" />
          ))}
          {peers.length > 0 && (
            <polyline
              points={path(peers)}
              stroke="#898d88"
              strokeWidth="1.8"
              strokeDasharray="5 5"
              fill="none"
            />
          )}
          <line x1={x(index)} x2={x(index)} y1={9} y2={162} stroke="#a5a7a1" strokeDasharray="3 4" />
          <polyline
            points={path(points)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {dots.map(i => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(points[i])}
              r={i === index ? 5 : 2}
              fill="var(--accent)"
              stroke={i === index ? 'white' : 'none'}
              strokeWidth={2}
            />
          ))}
          {key === 'value' && <circle cx={x(index)} cy={y(peers[index])} r="3.3" fill="#777b75" />}
        </svg>
      </div>
      <div className="bar dim">
        <span>{when(0)}</span>
        {key === 'value' && (
          <span>
            {tr('虚线 · 当季对手最高', 'Dashed · Rival leader ')}
            {yuan(peers[index])}
          </span>
        )}
        <span>{when(points.length - 1)}</span>
      </div>
      <label className="field">
        <input
          className="timeline-slider"
          aria-label={tr('回顾季度', 'Selected quarter')}
          type="range"
          min={0}
          max={points.length - 1}
          step={1}
          value={index}
          onChange={e => onChange(Number(e.target.value))}
        />
      </label>
    </div>
  )
}
export function Records({
  game: s,
  onBranch,
  initial,
}: {
  game: Game
  onBranch?: (i: number) => void
  initial?: number
}) {
  const [index, updateIndex] = useState(initial ?? Math.max(0, s.ledger.length - 1))
  const [confirm, setConfirm] = useState(false)
  const setIndex = (i: number) => {
    setConfirm(false)
    updateIndex(i)
  }
  const l = s.ledger[index]
  if (!l)
    return (
      <div className="empty-view">
        <History size={32} />
        <h3>{tr('首季尚未结算', 'No results yet')}</h3>
        <p>
          {tr(
            '每季的收支、经营决策、用户反馈和历史冲击都会记录在这里。',
            'Quarterly finances, decisions, feedback and industry events will appear here.',
          )}
        </p>
      </div>
    )
  return (
    <div className="spread history-split">
      <section className="stack">
        <h3>
          {tr('公司成长轨迹', 'Company history')}
          <small>{tr('选择曲线上的季度', 'Select a quarter on the chart')}</small>
        </h3>
        <Series s={s} index={index} onChange={setIndex} />
        <div className="bar">
          <button className="btn minor" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ArrowLeft size={14} />
            {tr('上一季', 'Previous')}
          </button>
          <b>{when(l.turn)}</b>
          <button
            className="btn minor"
            disabled={index === s.ledger.length - 1}
            onClick={() => setIndex(index + 1)}
          >
            {tr('下一季', 'Next')}
            <ArrowRight size={14} />
          </button>
        </div>
        <div>
          <Line label={tr('当季服务收入', 'Service revenue')}>{yuan(l.income)}</Line>
          {l.otherIncome > 0 && (
            <Line label={tr('一次性合同收入', 'One-off contracts')}>{yuan(l.otherIncome)}</Line>
          )}
          <Line label={tr('经营支出（含一次性投入）', 'Expenses incl. one-off costs')}>
            {yuan(l.expenses)}
          </Line>
          <Line label={tr('投资及融资净流入', 'Net investment and financing')}>
            {deltaMoney(l.capitalFlow)}
          </Line>
          <Line label={tr('季度利润', 'Quarterly profit')}>{deltaMoney(l.profit)}</Line>
          <Line label={tr('季末资金', 'Closing cash')}>{yuan(l.cash)}</Line>
          <Line label={tr('股权估值', 'Equity value')} tone="total">
            {yuan(l.value)}
          </Line>
          <Line label={tr('创始人持股', 'Founder stake')}>{pct(l.founder, 2)}</Line>
        </div>
        {onBranch && (
          <div className="stack tight">
            {confirm ? (
              <>
                <p>
                  {tr(
                    '从所选季度开始时重新经营。当前结局将存入“上次对局”，覆盖原备份。',
                    'Start at the beginning of this quarter. Your current ending will replace the Previous game backup.',
                  )}
                </p>
                <div className="btn-row">
                  <button className="btn secondary" onClick={() => setConfirm(false)}>
                    {tr('取消', 'Cancel')}
                  </button>
                  <button
                    data-testid="confirm-branch"
                    className="btn primary"
                    onClick={() => onBranch(index)}
                  >
                    {tr('确认重玩', 'Confirm replay')}
                  </button>
                </div>
              </>
            ) : (
              <button className="btn secondary" data-testid="branch" onClick={() => setConfirm(true)}>
                <GitBranch size={16} />
                {tr('从这季重新开始', 'Replay from')}　{when(index)}
              </button>
            )}
          </div>
        )}
      </section>
      <aside className="summary stack">
        <h3>
          {when(l.turn)} {tr('· 经营记录', ' · Operating record')}
        </h3>
        <div className="grid3">
          <KeyStat label={tr('团队', 'Team')}>{short(l.team)}</KeyStat>
          <KeyStat label={tr('芯片', 'Chips')}>{short(l.gpu)}</KeyStat>
          <KeyStat label={tr('信任', 'Trust')}>{l.trust}</KeyStat>
        </div>
        <div>
          <Line label={tr('工作重心', 'Team focus')}>{focuses[l.focus]}</Line>
          {l.gpu > 0 && (
            <Line label={tr('硬件', 'Hardware')}>
              {ACCELERATORS.find(d => d.id === l.device)?.name} {l.routing ? ' · +12%' : ''}
            </Line>
          )}
          <Line label={tr('数据中心', 'Data center')}>
            {centerTiers()[l.facility.center].label} · {storageTiers()[l.facility.storage].label}
          </Line>
          {l.trial && <Line label={tr('技术试点', 'Trial')}>{trialName(l.trial)}</Line>}
          {l.corpus && (
            <Line label={tr('线上语料', 'Live data')}>
              {corpora()[l.corpus as CorpusId]?.name ?? mixes[l.corpus as keyof typeof mixes]}
            </Line>
          )}
          <Line label={tr('训练配额', 'Training cap')}>{pct(l.allocation)}</Line>
          {l.online && (
            <>
              <Line label={tr('线上模型', 'Live model')}>{l.online}</Line>
              <Line label={tr('渠道与定价', 'Channel and price')}>
                {channels[l.channel]} · {pct(l.pricing)}
              </Line>
            </>
          )}
          <Line label={tr('模型最高能力', 'Peak capability')}>{l.quality}</Line>
          <Line label={tr('累计研究', 'Technologies')}>
            {l.tech} {tr('项', '')}
          </Line>
          <Line label={tr('活跃用户', 'Active users')}>{short(l.users)}</Line>
        </div>
        <hr />
        <div className="stack tight">
          <h4>{tr('当季决策', 'Decisions')}</h4>
          {l.actions.length ? (
            l.actions.map((x, i) => (
              <p className="log-row" key={i}>
                {x}
              </p>
            ))
          ) : (
            <p>{tr('维持上季经营配置。', 'No changes to the prior quarter’s setup.')}</p>
          )}
          {l.notes.map(n => (
            <p className="accent" key={n}>
              {n}
            </p>
          ))}
        </div>
        <div className="stack tight">
          <h4>{tr('反馈', 'Feedback')}</h4>
          <p>{l.feedback}</p>
        </div>
        <details>
          <summary>
            {tr('当季动态 ·', 'Industry events · ')}
            {l.news.length} {tr('条', '')}
          </summary>
          {l.news.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </details>
      </aside>
    </div>
  )
}
