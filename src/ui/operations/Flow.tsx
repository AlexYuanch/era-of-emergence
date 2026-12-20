import { experimentIds, experimentRP, experimentSource } from '../../game/experiments'
import { trialName } from '../../game/trials'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  Award,
  Check,
  CircleHelp,
  CircuitBoard,
  FlaskConical,
  ChevronRight,
  Clock3,
  Flag,
  Gauge,
  Layers3,
  PackageOpen,
  Wallet,
  Zap,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { ACCELERATORS, familyOf } from '../../lab'
import { tr } from '../../i18n'
import { allocationOptions, outlook } from '../../game/business'
import { missionGoals, missionLock } from '../../game/missions'
import { canSprint, pilotLoad } from '../../game/opening'
import { goals } from '../../game/ages'
import { storageGB, powerKW } from '../../game/facility'
import { reviewBacklog } from '../../game/responsibility'
import { channels, decimal, deltaMoney, pct, short, when, yuan } from '../../game/format'
import type { Game } from '../../game/types'
import type { PanelName, PanelProps } from '../contracts'
import { Audience, Disks, Endpoint, Inspection, Network, Silicon } from './Graphics'
import './flow.css'

type Forecast = ReturnType<typeof outlook>
type Step = {
  id: PanelName
  name: string
  art: ReactNode
  value: string
  note: string
  active: boolean
  warn?: boolean
}
type Props = Pick<PanelProps, 'game' | 'dispatch' | 'open'> & { forecast: Forecast; paused: boolean }

function priority(s: Game, f: Forecast): [string, PanelName] {
  if (s.status !== 'playing') return [tr('查看终局', 'See outcome'), 'ending']
  if (s.age.index > 0 && !s.age.charter) return [tr('选择时代方针', 'Choose policy'), 'decision']
  if (s.decision) return [s.decision.title, 'decision']
  if (f.cashEnd < 0) return [tr('弥补缺口 ', 'Shortfall ') + yuan(-f.cashEnd), 'capital']
  if (canSprint(s)) return [tr('极速开局', 'Quick start'), 'launch']
  if (pilotLoad(s)) return [tr('本季试发', 'Launch now'), 'launch']
  if (s.ap && !s.fleet.count) return [tr('配置算力', 'Set up chips'), 'fleet']
  if (f.m && (!f.serving?.ok || f.sla < 0.9))
    return [tr('缓解推理拥塞', 'Free up serving'), s.job ? 'train' : 'fleet']
  if (s.ap && s.models.length && !s.released.includes(s.models.at(-1)!.id))
    return [tr('发布新版本', 'Launch new model'), 'product']
  if (s.ap && !s.turn && !s.tech.length) return [tr('研究 BPE', 'Research BPE'), 'research']
  if (s.ap && !s.job && !s.models.length) return [tr('开始训练', 'Start training'), 'train']
  if (!missionLock(s)) return [tr('选择限时委托', 'Pick a contract'), 'missions']
  if (!s.ap) return [tr('查看季末预测', 'Preview quarter'), 'next']
  if (s.mission) {
    const check = missionGoals(s, f, s.mission.route)?.checks.find(c => !c.met)
    if (check) return [check.title, check.target]
  }
  const goal = goals(s).find(g => !g.achieved)
  if (goal && !(s.job && goal.tab === 'train')) return [goal.label, goal.tab]
  return [tr('查看季末预测', 'Preview quarter'), 'next']
}

export function Capacity({ game: s, forecast: f, dispatch }: Pick<Props, 'game' | 'forecast' | 'dispatch'>) {
  const load = s.pilotLoad + (f.training?.load ?? 0)
  const parts = [
    { title: tr('训练', 'Training'), value: load },
    { title: tr('推理', 'Serving'), value: f.load },
    { title: tr('空闲', 'Idle'), value: Math.max(0, 1 - f.utilization) },
  ]
  return (
    <article className="ops-panel capacity">
      <h3>
        <Gauge />
        {tr('分配算力', 'Compute split')} <small>{s.fleet.count ? pct(f.utilization, 1) : '—'}</small>
      </h3>
      <div className="share-bar" aria-hidden="true">
        {parts.map(v => (
          <span key={v.title} style={{ width: v.value * 100 + '%' }} />
        ))}
      </div>
      <div className="capacity-key">
        {parts.map(v => (
          <span key={v.title}>
            <i />
            {v.title}{' '}
            <b>{s.fleet.count ? (v.value > 0 && v.value < 0.001 ? '<0.1%' : pct(v.value, 1)) : '—'}</b>
          </span>
        ))}
      </div>
      <div className="cap-label">
        <span>
          {tr('训练上限', 'Training cap')} · 0 {tr('行动点', 'AP')}
        </span>
        {s.job && f.training && (
          <b>
            <Clock3 />
            {tr('预计 ', 'ETA ')}
            {f.training.left}
            {tr(' 季', 'q')}
          </b>
        )}
      </div>
      <div className="ops-split" role="group" aria-label={tr('训练占用上限', 'Training cap')}>
        {allocationOptions.map(value => (
          <button
            key={value}
            aria-pressed={value === s.allocation}
            data-limit={value}
            disabled={s.status !== 'playing'}
            onClick={() => {
              if (value !== s.allocation) dispatch({ type: 'allocation', value })
            }}
          >
            {pct(value)}
          </button>
        ))}
      </div>
    </article>
  )
}

function Treasury({ s, f, review }: { s: Game; f: Forecast; review: () => void }) {
  const series = [...s.ledger.slice(-7).map(l => l.cash), f.cashEnd]
  if (series.length === 1) series.unshift(s.cashStart)
  const high = Math.max(...series, 0),
    low = Math.min(...series, 0)
  const bars = [f.income, f.expenses]
  const maximum = Math.max(1, ...bars)
  return (
    <button className="ops-panel treasury" onClick={review} data-flow="treasury">
      <h3>
        <Wallet />
        {tr('季末预测', 'Quarter forecast')} <ArrowUpRight />
      </h3>
      <div className="treasury-cash">
        <div>
          <span>{tr('现金', 'Cash')}</span>
          <strong data-deficit={f.cashEnd < 0}>{yuan(f.cashEnd)}</strong>
        </div>
        <svg viewBox="0 0 128 45" aria-hidden>
          <path d="M0 40H128" stroke="#e6e8e4" />
          {series.map((v, i) => {
            const x = (124 * (i + 1)) / series.length
            const h = (34 * Math.abs(v)) / (high - low || 1)
            const baseline = 5 + (34 * high) / (high - low || 1)
            return (
              <rect
                x={x - 11}
                y={v < 0 ? baseline : baseline - h}
                width="11"
                key={i}
                height={Math.max(h, 1)}
                fill={i === series.length - 1 ? 'currentColor' : '#b9bfb8'}
                rx="2"
              />
            )
          })}
        </svg>
      </div>
      {bars.map((v, i) => (
        <div className={'ops-money row-' + i} key={i}>
          <span>{i ? tr('支出', 'Costs') : tr('营收', 'Sales')}</span>
          <i>
            <b style={{ width: pct(v / maximum, 2) }} />
          </i>
          <strong>{yuan(v)}</strong>
        </div>
      ))}
      {f.medal?.cash ? (
        <small>
          +{yuan(f.medal.cash)} {tr('委托奖金', 'contract bonus')}
        </small>
      ) : null}
    </button>
  )
}

export function Flow({ game: s, dispatch, open, forecast: f, paused }: Props) {
  const { facility: a, training: q } = f
  const chip = ACCELERATORS.find(g => g.id === s.fleet.gpu)!
  const backlog = reviewBacklog(s)
  const last = s.models.at(-1)
  const progress = s.job?.progress ?? (last ? 1 : 0)
  const [action, tab] = priority(s, f)
  const mission = s.mission && missionGoals(s, f, s.mission.route)
  const lab = experimentIds.findLast(
    id => experimentSource(id).turn <= s.turn && !s.experiments.some(e => e.id === id),
  )
  const offered = lab && !s.experiments.some(e => e.turn === s.turn)
  const overflow = a.spill && a.remote
  const usage = overflow
    ? tr('外租 ', 'Remote ') + storageGB(a.remote)
    : a.spill
      ? powerKW(a.kw)
      : storageGB(a.gb)
  const limit = overflow
    ? tr('超出 ', 'Over ') + powerKW(a.spill)
    : a.spill
      ? '/ ' + powerKW(a.hall.kw)
      : '/ ' + storageGB(a.store.gb)
  const steps: Step[] = [
    {
      id: 'center',
      name: tr('数据中心', 'Data center'),
      art: <Disks tier={s.facility.storage} active={!!a.gb} />,
      value: usage,
      note: limit,
      active: !!(a.gb || a.kw),
      warn: !!(a.spill || a.remote),
    },
    {
      id: 'fleet',
      name: tr('算力', 'Compute'),
      art: <Silicon family={familyOf(chip)} active={!!s.fleet.count} />,
      value: s.fleet.count ? short(s.fleet.count) + ' × ' + familyOf(chip) : tr('待配置', 'No chips'),
      note: s.fleet.count ? chip.name : tr('购入或云租', 'Buy or rent'),
      active: !!s.fleet.count,
    },
    {
      id: 'train',
      name: tr('训练', 'Training'),
      art: <Network active={!!s.job || !!last} progress={progress} route={(s.job?.model ?? last)?.route} />,
      value: s.job
        ? pct(progress, 1)
        : s.models.length + tr(' 个版本', s.models.length === 1 ? ' version' : ' versions'),
      note: q ? tr('本季 +', 'This turn +') + pct(q.delta, 1) : (last?.name ?? tr('选择配方', 'Pick recipe')),
      active: !!s.job || !!last,
    },
    {
      id: 'evaluation',
      name: tr('评测', 'Evaluation'),
      art: <Inspection active={!!last} load={backlog} />,
      value: tr('核查量 ', 'Review ') + (s.released.length ? backlog : '—'),
      note: tr('信任 ', 'Trust ') + decimal(s.trust),
      active: !!last,
      warn: s.governance.dispute === 'pending',
    },
    {
      id: 'product',
      name: tr('线上服务', 'Product'),
      art: <Endpoint active={!!f.m} />,
      value: f.m?.name ?? tr('未上线', 'Offline'),
      note: f.m ? channels[s.channel] : tr('选择渠道', 'Pick channel'),
      active: !!f.m,
      warn: !!f.m && !f.serving?.ok,
    },
    {
      id: 'report',
      name: tr('预计用户', 'Est. users'),
      art: <Audience active={!!f.demand} served={f.sla} />,
      value: short(f.users),
      note: tr('满足率 ', 'Served ') + (f.demand ? pct(f.sla) : '—'),
      active: !!f.users,
      warn: f.sla < 0.9,
    },
  ]
  return (
    <div className="ops-scroll" data-paused={paused} data-testid="operations">
      <div className="ops-layout">
        <div className="ops-head">
          <div>
            <Layers3 />
            <h2>{tr('运营图', 'Operations')}</h2>
            <span>{when(s.turn)}</span>
          </div>
          <button onClick={() => open(tab)} data-testid="ops-priority">
            <Flag />
            {action}
            <ArrowRight />
          </button>
        </div>
        <div className="ops-diagram">
          {steps.map((v, i) => (
            <div className={'ops-node stage-' + i} key={v.id}>
              <button data-flow={v.id} data-warning={v.warn} onClick={() => open(v.id)}>
                <span className="ops-node-name">
                  <small>0{i + 1}</small>
                  {v.name}
                </span>
                {v.art}
                <strong title={v.value}>{v.value}</strong>
                <span title={v.note}>{v.note}</span>
              </button>
              {i < 5 && (
                <span aria-hidden className="ops-wire" data-running={v.active && steps[i + 1].active}>
                  <i />
                  <ArrowRight />
                  <ArrowDown />
                  <ArrowLeft />
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="ops-grid">
          <Capacity game={s} forecast={f} dispatch={dispatch} />
          <Treasury s={s} f={f} review={() => open('report')} />
          <article className="ops-panel shortcuts">
            <h3>
              <Zap />
              {tr('本季行动', 'This quarter')}
              <small>
                {s.ap} {tr('行动点', 'AP')}
              </small>
            </h3>
            <button onClick={() => open('center', undefined, 'network')} data-flow="network">
              <CircuitBoard />
              {tr('机房调度', 'Routing')}{' '}
              <b>
                {s.routing ? (
                  <>
                    <Check /> +12%
                  </>
                ) : (
                  tr('去接线', 'Connect')
                )}
              </b>
              <ChevronRight />
            </button>
            <button onClick={() => open('trials')}>
              <Layers3 />
              {tr('技术试点', 'Trials')}
              <b>{s.trial && !f.trial.active ? tr('暂停', 'Paused') : trialName(s.trial)}</b>
              <ChevronRight />
            </button>
            {offered && !mission && (!s.turn || experimentSource(lab).turn === s.turn) ? (
              <button onClick={() => open('trials', undefined, `experiment:${lab}`)} data-flow="experiment">
                <FlaskConical />
                {tr('动手实验', 'Experiment')}
                <b>
                  +{experimentRP} {tr('科研点', 'RP')}
                </b>
                <ChevronRight />
              </button>
            ) : (
              <button onClick={() => open('missions')}>
                <Award />
                {tr('限时委托', 'Contracts')}{' '}
                <b>{mission ? mission.count + '/' + mission.checks.length : tr('查看', 'View')}</b>
                <ChevronRight />
              </button>
            )}
            <button
              onClick={() =>
                open(
                  s.status !== 'playing'
                    ? 'ending'
                    : s.decision || (!s.age.charter && s.age.index)
                      ? 'decision'
                      : 'next',
                )
              }
            >
              <PackageOpen />
              {tr('结算净额', 'Net at close')} <b>{deltaMoney(f.settlement)}</b>
              <ChevronRight />
            </button>
          </article>
        </div>
        <button className="ops-help" onClick={() => open('help')}>
          <CircleHelp />
          {tr('操作指南', 'Field guide')}
        </button>
      </div>
    </div>
  )
}
