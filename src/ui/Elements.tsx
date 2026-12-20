import { tr } from '../i18n'
import { useId, type ReactNode } from 'react'
import { AlertTriangle, ArrowRight, ChevronRight, ExternalLink, Info, Zap } from 'lucide-react'
import { cap, pct } from '../game/format'
import type { Game } from '../game/types'

export function Tabs<K extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: K
  options: readonly (readonly [K, ReactNode])[]
  onChange: (v: K) => void
  label: string
}) {
  return (
    <div className="subnav" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function Segmented<K extends string | number>({
  value,
  options,
  onChange,
  label,
  disabled,
}: {
  value: K
  options: readonly (readonly [K, ReactNode])[]
  onChange: (v: K) => void
  label: string
  disabled?: boolean
}) {
  return (
    <div className="option-strip" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}
export function Pick<K extends string | number>({
  value,
  options,
  onChange,
  label,
  disabled,
}: {
  value: K
  options: readonly (readonly [K, ReactNode])[]
  onChange: (v: K) => void
  label: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <label htmlFor={id} className="field">
      <span>{label}</span>
      <select
        value={value}
        id={id}
        onChange={e => {
          const o = options.find(([k]) => String(k) === e.target.value)
          if (o) onChange(o[0])
        }}
        disabled={disabled}
      >
        {options.map(([k, t]) => (
          <option key={k} value={k}>
            {t}
          </option>
        ))}
      </select>
    </label>
  )
}

export function NumberBox({
  label,
  value,
  onChange,
  min = 0,
  max = 1e9,
  step = 1,
  unit,
  testid,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number | 'any'
  unit?: string
  testid?: string
}) {
  const id = useId()
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <div className="number-box">
        <input
          id={id}
          type="number"
          inputMode={step === 1 ? 'numeric' : 'decimal'}
          min={min}
          max={max}
          step={step}
          data-testid={testid}
          value={Number.isFinite(value) ? value : ''}
          onChange={e => onChange(e.target.valueAsNumber)}
        />
        {unit && <em>{unit}</em>}
      </div>
    </label>
  )
}
export function Line({
  label,
  children,
  tone = '',
}: {
  label: ReactNode
  children: ReactNode
  tone?: string
}) {
  return (
    <div className={'info-line ' + tone}>
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}
export function KeyStat({
  label,
  children,
  sub,
}: {
  label: ReactNode
  children: ReactNode
  sub?: ReactNode
}) {
  return (
    <div className="key-stat">
      <span>{label}</span>
      <strong>{children}</strong>
      {sub && <small>{sub}</small>}
    </div>
  )
}
export function Gauge({ value, total = 1, warn = false }: { value: number; total?: number; warn?: boolean }) {
  return (
    <div className={'gauge ' + (warn ? 'warn' : '')}>
      <i style={{ width: pct(cap(value / Math.max(1e-9, total), 0, 1), 1) }} />
    </div>
  )
}
export function Hint({ children, warn = false }: { children: ReactNode; warn?: boolean }) {
  return (
    <div className={'hint ' + (warn ? 'warn' : '')}>
      {warn ? <AlertTriangle size={16} /> : <Info size={16} />}
      <div>{children}</div>
    </div>
  )
}
export function Link({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button className="inline-link" onClick={onClick}>
      {children}
      <ChevronRight size={14} />
    </button>
  )
}
export function Source({
  url,
  children = tr('查阅原文', 'View source'),
}: {
  url: string
  children?: ReactNode
}) {
  return (
    <a
      className="inline-link"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
    >
      {children}
      <ExternalLink size={12} />
    </a>
  )
}
export function Command({
  game,
  children,
  reason,
  onClick,
  cost = 1,
  testid,
  quiet = false,
}: {
  game: Game
  children: ReactNode
  reason?: string
  onClick: () => void
  cost?: number
  testid?: string
  quiet?: boolean
}) {
  const lock =
    game.status !== 'playing'
      ? tr('本局已结束', 'This game has ended')
      : reason || (game.ap < cost ? tr('本季行动点不足', 'Not enough AP this quarter') : '')
  return (
    <div className="commit">
      <button
        disabled={!!lock}
        className={quiet ? 'btn secondary' : 'btn primary'}
        onClick={onClick}
        data-testid={testid}
      >
        {children}
        {cost > 0 && (
          <span className="effort">
            <Zap size={13} />
            {cost}
          </span>
        )}
      </button>
      {lock && <p>{lock}</p>}
    </div>
  )
}
export function NextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="btn primary">
      {children}
      <ArrowRight size={16} />
    </button>
  )
}
