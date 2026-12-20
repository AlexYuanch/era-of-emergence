import { actionSound, silence, sound, type SoundCue } from './audio'
import { Prologue } from './onboarding/Prologue'
import { lessonKey, lessonStep, lessonWarning, rememberLesson, type Step } from './onboarding/lesson'
import { Guide, ChapterEnd } from './onboarding/Guide'
import Observer from './competition/Observer'
import { tr, isEn, getLocale, setLocale } from '../i18n'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { X, Undo2 } from 'lucide-react'
import { Feedback, type Notice } from './Feedback'
import { canSprint, pilotLoad } from '../game/opening'
import { missionGoals, missionWindow } from '../game/missions'
import { reviewBacklog } from '../game/responsibility'
import { act, defaultCompany } from '../game/engine'
import { atLimit, newSession, persist, recover, runTrace, type Session } from '../game/save'
import { finance, outlook } from '../game/business'
import { ages, goals, maxAP, victories } from '../game/ages'
import { alias, events } from '../game/world'
import { when, yuan } from '../game/format'
import type { Action, Game, Result, Path } from '../game/types'
import type { PanelName, PanelProps, Section } from './contracts'
import { Shell } from './Shell'
import { toggleFullscreen } from './Map'
import './panels.css'
import './decision/brief.css'
import './provenance.css'
import './missions/missions.css'

const panels = import.meta.glob<{ default: ComponentType<PanelProps> }>('./*/index.tsx', { eager: true })
const hasCompetition = !!panels['./competition/index.tsx']?.default
const modeSeen = 'eoe:mode-seen'
const panelTitles = (): Record<PanelName, string> => ({
  trials: tr('技术试点', 'Technology trials'),
  evaluation: tr('模型评测', 'Evaluation'),
  competition: tr('模式大厅', 'Game modes'),
  missions: tr('限时委托', 'Contracts'),
  launch: tr('首季试发', 'First release'),
  staff: tr('公司总部', 'Headquarters'),
  center: tr('数据中心', 'Data center'),
  fleet: tr('算力中心', 'Compute'),
  train: tr('模型训练', 'Training'),
  research: tr('科技树', 'Tech tree'),
  product: tr('产品中心', 'Products'),
  capital: tr('资本市场', 'Capital markets'),
  race: tr('胜利路线', 'Victories'),
  news: tr('行业年表', 'Timeline'),
  decision: tr('季度决策', 'Decisions'),
  report: tr('经营报表', 'Reports'),
  settings: tr('设置与存档', 'Settings & saves'),
  help: tr('游戏指南', 'Field guide'),
  next: tr('季度结算', 'End of quarter'),
  ending: tr('终局回顾', 'Game recap'),
})
const SFX = 'eoe:sfx'
function textState(
  s: Game,
  panel: PanelName | null,
  flow: boolean,
  step: Step | 'complete' | null,
  audio: boolean,
) {
  const scene = document.querySelector<HTMLElement>('.prologue')?.dataset.scene
  const view = scene ? 'prologue' : step === 'complete' ? 'chapter-end' : flow ? 'operations' : 'campus'
  const f = outlook(s)
  return JSON.stringify({
    mode: s.status,
    language: getLocale(),
    historical: s.historical,
    panel: panel || view,
    view,
    audio,
    onboarding: scene
      ? { scene: Number(scene), title: document.querySelector<HTMLElement>('.prologue h1')?.innerText }
      : step
        ? { step, instruction: document.querySelector('.lesson-copy')?.textContent }
        : null,
    company: s.name,
    date: when(s.turn),
    turn: s.turn + 1,
    turns: 39,
    age: ages[s.age.index].name,
    cash: s.cash,
    ap: s.ap,
    apMax: maxAP(s),
    points: s.points,
    trial: s.trial ?? null,
    trialActive: f.trial.active,
    team: s.team,
    focus: s.focus,
    fleet: s.fleet,
    facility: {
      ...s.facility,
      powerKW: f.facility.kw,
      storageGB: f.facility.gb,
      spillKW: f.facility.spill,
      offsiteGB: f.facility.remote,
      routing: !!s.routing,
    },
    network:
      panel === 'center'
        ? Array.from(document.querySelectorAll<HTMLElement>('[data-ports]')).map(el =>
            Number(el.dataset.ports),
          )
        : undefined,
    launch: canSprint(s) ? 'sprint' : pilotLoad(s) ? 'pilot' : null,
    pilotLoad: s.pilotLoad,
    tech: s.tech,
    users: s.users,
    trust: s.trust,
    income: s.income,
    value: finance(s).value,
    founder: s.capital.founder,
    training: s.job
      ? { name: s.job.model.name, progress: s.job.progress, load: s.allocation, quarters: f.training?.left }
      : null,
    live: f.m?.name ?? null,
    models: s.models.slice(-4).map(m => [m.id, m.name, m.quality]),
    decision: s.decision?.title ?? null,
    source: s.decision?.source,
    experiments: s.experiments.map(e => e.id),
    assessments: s.assessments.map(a => ({ model: a.model, score: a.score })),
    contract: s.mission ? missionGoals(s, f, s.mission.route) : null,
    contractDeadline: missionWindow(s.turn)?.end,
    stamps: s.ledger.filter(l => l.medal?.success).length,
    governance: {
      review: reviewBacklog(s),
      safeguards: s.governance.safeguards,
      dispute: s.governance.dispute,
      audited: s.governance.audited,
    },
    corpus: (s.job?.model ?? f.m)?.source ?? (s.job?.model ?? f.m)?.data,
    news: events(s.turn).map(m => alias(m.title)),
    goals: goals(s),
    stages: s.stages,
    sites: s.sites,
    charter: s.age.charter || null,
    project: s.project || null,
    channel: s.channel,
    pricing: s.pricing,
    trustDelta: f.trustChange,
    debt: s.capital.debt,
    listed: s.capital.listed,
    stocks: s.capital.holdings,
    profit: s.ledger.at(-1)?.profit ?? null,
    victories: s.status === 'won' ? victories(s, finance(s).value) : [],
    forecast: { users: f.users, income: f.income, expenses: f.expenses, cashEnd: f.cashEnd },
    coordinateSystem: tr(
      '屏幕左上角为原点，x 向右，y 向下，CSS 像素。坐标为入口中心。',
      'CSS pixels from the top left. X increases to the right, Y down. Positions are the centers of the district labels.',
    ),
    layer: document.querySelector('.campus')?.getAttribute('data-map-layer'),
    headline: document.querySelector('.wire-story')?.getAttribute('aria-label'),
    signals: Array.from(document.querySelectorAll<HTMLElement>('[data-signal]'), el => {
      const r = el.getBoundingClientRect()
      return {
        site: el.dataset.signal,
        label: el.getAttribute('aria-label'),
        x: Math.round(r.x + r.width / 2),
        y: Math.round(r.y + r.height / 2),
      }
    }),
    signalDetail: document.querySelector<HTMLElement>('.signal-detail')?.innerText,
    districts: flow
      ? []
      : Array.from(document.querySelectorAll<HTMLElement>('[data-district]')).map(el => {
          const r = el.getBoundingClientRect()
          return {
            id: el.dataset.district,
            title: el.getAttribute('aria-label'),
            x: Math.round(r.x + r.width / 2),
            y: Math.round(r.y + r.height / 2),
          }
        }),
  })
}
declare global {
  interface Window {
    render_game_to_text: () => string
    advanceTime: (ms: number) => void
  }
}
export interface MetaProps extends PanelProps {
  session: Session
  restore: (s: Session) => void
  changeLanguage: () => void
  saveFailed: boolean
  replayIntro?: () => void
  startLesson?: () => void
}
export function App() {
  const [initial] = useState(() => {
    try {
      const stored = recover('auto')
      const lesson = localStorage.getItem(lessonKey)
      const first = !stored && !localStorage.getItem(modeSeen)
      return {
        session: stored || newSession(),
        error: false,
        guided: lesson === 'guided',
        welcome: first && !lesson,
        lobby: first && hasCompetition && lesson === 'off',
      }
    } catch {
      return { session: newSession(), error: true }
    }
  })
  const [session, setSession] = useState(initial.session)
  const [intro, setIntro] = useState<'first' | 'replay' | null>(initial.welcome ? 'first' : null)
  const [guided, setGuided] = useState(!!initial.guided && !!lessonStep(initial.session))
  const [complete, setComplete] = useState(false)
  const step = guided ? lessonStep(session) : null
  const [preset, setPreset] = useState(0)
  const [saveFailed, setSaveFailed] = useState(false)
  const [panel, setPanel] = useState<PanelName | null>(
    session.game.status !== 'playing' ? 'ending' : initial.lobby ? 'competition' : null,
  )
  const [section, setSection] = useState<Section>()
  const [flow, setFlow] = useState(false)
  const [track, setTrack] = useState<Path | undefined>()
  const [audio, setAudio] = useState(() => {
    try {
      return localStorage.getItem(SFX) !== '0'
    } catch {
      return false
    }
  })
  const [toast, setToast] = useState<Notice | null>(
    initial.error
      ? {
          ok: false,
          body: tr('无法读取上次进度，当前为新局。', 'Could not open the last save. Starting a new game.'),
        }
      : null,
  )
  const dialog = useRef<HTMLDialogElement>(null)
  const current = useRef(session)
  const game = session.game
  const pending = game.decision || (game.age.index > 0 && !game.age.charter)
  const open = (name: PanelName, path?: Path, start?: Section) => {
    if (name === 'competition' && !hasCompetition) return
    setSection(start)
    setTrack(path)
    if (step && toast?.ok) setToast(null)
    if (audio) sound('open')
    setPanel(name)
  }
  const close = () => setPanel(null)
  const dismiss = () => {
    if (audio) sound('close')
    close()
  }
  const setLesson = (active: boolean) => {
    rememberLesson(active)
    setGuided(active)
  }
  const leaveIntro = (teach: boolean) => {
    silence()
    setIntro(null)
    if (intro === 'replay') {
      setPanel('help')
      return
    }
    setLesson(teach)
    setFlow(false)
    setPanel(!teach && hasCompetition ? 'competition' : null)
    if (audio) sound(teach ? 'step' : 'open')
  }
  useEffect(() => {
    if (panel === 'competition') {
      try {
        localStorage.setItem(modeSeen, '1')
      } catch {
        /* Storage may be disabled. */
      }
    }
  }, [panel])
  const announce = (body: string, ok = true, cue?: SoundCue) => setToast({ ok, body, cue })
  const store = (s: Session) => {
    setSession(s)
    current.current = s
    try {
      persist(s.trace)
      setSaveFailed(false)
      return true
    } catch {
      setSaveFailed(true)
      announce(
        tr('自动存档不可用，请从设置导出本局。', 'Autosave failed. Export your game in Settings.'),
        false,
      )
      return false
    }
  }
  const changeLanguage = () => {
    const before = current.current.trace
    const pristine = !before.actions.length && before.company === defaultCompany()
    setLocale(isEn() ? 'zh' : 'en')
    const after = runTrace(pristine ? { ...before, company: defaultCompany() } : before)
    if (intro) {
      // Reading or replaying the prologue must never write a career.
      current.current = after
      setSession(after)
    } else if (store(after)) setToast(null)
  }
  const restore = (s: Session) => {
    if (guided) setLesson(false)
    setFlow(false)
    let backedUp = true
    try {
      persist(current.current.trace, 'previous')
    } catch {
      backedUp = false
    }
    const saved = store(s)
    setPanel(s.game.status === 'playing' ? null : 'ending')
    if (saved && !backedUp)
      announce(
        tr('已切换，但无法备份上局。', 'Game loaded. The previous game could not be backed up.'),
        false,
      )
    else if (saved) announce(tr('已载入 ', 'Loaded ') + s.game.name + ' · ' + when(s.game.turn))
  }
  const dispatch = (a: Action): Result => {
    const now = current.current
    const warning = step && lessonWarning(step, a, now.game)
    const r = warning
      ? { ok: false, game: now.game, message: warning }
      : atLimit(now.game, now.trace.actions.length, a)
        ? {
            ok: false,
            game: now.game,
            message: tr(
              '此局免费指令已达上限。仍可正常行动与结算。',
              'Free command limit reached. You can still spend AP and end turns.',
            ),
          }
        : act(now.game, a)
    if (r.ok) {
      const trace = { ...now.trace, actions: [...now.trace.actions, a] }
      const saved = store({ game: r.game, trace })
      if (a.type === 'next') {
        if (r.game.status !== 'playing') setFlow(false)
        const cue: SoundCue = step
          ? 'complete'
          : r.game.status === 'won'
            ? 'win'
            : r.game.status === 'bankrupt'
              ? 'loss'
              : 'turn'
        if (audio) sound(cue)
        if (step) {
          setLesson(false)
          setComplete(true)
          close()
        } else setPanel(r.game.status !== 'playing' ? 'ending' : 'decision')
        if (saved) setToast(null)
      } else {
        const cue = actionSound(a)
        if (audio) sound(cue)
        if (step && (a.type === 'fleet' || a.type === 'research')) close()
        if (saved) announce(r.message, true, cue)
      }
    } else {
      if (audio) sound('error')
      announce(r.message, false)
    }
    return r
  }
  const last = session.trace.actions.at(-1)
  const undo =
    last && last.type !== 'next'
      ? () => {
          const t = current.current.trace
          if (!t.actions.length || t.actions.at(-1)?.type === 'next') return
          if (audio) sound('undo')
          if (store(runTrace({ ...t, actions: t.actions.slice(0, -1) })))
            announce(tr('已撤销上一步', 'Last action undone'), true, 'undo')
        }
      : undefined
  const toggleAudio = () => {
    try {
      localStorage.setItem(SFX, audio ? '0' : '1')
    } catch {
      /* 仅当前页 */
    }
    if (audio) silence()
    else if (!intro) sound('apply')
    setAudio(!audio)
  }
  useEffect(() => {
    window.render_game_to_text = () => textState(game, panel, flow, complete ? 'complete' : step, audio)
    // 回合制时钟只由确认结算推进。时间钩子不改变任何经济变量。
    window.advanceTime = (ms: number) => {
      if (!Number.isFinite(ms) || ms < 0 || !document.getAnimations) return
      for (const anim of document.getAnimations()) {
        if (anim.playState === 'running' && typeof anim.currentTime === 'number') anim.currentTime += ms
      }
    }
  }, [game, panel, flow, step, complete, audio, intro])
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(t)
  }, [toast])
  useEffect(() => {
    if (!panel) return
    const el = dialog.current!
    if (!el.open) el.showModal()
    const body = el.querySelector<HTMLElement>('.modal-body')
    if (body) body.scrollTop = 0
  }, [panel])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
        return
      }
      if (intro || complete || panel) return
      if (e.key.toLowerCase() === 'v' || (e.key === 'Escape' && flow)) {
        if (game.status === 'playing') setFlow(previous => !previous)
        else open('ending')
        return
      }
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        open(game.status !== 'playing' ? 'ending' : pending ? 'decision' : 'next')
        return
      }
      const keys: Record<string, PanelName> = {
        e: 'evaluation',
        E: 'evaluation',
        b: 'trials',
        B: 'trials',
        '1': 'fleet',
        '0': 'center',
        m: 'missions',
        M: 'missions',
        '2': 'research',
        '3': 'train',
        '4': 'product',
        '5': 'staff',
        '6': 'capital',
        '7': 'news',
        '8': 'race',
        '9': 'report',
        '?': 'help',
      }
      if (keys[e.key]) open(keys[e.key])
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })
  const p: MetaProps = {
    game,
    dispatch,
    open,
    close,
    session,
    restore,
    changeLanguage,
    saveFailed,
    replayIntro: () => {
      silence()
      setToast(null)
      close()
      setIntro('replay')
    },
    startLesson: !guided && lessonStep(session) ? () => leaveIntro(true) : undefined,
    victoryTrack: track,
    hasCompetition,
    section,
  }
  if (intro)
    return (
      <Prologue
        replay={intro === 'replay'}
        {...{ audio, toggleAudio, changeLanguage }}
        skip={() => leaveIntro(false)}
        start={() => leaveIntro(true)}
      />
    )
  if (complete)
    return (
      <ChapterEnd
        game={game}
        saveFailed={saveFailed}
        finish={() => {
          setComplete(false)
          open('decision')
        }}
      />
    )
  const guide =
    step && panel !== 'competition' ? (
      <Guide
        {...{ game, step, panel, open }}
        exit={() => setLesson(false)}
        reset={() => {
          setToast(null)
          setSection(undefined)
          setPreset(v => v + 1)
        }}
      />
    ) : null
  const Component = panel && panels['./' + panel + '/index.tsx']?.default
  const message = toast && <Feedback notice={toast} />
  return (
    <>
      {hasCompetition && <Observer session={session} panel={panel} />}
      <Shell
        guide={panel ? null : guide}
        lesson={step}
        {...{
          game,
          panel,
          open,
          audio,
          toggleAudio,
          undo,
          changeLanguage,
          saveFailed,
          flow,
          setFlow,
          dispatch,
          hasCompetition,
        }}
      />
      {panel ? (
        <dialog
          className={'modal modal-' + panel}
          ref={dialog}
          aria-labelledby="panel-title"
          onCancel={e => {
            e.preventDefault()
            dismiss()
          }}
          onClick={e => {
            if (e.target === dialog.current) {
              const r = dialog.current.getBoundingClientRect()
              if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
                dismiss()
            }
          }}
        >
          <header className="modal-head">
            <h1 id="panel-title">
              {panel === 'decision' && !pending ? tr('季度简报', 'Quarterly briefing') : panelTitles()[panel]}
            </h1>
            <span className="modal-date" key={game.turn}>
              {when(game.turn)}
            </span>
            <span className="modal-funds">{yuan(game.cash)}</span>
            <span className="modal-ap">
              {tr('行动', 'AP ')}
              <b>
                {game.ap}/{maxAP(game)}
              </b>
            </span>
            <button
              className="icon-btn"
              aria-label={tr('撤销本季上一步', 'Undo last action this quarter')}
              title={tr('撤销本季上一步', 'Undo last action this quarter')}
              onClick={undo}
              disabled={!undo}
            >
              <Undo2 size={17} />
            </button>
            <button
              className="icon-btn"
              aria-label={tr('关闭', 'Close')}
              title={tr('关闭 · Esc', 'Close · Esc')}
              onClick={dismiss}
            >
              <X size={19} />
            </button>
          </header>
          {guide}
          <div className="modal-body" key={panel + getLocale() + preset}>
            {Component && <Component {...p} />}
          </div>
          {message}
        </dialog>
      ) : (
        message
      )}
    </>
  )
}
