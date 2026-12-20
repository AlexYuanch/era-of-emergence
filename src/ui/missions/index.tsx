import { useState } from 'react'
import {
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  CircleDashed,
  Hourglass,
  LockKeyhole,
  Microscope,
  Store,
  X,
} from 'lucide-react'
import { tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { assignments, currentMedal, missionGoals, missionWindow } from '../../game/missions'
import { alias } from '../../game/world'
import { outlook } from '../../game/business'
import { when, yuan } from '../../game/format'
import { Command, Source } from '../Elements'
import type { PanelProps } from '../contracts'
import type { Game } from '../../game/types'

function reward(goal: { points: number; cash: number; trust: number }) {
  return (
    (goal.points ? '+' + goal.points + ' RP' : '+' + yuan(goal.cash)) +
    tr(' · 信任 +', ' · Trust +') +
    goal.trust
  )
}

export function MissionLink({
  game: s,
  open,
  offer = false,
}: {
  game: Game
  open: PanelProps['open']
  offer?: boolean
}) {
  const quarter = missionWindow(s.turn)
  if (!quarter || s.status !== 'playing' || currentMedal(s) || (!s.mission && !offer)) return null
  const goal = s.mission && missionGoals(s, outlook(s), s.mission.route)
  return (
    <button
      className={'mission-link' + (goal?.complete ? ' ready' : '')}
      onClick={() => open('missions')}
      data-testid="go-missions"
    >
      <Award size={17} />
      <strong>{goal?.title ?? tr('新委托 · 二选一', 'New contracts · pick one')}</strong>
      <span>
        {goal
          ? goal.complete
            ? reward(goal)
            : goal.count +
              ' / ' +
              goal.checks.length +
              ' · ' +
              (s.turn === quarter.end ? tr('到期 −3 信任', 'Due · −3 Trust') : when(goal.end))
          : when(quarter.end) + tr(' 截止', ' deadline')}
      </span>
      <ChevronRight size={14} />
    </button>
  )
}

export default function Missions({ game: s, dispatch, open, close }: PanelProps) {
  const f = outlook(s)
  const [selected, setSelected] = useState<number>()
  const active = missionWindow(s.turn)
  const index = selected ?? active?.index ?? -1
  const record = assignments[index]
  const past = !!active && (index < active.index || !!currentMedal(s) || s.status !== 'playing')
  const results = s.ledger.flatMap(l => (l.medal ? [{ ...l.medal, turn: l.turn }] : []))
  const medal = results.find(x => x.source === record?.id)
  const wins = results.filter(x => x.success).length
  const source = record && localizeEvent(record)
  const route = s.mission?.route
  return (
    <div className="workspace pad stack mission-board">
      <div className="bar">
        <h3>
          <span>
            <Award size={20} /> {tr('委托印章', 'Contract stamps')}
          </span>
        </h3>
        <b className="mono">
          {wins} / {assignments.length}
        </b>
      </div>
      <div className="mission-rail">
        {assignments.map((e, i) => {
          const result = results.find(r => r.source === e.id)
          const locked = e.turn > s.turn
          return (
            <button
              key={e.id}
              aria-label={locked ? tr('未开放', 'Locked') : when(e.turn)}
              className={result?.success ? 'won' : result ? 'expired' : ''}
              data-slot={i}
              aria-pressed={index === i}
              title={locked ? tr('未开放', 'Locked') : when(e.turn)}
              disabled={locked}
              onClick={() => setSelected(i)}
            >
              {locked ? (
                <LockKeyhole size={13} />
              ) : result ? (
                result.success ? (
                  <Check size={18} />
                ) : (
                  <X size={14} />
                )
              ) : (
                ('0' + (i + 1)).slice(-2)
              )}
            </button>
          )
        })}
      </div>
      {!source ? (
        <p>{tr('第 2 回合开放。', 'Opens on turn two.')}</p>
      ) : (
        <>
          <div className="mission-source">
            <div>
              <div className="eyebrow">
                {source.date} · {tr('历史原型', 'History')}
              </div>
              <h3>{alias(source.title)}</h3>
            </div>
            <Source url={source.url} />
          </div>
          {past ? (
            <div className="mission-result">
              <Award className={medal?.success ? 'accent' : ''} size={45} />
              <h2>{medal?.title ?? tr('未接单', 'No contract taken')}</h2>
              {medal && (
                <b>
                  {when(medal.turn)} ·{' '}
                  {medal.success ? reward(medal) : tr('逾期 · 信任 −3', 'Expired · Trust −3')}
                </b>
              )}
              <p>{alias(source.body)}</p>
              <button
                className="btn secondary"
                onClick={index === active?.index ? close : () => setSelected(undefined)}
              >
                {index === active?.index
                  ? tr('返回园区', 'Back to campus')
                  : tr('返回本期', 'Current contract')}
              </button>
            </div>
          ) : (
            <>
              <div className="bar mission-time">
                <b>{route ? tr('进行中', 'In progress') : tr('任选一项', 'Pick one')}</b>
                <span>
                  <Hourglass size={14} /> {tr('剩 ', '')}
                  {active!.end - s.turn + 1}
                  {tr(' 季', ' q left')} · {when(active!.end)}
                </span>
              </div>
              <div className={'mission-pair' + (route ? ' signed' : '')}>
                {(['lab', 'market'] as const)
                  .filter(r => !route || route === r)
                  .map(r => {
                    const goal = missionGoals(s, f, r)!
                    return (
                      <section key={r} className="mission-ticket" data-route={r}>
                        <div className="mission-title">
                          <span>{r === 'lab' ? <Microscope /> : <Store />}</span>
                          <div>
                            <small>
                              {r === 'lab' ? tr('研究委托', 'Research') : tr('商业委托', 'Industry')}
                            </small>
                            <h3>{goal.title}</h3>
                          </div>
                          <b>
                            {goal.count}/{goal.checks.length}
                          </b>
                        </div>
                        <div className="mission-checks">
                          {goal.checks.map(c => (
                            <button key={c.title} onClick={() => open(c.target)} data-met={c.met}>
                              {c.met ? <Check size={16} /> : <CircleDashed size={16} />}
                              {c.title}
                              <ChevronRight size={14} />
                            </button>
                          ))}
                        </div>
                        <div className="mission-prize">
                          <Award size={16} />
                          {reward(goal)}
                        </div>
                        {!route ? (
                          <Command
                            game={s}
                            cost={0}
                            testid={'accept-' + r}
                            onClick={() => dispatch({ type: 'mission', route: r })}
                          >
                            {tr('接下委托', 'Accept')} · 0 AP
                          </Command>
                        ) : (
                          <button
                            className={'btn ' + (goal.complete ? 'accent-btn' : 'secondary')}
                            onClick={() =>
                              goal.complete
                                ? open(s.decision || (s.age.index && !s.age.charter) ? 'decision' : 'next')
                                : open(goal.checks.find(c => !c.met)!.target)
                            }
                          >
                            {goal.complete
                              ? tr('预计本季完成', 'Ready at settlement')
                              : tr('前往目标', 'Go to objective')}
                            <ArrowRight size={15} />
                          </button>
                        )}
                      </section>
                    )
                  })}
              </div>
              <p className="mission-rule">
                {tr(
                  '按季末状态验收。逾期信任 −3，可跳过整期。',
                  'Checked at settlement. Missed deadlines cost 3 Trust. Skipping is free.',
                )}
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
