import { tr, isEn, getLocale, setLocale } from '../i18n'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { X, Undo2, Check, AlertCircle } from 'lucide-react'
import { act, defaultCompany } from '../game/engine'
import { atLimit, newSession, persist, recover, runTrace, type Session } from '../game/save'
import { finance, outlook } from '../game/business'
import { ages, goals, maxAP, victories } from '../game/ages'
import { alias, events } from '../game/world'
import { when, yuan } from '../game/format'
import type { Action, Game, Result, Path } from '../game/types'
import type { PanelName, PanelProps } from './contracts'
import { Shell } from './Shell'
import { toggleFullscreen } from './Map'
import './panels.css'

const panels = import.meta.glob<{ default: ComponentType<PanelProps> }>('./*/index.tsx', { eager: true })
const panelTitles = (): Record<PanelName, string> => ({
  staff: tr('公司总部', 'Headquarters'),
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
let context: AudioContext | undefined
function sound(type: 'open' | 'apply' | 'turn' | 'error') {
  try {
    context ??= new AudioContext()
    const ac = context
    if (ac.state === 'suspended') void ac.resume()
    const freqs = { open: [560], apply: [533, 800], turn: [392, 523, 784], error: [220, 180] }[type]
    freqs.forEach((f, i) => {
      const t = ac.currentTime + i * 0.076
      const o = ac.createOscillator(),
        g = ac.createGain()
      o.frequency.value = f
      o.connect(g)
      g.connect(ac.destination)
      g.gain.setValueAtTime(0.00001, t)
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.00001, t + 0.18)
      o.start(t)
      o.stop(t + 0.2)
    })
  } catch {
    /* 在浏览器禁用音频时仍可正常游玩。 */
  }
}
function textState(s: Game, panel: PanelName | null) {
  const f = outlook(s)
  return JSON.stringify({
    mode: s.status,
    language: getLocale(),
    panel: panel || 'campus',
    company: s.name,
    date: when(s.turn),
    turn: s.turn + 1,
    turns: 39,
    age: ages[s.age.index].name,
    cash: s.cash,
    ap: s.ap,
    apMax: maxAP(s),
    points: s.points,
    team: s.team,
    focus: s.focus,
    fleet: s.fleet,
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
    forecast: { income: f.income, expenses: f.expenses, cashEnd: f.cashEnd },
    coordinateSystem: tr(
      '屏幕左上角为原点，x 向右，y 向下，CSS 像素。坐标为入口中心。',
      'CSS pixels from the top left. X increases to the right, Y down. Positions are the centers of the district labels.',
    ),
    districts: Array.from(document.querySelectorAll<HTMLElement>('[data-district]')).map(el => {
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
}
export function App() {
  const [initial] = useState(() => {
    try {
      return { session: recover('auto') || newSession(), error: false }
    } catch {
      return { session: newSession(), error: true }
    }
  })
  const [session, setSession] = useState(initial.session)
  const [saveFailed, setSaveFailed] = useState(false)
  const [panel, setPanel] = useState<PanelName | null>(session.game.status !== 'playing' ? 'ending' : null)
  const [track, setTrack] = useState<Path | undefined>()
  const [audio, setAudio] = useState(() => {
    try {
      return localStorage.getItem(SFX) !== '0'
    } catch {
      return false
    }
  })
  const [toast, setToast] = useState<{ ok: boolean; body: string } | null>(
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
  const open = (name: PanelName, path?: Path) => {
    setTrack(path)
    if (audio) sound('open')
    setPanel(name)
  }
  const close = () => setPanel(null)
  const announce = (body: string, ok = true) => setToast({ ok, body })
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
    if (store(after)) setToast(null)
  }
  const restore = (s: Session) => {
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
    const r = atLimit(now.game, now.trace.actions.length, a)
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
        if (audio) sound('turn')
        setPanel(r.game.status !== 'playing' ? 'ending' : 'decision')
        if (saved) setToast(null)
      } else {
        if (audio) sound('apply')
        if (saved) announce(r.message)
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
          if (store(runTrace({ ...t, actions: t.actions.slice(0, -1) })))
            announce(tr('已撤销上一步', 'Last action undone'))
        }
      : undefined
  const toggleAudio = () => {
    try {
      localStorage.setItem(SFX, audio ? '0' : '1')
    } catch {
      /* 仅当前页 */
    }
    if (!audio) sound('apply')
    setAudio(!audio)
  }
  useEffect(() => {
    window.render_game_to_text = () => textState(game, panel)
    // 回合制时钟只由确认结算推进。时间钩子不改变任何经济变量。
    window.advanceTime = (_ms: number) => {}
  }, [game, panel])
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
      if (panel) return
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        open(game.status !== 'playing' ? 'ending' : pending ? 'decision' : 'next')
        return
      }
      const keys: Record<string, PanelName> = {
        '1': 'fleet',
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
    victoryTrack: track,
  }
  const Component = panel && panels['./' + panel + '/index.tsx']?.default
  const message = toast && (
    <div role="status" className={'notice ' + (toast.ok ? '' : 'failed')}>
      {toast.ok ? <Check size={17} /> : <AlertCircle size={17} />}
      {toast.body}
    </div>
  )
  return (
    <>
      <Shell {...{ game, panel, open, audio, toggleAudio, undo, changeLanguage, saveFailed }} />
      {panel ? (
        <dialog
          className={'modal modal-' + panel}
          ref={dialog}
          aria-labelledby="panel-title"
          onCancel={e => {
            e.preventDefault()
            close()
          }}
          onClick={e => {
            if (e.target === dialog.current) {
              const r = dialog.current.getBoundingClientRect()
              if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
                close()
            }
          }}
        >
          <header className="modal-head">
            <h1 id="panel-title">
              {panel === 'decision' && !pending ? tr('季度简报', 'Quarterly briefing') : panelTitles()[panel]}
            </h1>
            <span className="modal-date">{when(game.turn)}</span>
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
              onClick={close}
            >
              <X size={19} />
            </button>
          </header>
          <div className="modal-body" key={panel + getLocale()}>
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
