import { useEffect, useState, useRef } from 'react'
import { ArrowRight, HardDrive, Swords, Trophy, Globe2, RefreshCw, Upload, WifiOff } from 'lucide-react'
import { tr } from '../../i18n'
import type { Trace } from '../../game/save'
import { archive } from '../../competition/vault'
import { replay, type Run } from '../../competition/replay'
import {
  boardInfo,
  boards,
  boardValue,
  rank,
  standard,
  target,
  type Board,
  type Ranked,
} from '../../competition/ranking'
import { chapters, seasonName, week, type Season } from '../../competition/seasons'
import { FrameTitle, Stars } from './common'
import { Delta } from './Giants'
import { onlineBoard, onlineRun, submit, endpoint } from '../../competition/network'
import './board.css'

export type BoardChoice = {
  board: Board
  season: Season
  online: boolean
  expert: boolean
  historical: boolean
}
type Props = {
  initial: Season
  initialTrace: Trace
  choice?: BoardChoice
  remember: (choice: BoardChoice) => void
  view: (r: Run, other?: Run) => void
  duel: (r: Run) => void
  go: () => void
}
function defaultBoard(id: Season): Board {
  return id.startsWith('week-') ? 'weekly' : id === 'career' ? 'score' : 'chapters'
}
export function BoardRoom({ initial, initialTrace, choice, remember, view, duel, go }: Props) {
  const [board, change] = useState<Board>(choice?.board ?? defaultBoard(initial))
  const [season, select] = useState<Season>(choice?.season ?? initial)
  const [expert, hard] = useState(choice?.expert ?? (initial === 'career' && initialTrace.expert)),
    [historical, hist] = useState(
      choice?.historical ?? (initial !== 'career' || initialTrace.historical !== false),
    )
  const book = archive().items
  const settings = { ...standard, expert, historical, season }
  const [online, switchBoard] = useState(!!endpoint && !!choice?.online)
  const loadId = useRef(0)
  const [remote, receive] = useState<Awaited<ReturnType<typeof onlineBoard>>>()
  const [issue, report] = useState('')
  const [confirm, ask] = useState(false)
  const [loading, wait] = useState(false)
  const [message, tell] = useState('')
  const [request, refresh] = useState(0)
  const local = rank(
    book.map(i => i.card),
    board,
    settings,
  )
  const best = local.find(r => r.player === 'player')
  const rows = online ? (remote?.rows ?? []) : local
  const personal = online ? remote?.personal : best
  function failure(e: unknown) {
    if (e instanceof TypeError || e instanceof DOMException) receive(undefined)
    report(
      e instanceof Error && e.name === 'Error'
        ? e.message
        : tr('无法连接服务，仍可使用本地榜。', 'Service unavailable. Local rankings remain available.'),
    )
  }
  useEffect(() => {
    let stale = false
    remember({ board, season, online, expert, historical })
    ask(false)
    receive(undefined)
    report('')
    wait(false)
    if (online) {
      wait(true)
      onlineBoard(settings, board)
        .then(data => {
          if (!stale) receive(data)
        })
        .catch(e => {
          if (!stale) failure(e)
        })
        .finally(() => {
          if (!stale) wait(false)
        })
    }
    return () => {
      stale = true
      loadId.current++
    }
  }, [online, season, expert, historical, board, request])
  async function publish() {
    if (!best || loading) return
    wait(true)
    ask(false)
    report('')
    try {
      const result = await submit(book.find(i => i.card.id === best.id)!.mine)
      tell(
        result.duplicate
          ? tr('服务端已有相同对局', 'Already verified')
          : tr('已由服务端重放验分', 'Replayed and verified by server'),
      )
      refresh(n => n + 1)
    } catch (e) {
      failure(e)
    } finally {
      wait(false)
    }
  }
  useEffect(() => tell(''), [season, expert, historical, board, online])
  const info = boardInfo(board)
  const ids = [...new Set([week(), ...book.map(i => i.mine.season).filter(k => k.startsWith('week-'))])]
  const options: Season[] =
    board === 'weekly' ? ids : board === 'chapters' ? [...chapters] : ['career', ...chapters, ...ids]
  function choose(id: Season) {
    if (id !== 'career') {
      hard(false)
      hist(true)
    }
    select(id)
  }
  function pick(b: Board) {
    change(b)
    if (b === 'weekly') choose(week())
    if (b === 'chapters' && !chapters.some(c => c === season)) choose('attention')
  }
  async function load(c: Ranked, play = false) {
    const id = ++loadId.current
    try {
      const local = online ? undefined : book.find(i => i.card.id === c.id)
      if (online) wait(true)
      const r = local ? replay(local.mine) : await onlineRun(c, board)
      if (id !== loadId.current) return
      if (play) duel(r)
      else view(r, local?.other ? replay(local.other) : undefined)
    } catch (e) {
      if (id === loadId.current) failure(e)
    } finally {
      if (id === loadId.current) wait(false)
    }
  }
  return (
    <div className="eo-stack">
      <FrameTitle
        code={(online && remote ? tr('联网榜', 'Online') : tr('离线', 'Offline')) + ' / ' + settings.rules}
        tools={
          <div className="eo-toggle">
            <button
              aria-pressed={!online}
              data-testid="eo-local"
              onClick={() => {
                switchBoard(false)
                tell('')
              }}
            >
              <HardDrive size={15} /> {tr('本地榜', 'Local')}
            </button>
            {endpoint && (
              <button
                aria-pressed={online}
                data-testid="eo-online"
                onClick={() => switchBoard(true)}
                title={endpoint}
              >
                <Globe2 size={15} /> {tr('连接联网榜', 'Connect online')}
              </button>
            )}
          </div>
        }
      >
        {info.title}
      </FrameTitle>
      <div className="eo-board-layout">
        <nav className="eo-board-nav">
          {boards.map(b => (
            <button key={b} data-testid={'eo-board-' + b} onClick={() => pick(b)} aria-pressed={board === b}>
              {boardInfo(b).title}
            </button>
          ))}
        </nav>
        <div className="eo-stack">
          <div className="eo-wrap">
            <select
              aria-label={tr('赛区', 'Division')}
              value={season}
              onChange={e => choose(e.target.value as Season)}
            >
              {options.map(id => (
                <option key={id} value={id}>
                  {seasonName(id)}
                </option>
              ))}
            </select>
            <select
              disabled={season !== 'career'}
              aria-label={tr('难度', 'Difficulty')}
              value={+expert}
              onChange={e => hard(!!+e.target.value)}
            >
              <option value="0">{tr('普通', 'Standard')}</option>
              <option value="1">{tr('专家', 'Expert')}</option>
            </select>
            <select
              disabled={season !== 'career'}
              aria-label={tr('研发模式', 'R&D mode')}
              value={+historical}
              onChange={e => hist(!!+e.target.value)}
            >
              <option value="1">{tr('史实', 'Historical')}</option>
              <option value="0">{tr('超前研发', 'Pioneer')}</option>
            </select>
          </div>
          {online && (
            <div className="eo-stack">
              <div className="eo-bar">
                <small className="eo-note">
                  {remote
                    ? tr('上榜人数', 'Ranked players') + ' ' + remote.total
                    : loading
                      ? tr('连接中', 'Connecting')
                      : tr('未连接', 'Disconnected')}{' '}
                  · {endpoint}
                </small>
                <div className="eo-wrap">
                  <button
                    className="eo-icon"
                    aria-label={tr('刷新', 'Refresh')}
                    disabled={loading}
                    onClick={() => refresh(n => n + 1)}
                  >
                    <RefreshCw size={16} />
                  </button>
                  {best && remote && (
                    <button
                      className="eo-btn"
                      disabled={loading}
                      data-testid="eo-submit"
                      onClick={() => ask(true)}
                    >
                      <Upload size={15} />
                      {tr('提交个人最佳', 'Submit personal best')}
                    </button>
                  )}
                </div>
              </div>
              {confirm && best && (
                <div className="eo-alert eo-stack">
                  <b>
                    {best.name} · {boardValue(board, best.points)} · #{best.seed}
                  </b>
                  {tr(
                    '匿名公开本局种子与操作回放，供他人挑战。公司名、模型名和更名记录将移除。',
                    'Publish this seed and action replay anonymously for others to challenge. Company and model names and renames will be removed.',
                  )}
                  <div className="eo-wrap">
                    <button className="eo-btn primary" data-testid="eo-publish" onClick={publish}>
                      {tr('确认提交', 'Publish replay')}
                    </button>
                    <button onClick={() => ask(false)}>{tr('取消', 'Cancel')}</button>
                  </div>
                </div>
              )}
              {message && <small role="status">{message}</small>}
            </div>
          )}
          {issue && (
            <div className="eo-alert" role="alert">
              <WifiOff size={16} /> {issue}
            </div>
          )}
          <p className="eo-note">
            {info.unit}
            {(board === 'cost' || board === 'speed') &&
              ' · ' + tr('能力 ≥ ', 'Capability ≥ ') + target(season)}
          </p>
          {personal && (
            <div className="eo-personal">
              <Trophy size={20} />
              {tr('个人最佳', 'Personal best')} <strong>#{personal.rank}</strong>
              <span>{boardValue(board, personal.points)}</span>
            </div>
          )}
          {online && !remote ? null : rows.length === 0 ? (
            <div className="eo-empty">
              <Trophy size={42} />
              <h3>{tr('等待首个合格成绩', 'No qualifying runs yet')}</h3>
              <p>
                {online
                  ? tr('本赛区还无人提交。', 'No submissions in this division.')
                  : tr(
                      '完成生涯、挑战或导入合格好友对局后上榜。',
                      'Finish a career, clear a challenge or import a qualifying run.',
                    )}
              </p>
              <button className="eo-btn" onClick={go}>
                {tr('前往竞技场', 'Visit arena')}
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div>
              {rows.map(r => (
                <div className="eo-leader" key={r.id} data-personal={r.player === personal?.player}>
                  <b>#{r.rank}</b>
                  <Delta delta={r.delta} />
                  <button onClick={() => load(r)}>
                    {r.name}{' '}
                    <small>
                      {online
                        ? r.player === personal?.player
                          ? tr('我的', 'Me')
                          : ''
                        : r.player === 'friend'
                          ? tr('好友', 'Friend')
                          : tr('我的', 'Me')}
                    </small>
                  </button>
                  {r.stars > 0 && <Stars n={r.stars} />}
                  <strong>{boardValue(board, r.points)}</strong>
                  <button className="eo-btn" onClick={() => load(r)}>
                    {tr('回放', 'Replay')}
                  </button>
                  <button
                    className="eo-icon"
                    onClick={() => load(r, true)}
                    title={tr('挑战', 'Challenge')}
                    aria-label={tr('挑战', 'Challenge')}
                  >
                    <Swords size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
