import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack } from 'lucide-react'
import { tr } from '../../i18n'
import { channels, comma, deltaMoney, exactYuan, mixes, modes, routes, when } from '../../game/format'
import type { Action } from '../../game/types'
import type { Frame } from '../../competition/replay'
import { ACCELERATORS } from '../../lab'
import { experimentSource } from '../../game/experiments'
import { localizeEvent } from '../../i18n/history'
import { alias } from '../../game/world'

function detail(a: Action) {
  switch (a.type) {
    case 'train': {
      const p = a.plan
      return [
        routes[p.route],
        p.params + 'B',
        p.tokens + 'B tokens',
        comma(p.context) + ' ctx',
        modes[p.parallel],
        mixes[p.data],
        p.source,
      ]
        .filter(Boolean)
        .join(' · ')
    }
    case 'fleet':
      return [
        a.fleet.count + ' × ' + (ACCELERATORS.find(c => c.id === a.fleet.gpu)?.name ?? a.fleet.gpu),
        a.fleet.ram + ' GB',
        a.fleet.cloud ? tr('云租', 'Rental') : tr('自有', 'Owned'),
      ].join(' · ')
    case 'tune':
      return '#' + a.parent + ' · ' + a.recipe + ' · ' + modes[a.parallel]
    case 'distill':
      return '#' + a.parent + ' × ' + a.ratio + ' · ' + modes[a.parallel]
    case 'deploy':
      return '#' + a.id + ' · ' + channels[a.channel] + ' · ' + Math.round(a.pricing * 100) + '%'
    case 'sprint':
    case 'pilot':
      return channels[a.channel]
    case 'research':
    case 'trial':
      return a.id
    case 'assess':
      return '#' + a.model
    case 'experiment':
      return alias(localizeEvent(experimentSource(a.id)).title)
    default:
      return ''
  }
}
const signed = (n: number) => (n > 0 ? '+' : '') + comma(n)
function Column({ frame, index, shadow = false }: { frame: Frame; index: number; shadow?: boolean }) {
  const step = frame.steps[index]
  return (
    <div className="eo-log">
      <h3>{shadow ? tr('历史记录', 'Ghost') : frame.name}</h3>
      {step ? (
        <div className="eo-step-card" key={index} data-testid="eo-step-card">
          <div className="eo-kicker">
            {step.action.type === 'next'
              ? tr('季度结算', 'Settlement')
              : String(index + 1).padStart(2, '0') + ' / ' + step.action.type}
          </div>
          <strong>{step.message || frame.feedback}</strong>
          {detail(step.action) && <small>{detail(step.action)}</small>}
          <div className="eo-wrap eo-step-delta">
            <span>{deltaMoney(step.cashChange)}</span>
            {!!step.apChange && <span>{signed(step.apChange)} AP</span>}
            {!!step.pointsChange && <span>{signed(step.pointsChange)} RP</span>}
            {!!step.trustChange && (
              <span>
                {signed(step.trustChange)} {tr('信任', 'Trust')}
              </span>
            )}
          </div>
          <small>
            {tr('结余', 'Balance')} {exactYuan(step.cash)} · {step.ap} AP · {comma(step.points)} RP
          </small>
        </div>
      ) : (
        <small className="eo-step-done">{tr('本季操作已结束', 'Quarter complete')}</small>
      )}
      {frame.notes.map((n, i) => (
        <div key={i} className="eo-red">
          <ChevronRight size={14} />
          {n}
        </div>
      ))}
    </div>
  )
}
export function Steps({ f, r }: { f: Frame; r?: Frame }) {
  const count = Math.max(f.steps.length, r?.steps.length ?? 0)
  const [index, set] = useState(0)
  const [auto, play] = useState(false)
  useEffect(() => {
    if (!auto) return
    if (index >= count - 1) {
      play(false)
      return
    }
    const id = setTimeout(() => set(i => i + 1), 1600)
    return () => clearTimeout(id)
  }, [index, auto, count])
  const seek = (n: number) => {
    play(false)
    set(n)
  }
  return (
    <section className="eo-playback eo-stack" data-step={index}>
      <div className="eo-bar">
        <small>
          {when(f.turn)} · {tr('操作顺序', 'Action order')} {index + 1} / {count}
        </small>
        <div className="eo-row">
          <button
            className="eo-icon"
            disabled={index === 0}
            onClick={() => seek(0)}
            aria-label={tr('首步', 'First action')}
          >
            <SkipBack size={16} />
          </button>
          <button
            className="eo-icon"
            disabled={index === 0}
            onClick={() => seek(index - 1)}
            aria-label={tr('上一步', 'Previous action')}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="eo-play"
            data-testid="eo-steps-play"
            disabled={count < 2}
            aria-label={auto ? tr('暂停', 'Pause') : tr('逐步回放', 'Play actions')}
            onClick={() => {
              if (index === count - 1) set(0)
              play(!auto)
            }}
          >
            {auto ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
          </button>
          <button
            className="eo-icon"
            data-testid="eo-steps-next"
            disabled={index === count - 1}
            onClick={() => seek(index + 1)}
            aria-label={tr('下一步', 'Next action')}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <input
        type="range"
        aria-label={tr('操作序号', 'Action number')}
        min={0}
        max={count - 1}
        step={1}
        value={index}
        disabled={count === 1}
        onChange={e => seek(+e.target.value)}
      />
      <div className="eo-events">
        <Column frame={f} index={index} />
        {r && <Column frame={r} shadow={r.name === f.name} index={index} />}
      </div>
      <div className="eo-step-table">
        {Array.from({ length: count }, (_, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => seek(i)}>
            <b>{String(i + 1).padStart(2, '0')}</b>
            {[f, ...(r ? [r] : [])].map((frame, j) => {
              const s = frame.steps[i]
              return (
                <span key={j}>
                  {s ? (s.action.type === 'next' ? tr('季度结算', 'Settlement') : s.message) : '—'}
                </span>
              )
            })}
          </button>
        ))}
      </div>
      {!!f.news.length && <small className="eo-muted">{f.news.join(' · ')}</small>}
    </section>
  )
}
