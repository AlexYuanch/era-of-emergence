import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  Download,
  Flag,
  Undo2,
  Radio,
  LockKeyhole,
  Lightbulb,
  Orbit,
} from 'lucide-react'
import type { PanelName, PanelProps, Section } from '../contracts'
import type { Action, Path, Result } from '../../game/types'
import { act, effort } from '../../game/engine'
import { atLimit } from '../../game/save'
import { outlook } from '../../game/business'
import { when, yuan, short, pct } from '../../game/format'
import { tr } from '../../i18n'
import { entry, restriction, seasonInfo, seasonName } from '../../competition/seasons'
import { duelResult, replay, type Run } from '../../competition/replay'
import {
  saveMatch,
  downloadBackup,
  downloadRecord,
  logRun,
  type Match as MatchData,
} from '../../competition/vault'
import { suggestions } from '../../competition/suggestions'
import { Comparison, Review, type ReviewProps } from './Review'
import { Objectives, Victories } from './common'
import './match.css'

const panels = import.meta.glob<{ default: ComponentType<PanelProps> }>(
  ['../*/index.tsx', '!../competition/index.tsx', '!../settings/index.tsx', '!../ending/index.tsx'],
  { eager: true },
)
function names() {
  return {
    fleet: tr('算力', 'Compute'),
    center: tr('机房', 'Facility'),
    research: tr('科研', 'Research'),
    train: tr('训练', 'Train'),
    product: tr('发布', 'Products'),
    staff: tr('总部', 'HQ'),
    capital: tr('资本', 'Finance'),
    evaluation: tr('评测', 'Evaluation'),
    trials: tr('试点', 'Trials'),
    news: tr('年表', 'News'),
    missions: tr('委托', 'Contracts'),
    race: tr('胜利', 'Victories'),
    report: tr('报表', 'Reports'),
    decision: tr('决策', 'Decisions'),
    launch: tr('首季试发', 'Pilot'),
    next: tr('结算', 'Settle'),
  }
}
type View = keyof ReturnType<typeof names>
type Props = {
  initial: MatchData
  result: (match: MatchData) => void
  review: (r: Run, other?: Run) => Omit<ReviewProps, 'run' | 'other'>
  notify: (message: string) => void
}
export function Match({ initial, result, review, notify }: Props) {
  const [mine, update] = useState(initial.mine)
  const run = useMemo(() => replay(mine), [mine])
  const other = useMemo(() => (initial.other ? replay(initial.other) : undefined), [initial.other])
  const [view, show] = useState<View>()
  const [exporting, toggleExport] = useState(false)
  const [section, jump] = useState<Section>()
  const [path, track] = useState<Path>()
  const { trace, season } = mine
  const info = seasonInfo(season)
  const g = run.session.game
  const last = other ? other.frames.length - 1 : run.end
  const restrictionText =
    season === 'career' && last < run.end
      ? tr('截至对手最后结算季', 'Through the rival’s last settlement')
      : info.restriction
  const finished = other ? duelResult(run, other) !== null : run.complete
  const previous = useRef(trace.actions)
  const pending = !!(g.decision || (g.age.index && !g.age.charter))
  const f = outlook(g)
  const commands = useMemo(() => (finished ? [] : suggestions(season, g)), [season, g, finished])
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const body = root.current?.closest('.modal-body')
    if (body) body.scrollTop = 0
  }, [view, g.turn, finished])
  useEffect(() => {
    if (!finished || previous.current === trace.actions) return
    previous.current = trace.actions
    const badges = logRun(run, 'player', other?.entry)
    saveMatch()
    result({ mine: run.entry, other: other?.entry })
    if (badges.length) notify(tr('成就解锁 · ', 'Unlocked · ') + badges.map(b => b.name).join(' / '))
  }, [run, other, finished, trace, notify, result])
  function open(panel: PanelName, p?: Path, s?: Section) {
    toggleExport(false)
    if (panel in names()) {
      show(panel as View)
      track(p)
      jump(s)
    } else show(undefined)
  }
  function store(actions: Action[]) {
    const next = entry({ ...trace, actions }, season)
    saveMatch({ mine: next, other: initial.other })
    update(next)
  }
  function dispatch(a: Action): Result {
    const lock =
      restriction(season, g, a) ||
      (atLimit(g, trace.actions.length, a) ? tr('已达操作上限', 'Too many actions') : '')
    const r = lock ? { ok: false, game: g, message: lock } : act(g, a)
    if (r.ok) {
      store([...trace.actions, a])
      if (a.type === 'next' || a.type === 'choice' || (a.type === 'charter' && !r.game.decision))
        show(undefined)
      notify(a.type === 'next' ? '' : r.message)
    } else notify(r.message)
    return r
  }
  if (finished)
    return (
      <div ref={root} data-testid="eo-finish">
        <Review run={run} other={other} {...review(run, other)} />
      </div>
    )
  const sub = panels['../' + view + '/index.tsx']?.default
  const Panel = sub
  const final = g.turn === last
  const stop = restriction(season, g, { type: 'next' })
  const quick = commands.map(({ action, label }, i) => (
    <button
      key={i}
      className="eo-btn"
      title={label}
      data-testid={'eo-suggest-' + action.type}
      onClick={() => dispatch(action)}
    >
      {label}
      <small>{effort(action)} AP</small>
    </button>
  ))
  const undo = trace.actions.length > 0 && trace.actions.at(-1)?.type !== 'next'
  const main = () => show(undefined)
  const closePanel = () => {
    main()
    jump(undefined)
  }
  const lastFrame = run.frames.at(-1)
  return (
    <div
      ref={root}
      className="eo-match"
      data-match={season}
      data-turn={g.turn}
      data-panel={view ?? 'overview'}
    >
      <div className="eo-matchline">
        <div className="eo-stack">
          <div className="eo-kicker">
            {other ? 'VS ' + other.entry.trace.company + ' / ' : ''}
            {seasonName(season)}
          </div>
          <h3>
            {when(g.turn)}{' '}
            <small>
              {g.turn - info.start + 1} / {last - info.start + 1}
            </small>
          </h3>
        </div>
        <div className="eo-wallet">
          <b>{yuan(g.cash)}</b>
          <span>{g.points} RP</span>
          <b>{g.ap} AP</b>
        </div>
        <div className="eo-row">
          <button
            className="eo-icon"
            aria-label={tr('导出当前竞技存档', 'Export arena save')}
            title={tr('导出', 'Export')}
            data-testid="eo-match-save"
            aria-expanded={exporting}
            onClick={() => toggleExport(!exporting)}
          >
            <Download size={17} />
          </button>
          <button
            className="eo-icon"
            disabled={!undo}
            aria-label={tr('撤销', 'Undo')}
            data-testid="eo-undo"
            onClick={() => {
              notify('')
              store(trace.actions.slice(0, -1))
            }}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="eo-btn hot"
            data-testid="eo-next"
            onClick={() => open(pending ? 'decision' : 'next')}
          >
            {pending
              ? tr('待决事项', 'Decisions')
              : final
                ? tr('最后结算', 'Final turn')
                : tr('结算', 'End turn')}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
      <div className="eo-laps">
        {Array.from({ length: last - info.start + 1 }, (_, i) => (
          <i key={i} className={i + info.start <= g.turn ? 'on' : ''} />
        ))}
      </div>
      <nav className="eo-tools">
        <button aria-pressed={!view} onClick={closePanel} data-testid="eo-overview">
          <Flag size={15} /> {tr('目标', 'Goals')}
        </button>
        {(Object.keys(names()) as View[])
          .filter(k => k !== 'next' && (k !== 'launch' || !g.turn) && panels['../' + k + '/index.tsx'])
          .map(k => (
            <button key={k} aria-pressed={view === k} data-testid={'eo-tool-' + k} onClick={() => open(k)}>
              {names()[k]}
            </button>
          ))}
      </nav>
      {exporting && (
        <div className="eo-export-choices">
          <div>
            <button
              className="eo-btn primary"
              data-testid="eo-backup"
              onClick={() => {
                downloadBackup({ mine, other: initial.other })
                toggleExport(false)
              }}
            >
              {tr('备份对局', 'Private backup')}
            </button>
            <small>
              {tr(
                '保留未结算行动和对手记录，仅供自己恢复。',
                'Includes pending moves and your opponent’s trace. Keep private.',
              )}
            </small>
          </div>
          <div>
            <button
              className="eo-btn"
              data-testid="eo-share"
              onClick={() => {
                downloadRecord(mine)
                toggleExport(false)
              }}
            >
              {tr('导出本方回放', 'Export my run')}
            </button>
            <small>
              {tr(
                '含本方名称和操作。好友可从竞技场载入挑战。',
                'Includes your names and moves for a friend to challenge.',
              )}
            </small>
          </div>
        </div>
      )}
      {view && Panel ? (
        <div className="eo-panel">
          <div className="eo-bar">
            <button className="eo-row" onClick={closePanel}>
              <ChevronLeft size={16} />
              {tr('返回对局', 'Match overview')}
            </button>
            <small>{restrictionText}</small>
          </div>
          {view === 'next' && stop && <div className="eo-alert">{stop}</div>}
          {view === 'next' && final ? (
            <div className="eo-stack eo-last">
              <h3>
                {tr('最后一季', 'Final quarter')} · {when(last)}
              </h3>
              <div className="eo-duo-stats">
                <div>
                  <small>{tr('季末现金', 'Closing cash')}</small>
                  <b>{yuan(f.cashEnd)}</b>
                </div>
                <div>
                  <small>{tr('用户', 'Users')}</small>
                  <b>{short(f.users)}</b>
                </div>
                <div>
                  <small>{tr('训练进度', 'Training')}</small>
                  <b>{g.job && f.training ? pct(g.job.progress + f.training.delta) : '—'}</b>
                </div>
              </div>
              {f.cashEnd < 0 && (
                <div className="eo-alert">{tr('确认后将破产。', 'This will end in bankruptcy.')}</div>
              )}
              <button
                className="eo-btn primary"
                disabled={!!stop}
                data-testid="confirm-next"
                onClick={() => dispatch({ type: 'next' })}
              >
                {tr('确认结算', 'Confirm settlement')}
                <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <div className={'eo-inner modal-' + view} key={view + String(section)}>
              <Panel
                game={g}
                open={open}
                close={closePanel}
                section={section}
                victoryTrack={path}
                dispatch={dispatch}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="eo-stack">
          <div className="eo-plan">
            <div className="eo-stack">
              <div className="eo-bar">
                <h3>{g.name}</h3>
                <button className="eo-row" data-testid="eo-match-rivals" onClick={review(run, other).giants}>
                  <Orbit size={16} />
                  {tr('巨头对照', 'Rival race')}
                </button>
              </div>
              {season === 'career' ? (
                <Victories game={g} open={path => open('race', path)} />
              ) : (
                <Objectives goals={run.goals} />
              )}
              <small className="eo-muted">
                {restrictionText} · {tr('截止', 'Ends')} {when(last)}
              </small>
            </div>
            <div className="eo-stack">
              <div className="eo-duo-stats">
                <div>
                  <small>{tr('预计现金', 'Cash forecast')}</small>
                  <b className={f.cashEnd < 0 ? 'eo-red' : ''}>{yuan(f.cashEnd)}</b>
                </div>
                <div>
                  <small>{tr('预计用户', 'Users forecast')}</small>
                  <b>{short(f.users)}</b>
                </div>
                <div>
                  <small>{tr('已结训练费', 'Settled training')}</small>
                  <b>{yuan(lastFrame && lastFrame.turn >= run.start ? lastFrame.rd : 0)}</b>
                </div>
              </div>
              {pending && (
                <button className="eo-btn primary" onClick={() => open('decision')}>
                  <Radio size={16} />
                  {g.decision?.title ?? tr('选择时代方针', 'Choose a policy')}
                </button>
              )}
              {g.job && (
                <button className="eo-row" onClick={() => open('train')}>
                  {g.job.model.name} · {pct(g.job.progress)} · {f.training?.left} Q <ArrowRight size={16} />
                </button>
              )}
              {stop && (
                <button className="eo-alert" onClick={() => open('fleet')}>
                  <LockKeyhole size={14} /> {stop}
                </button>
              )}
              {!!quick.length && (
                <div className="eo-wrap eo-quick">
                  <small>
                    <Lightbulb size={16} /> {tr('快捷指令', 'Quick moves')}
                  </small>
                  {quick}
                </div>
              )}
              {!quick.length && !pending && (
                <small className="eo-muted">
                  {g.ap
                    ? tr(
                        '通过上方工具规划本季，随时查看结算预测。',
                        'Use the tools above to plan or preview settlement.',
                      )
                    : tr('行动点已用完，可结算本季。', 'No AP left. Ready to settle.')}
                </small>
              )}
            </div>
          </div>
          {other && <Comparison run={run} other={other} />}
          {!other && lastFrame && lastFrame.turn >= run.start && (
            <div className="eo-note">
              {when(lastFrame.turn)} · {lastFrame.notes.join(' · ') || lastFrame.feedback}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
