import { Unlocks } from '../news/Unlocks'
import {
  ArrowRight,
  ChevronRight,
  BookOpen,
  Zap,
  Wallet,
  UserRound,
  FileCheck2,
  LockKeyhole,
} from 'lucide-react'
import { tr } from '../../i18n'
import { ages, charters, gradeEffects, gradeTitles } from '../../game/ages'
import { rewards } from '../../game/decisions'
import { alias, activeEvents, effectText, events } from '../../game/world'
import { when } from '../../game/format'
import { Link, Source } from '../Elements'
import { MissionLink } from '../missions'
import { ReviewMeter } from '../Provenance'
import { history } from '../../history'
import { localizeEvent } from '../../i18n/history'
import { Brief } from './Brief'
import { Evidence } from './Evidence'
import { IncidentScene } from './IncidentScene'
import type { PanelProps } from '../contracts'
import type { Charter, Decision as Incident } from '../../game/types'

function Consequences({ choice, lock }: { choice: Incident['choices'][number]; lock: string }) {
  const { name, effort, cost, dispute, points = 0, trust = 0, demand = 0, ...extra } = choice
  const costs = {
    effort,
    cost,
    points: Math.min(points, 0),
    trust: Math.min(trust, 0),
    demand: Math.min(demand, 0),
  }
  const gains = {
    ...extra,
    dispute: dispute === 'pending' ? dispute : undefined,
    points: Math.max(points, 0),
    trust: Math.max(trust, 0),
    demand: Math.max(demand, 0),
  }
  const spend = Object.values(costs).some(Boolean)
  return (
    <span className="choice-effects">
      {spend && <span className="choice-cost">{rewards({ name, ...costs })}</span>}
      {(!spend || Object.values(gains).some(Boolean)) && <span>{rewards({ name, ...gains })}</span>}
      {lock && <b>{lock}</b>}
    </span>
  )
}

export default function Decision({ game: s, dispatch, open, close }: PanelProps) {
  const l = s.ledger.at(-1)
  const era = ages[s.age.index]
  const event = s.decision
  const release = s.models.at(-1)
  const ready = release?.turn === s.turn - 1 && release.id !== s.live
  if (s.age.index > 0 && !s.age.charter)
    return (
      <div className="workspace pad stack">
        <div className="eyebrow active">
          {tr('时代', 'Age')} {era.numeral} · {gradeTitles[s.age.grade]}
        </div>
        <h2>
          {tr('进入', 'Enter the ')}
          {era.name}
        </h2>
        <p>
          {era.motto} {gradeEffects[s.age.grade]}
        </p>
        <hr />
        <h3>
          {tr('选择本时代方针', 'Choose a policy')}
          <small>
            {tr('选定后持续到', 'In effect through')} {when(era.end)}
          </small>
        </h3>
        {(Object.keys(charters) as Charter[]).map(id => (
          <button
            key={id}
            data-charter={id}
            className="decision-option"
            onClick={() => dispatch({ type: 'charter', charter: id })}
          >
            <div>
              <strong>{charters[id].name}</strong>
              <p>{charters[id].desc}</p>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
        <Link onClick={() => open('race')}>{tr('查看时代与胜利路线', 'View ages and victories')}</Link>
      </div>
    )
  const news = activeEvents(s.turn)
  const count = events(s.turn).length
  const record = event?.source && history.find(e => e.id === event.source)
  const source = record ? localizeEvent(record) : null
  return (
    <div className="workspace pad stack briefing">
      {l && <Brief game={s} details={() => open('report')} />}
      {event && (
        <div className="stack incident" data-incident={event.id}>
          <div className="incident-title">
            <div>
              <div className="eyebrow active">
                {source
                  ? tr('史实改编 · 模拟决策', 'Inspired by history · Fictional scenario')
                  : tr('经营情景', 'Business decision')}
              </div>
              <h2>{event.title}</h2>
            </div>
            <IncidentScene id={event.id} />
            <p>{event.body}</p>
          </div>
          {source && (
            <div className="incident-source">
              <Source url={source.url}>
                {source.date} · {alias(source.title)}
              </Source>
              <ReviewMeter value={event.load ?? 0} />
            </div>
          )}
          {source?.topic === 'court' && <Evidence game={s} dispatch={dispatch} />}
          <div className="incident-choices">
            {event.choices.map((c, i) => {
              const ActionIcon =
                c.safeguard || c.audit
                  ? FileCheck2
                  : c.effort
                    ? Zap
                    : c.cost || c.cash
                      ? Wallet
                      : c.points
                        ? BookOpen
                        : UserRound
              const lock =
                (c.cost ?? 0) > s.cash
                  ? tr('现金不足', 'Not enough cash')
                  : (c.effort ?? 0) > s.ap
                    ? tr('行动点不足', 'Not enough AP')
                    : (c.points ?? 0) + s.points < 0
                      ? tr('科研点不足', 'Not enough RP')
                      : ''
              return (
                <button
                  className="decision-option"
                  data-choice={i}
                  key={event.id + i}
                  disabled={!!lock}
                  onClick={() => dispatch({ type: 'choice', option: i })}
                >
                  <ActionIcon size={18} />
                  <span className="choice-copy">
                    <strong>{c.name}</strong>
                    <Consequences choice={c} lock={lock} />
                  </span>
                  {lock ? <LockKeyhole size={16} /> : <ChevronRight size={17} />}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {!event && <MissionLink game={s} open={open} offer={(s.turn - 1) % 3 === 0} />}
      <div className="stack tight">
        <h3>
          {tr('本季行业动态', 'Industry news')}
          <Link onClick={() => open('news')}>{tr(`全部 ${count} 条`, `View all (${count})`)}</Link>
        </h3>
        {!event && <Unlocks game={s} open={open} compact />}
        {news.slice(0, event ? 0 : 2).map(m => (
          <button
            key={m.id}
            className="brief-headline"
            onClick={() => open('news', undefined, `story:${m.id}`)}
          >
            <span>{alias(m.title)}</span>
            <em>{effectText(m, s)}</em>
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button
          className={'btn ' + (ready ? 'secondary' : 'primary')}
          data-testid="dismiss-report"
          onClick={close}
        >
          {event ? tr('稍后处理', 'Decide later') : tr('返回园区', 'Back to campus')}
        </button>
        {ready && (
          <button
            className="btn primary"
            data-testid="launch-product"
            onClick={() => open('product')}
            style={{ maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}
          >
            <span>
              {tr('发布', 'Launch')} {release.name}
            </span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
