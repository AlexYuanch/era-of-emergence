import { useEffect, useMemo, useRef, useState } from 'react'
import type { MetaProps } from '../App'
import { tr } from '../../i18n'
import { branchAt } from '../../game/save'
import { newDuel, replay, type Run } from '../../competition/replay'
import { entry, startSeason, type Season } from '../../competition/seasons'
import { archive, recordCareer, saveMatch, type Match as MatchData } from '../../competition/vault'
import { Home, NewCareer } from './Home'
import { Giants } from './Giants'
import { Match } from './Match'
import { Review } from './Review'
import { BoardRoom, type BoardChoice } from './Board'
import { Arena, Chapters } from './Scenarios'
import { Hall, Records } from './Collection'
import { Top, type Page } from './common'
import './arena.css'

type Screen = { page: Page; season?: Season; record?: MatchData; choice?: BoardChoice; weekly?: boolean }
let switching: { screen: Screen; history: Screen[] } | undefined
export default function Lobby(props: MetaProps) {
  const career = useMemo(() => replay(entry(props.session.trace)), [props.session])
  const [screen, set] = useState<Screen>(() => switching?.screen ?? { page: 'home' })
  const [pending, confirm] = useState<MatchData>()
  const [notice, notify] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const history = useRef<Screen[]>(switching?.history ?? [])
  const serial = useRef(0)
  const prefs = useRef<Partial<Screen>>({})
  const finished = useRef<MatchData | undefined>(undefined)
  const { page, record } = screen
  const playback = useMemo(
    () => (record && (page === 'replay' || page === 'giants') ? replay(record.mine) : career),
    [record, page, career],
  )
  const ghost = useMemo(
    () => (record?.other && page === 'replay' ? replay(record.other) : undefined),
    [record, page],
  )
  // The shared modal is keyed by language. Preserve arena navigation across remounts.
  function current(): Screen {
    if (page !== 'play') return { ...screen, ...prefs.current }
    const active = archive().active
    return active
      ? { page, record: active }
      : finished.current
        ? { page: 'replay', record: finished.current }
        : screen
  }
  const p = {
    ...props,
    changeLanguage: () => {
      switching = { screen: current(), history: history.current }
      props.changeLanguage()
    },
  }
  useEffect(() => {
    switching = undefined
    const earned = recordCareer(props.session)
    if (earned.length) notify(tr('成就解锁 · ', 'Unlocked · ') + earned[0].name)
  }, [props.session])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 3200)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const body = root.current?.closest('.modal-body')
    if (body) body.scrollTop = 0
  }, [screen])
  function go(page: Page, record?: MatchData, season?: Season) {
    notify('')
    serial.current++
    if (screen.page === 'play' && !archive().active && record && page !== 'play') {
      history.current.push({ page: 'replay', record })
    } else if (screen.page !== 'play' || page !== 'play') history.current.push(current())
    prefs.current = {}
    set({ page, record, season })
    confirm(undefined)
  }
  function back() {
    notify('')
    if (pending) {
      confirm(undefined)
      return
    }
    prefs.current = {}
    const prev = history.current.pop()
    set(
      prev?.page === 'play'
        ? archive().active
          ? { page: 'play', record: archive().active }
          : { page: 'home' }
        : (prev ?? { page: 'home' }),
    )
  }
  function start(data: MatchData, replace = false) {
    if (!replace && archive().active) {
      set(current())
      confirm(data)
      return
    }
    finished.current = undefined
    saveMatch(data)
    go('play', data)
  }
  function launch(id: Season, other?: Run, opening = other) {
    const session = opening ? newDuel(opening, props.game.name) : startSeason(id, props.game.name)
    start({ mine: entry(session.trace, id), other: other?.entry })
  }
  const board = (s: Season, data?: MatchData) => go('board', data, s)
  const duel = (r: Run) => launch(r.entry.season, r)
  function review(run: Run, other?: Run) {
    const data = { mine: run.entry, other: other?.entry }
    return {
      duel,
      giants: () => go('giants', data),
      // Solo replays also have their own seed, economic difficulty and research rules.
      again: () => launch(run.entry.season, other, run),
      board: () => board(run.entry.season, data),
      branch: (turn: number) => {
        const fork = branchAt(run.session, turn)
        start({ mine: entry(fork.trace, run.entry.season), other: other?.entry ?? run.entry })
      },
    }
  }
  const result = (data: MatchData) => {
    finished.current = data
  }
  const view = (r: Run, other?: Run) => go('replay', { mine: r.entry, other: other?.entry })
  const resume = () => {
    const active = archive().active
    if (active) go('play', active)
  }
  const content = () => {
    switch (page) {
      case 'home':
        return <Home p={p} go={go} resume={resume} />
      case 'new':
        return <NewCareer p={p} />
      case 'chapters':
        return (
          <Chapters
            initial={screen.season}
            remember={season => {
              prefs.current.season = season
            }}
            launch={launch}
            board={board}
          />
        )
      case 'arena':
        return (
          <Arena
            initialWeekly={screen.weekly}
            remember={weekly => {
              prefs.current.weekly = weekly
            }}
            restore={start}
            launch={launch}
            go={go}
            board={board}
          />
        )
      case 'giants':
        return <Giants run={playback} />
      case 'board':
        return (
          <BoardRoom
            choice={screen.choice}
            remember={choice => {
              prefs.current.choice = choice
            }}
            initial={screen.season ?? 'career'}
            initialTrace={record?.mine.trace ?? props.session.trace}
            view={view}
            duel={duel}
            go={() => go('arena')}
          />
        )
      case 'hall':
        return <Hall run={career} />
      case 'records':
        return <Records run={career} view={view} duel={duel} />
      case 'play':
        return record && <Match initial={record} result={result} review={review} notify={notify} />
      case 'replay':
        return <Review run={playback} other={ghost} {...review(playback, ghost)} />
    }
  }
  return (
    <div className="eo-root" ref={root} data-mode={page}>
      <Top p={p} page={page} back={back} />
      {archive().error && <div className="eo-alert">{archive().error}</div>}
      {pending ? (
        <div className="eo-page">
          <div className="eo-stack">
            <h2>{tr('已有未完成的竞技对局', 'A match is in progress')}</h2>
            <p>
              {tr(
                '开始新对局会替换竞技进度，生涯和已完成的战绩不受影响。',
                'Starting over replaces the active match. Career and completed runs are safe.',
              )}
            </p>
            <div className="eo-wrap">
              <button className="eo-btn primary" onClick={resume}>
                {tr('继续原对局', 'Resume match')}
              </button>
              <button className="eo-btn" data-testid="eo-replace" onClick={() => start(pending, true)}>
                {tr('替换竞技进度', 'Replace match')}
              </button>
              <button className="eo-btn" onClick={back}>
                {tr('取消', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      ) : page === 'home' ? (
        content()
      ) : (
        <div className="eo-page" key={page + serial.current}>
          {content()}
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
    </div>
  )
}
