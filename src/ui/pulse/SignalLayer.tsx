import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Layers, Pause, Play, Radio, X, Zap } from 'lucide-react'
import { cap } from '../../game/format'
import type { outlook } from '../../game/business'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { actionSignals, marketSignals, type Signal, type Site } from './catalog'
import { Changes } from './Changes'
import './signals.css'

export type Layer = 'actions' | 'impact' | 'map'
type Point = { x: number; y: number }
type Marker = Point & { site: Site; items: Signal[] }
type Props = Pick<PanelProps, 'game' | 'dispatch' | 'open'> & {
  centers: (Point & { id: string })[]
  unit: number
  w: number
  h: number
  phone: boolean
  layer: Layer
  setLayer: (layer: Layer) => void
  paused: boolean
  freeze: boolean
  toggleFreeze: () => void
  dragging: boolean
  forecast: ReturnType<typeof outlook>
}

const anchors: Record<Site, [number, number]> = {
  fleet: [-0.53, -0.67],
  research: [-0.65, -0.63],
  capital: [-0.53, -0.39],
  staff: [0.36, -0.61],
  product: [0.39, -0.44],
  train: [-0.35, -0.48],
  news: [0.46, -0.68],
}

function Paths({
  source,
  markers,
  selected,
  unit,
}: {
  source: Point
  markers: Marker[]
  selected?: Site
  unit: number
}) {
  const x = source.x - unit * 0.036,
    y = source.y - unit * 1.057
  return (
    <svg className="signal-routes" aria-hidden>
      {markers.map(m => {
        const d = `M${x} ${y} Q${(x + m.x) / 2} ${Math.min(y, m.y) - unit * 0.54} ${m.x} ${m.y}`
        return (
          <g key={m.site} opacity={!selected || selected === m.site ? 1 : 0.24}>
            <path d={d} stroke="white" strokeWidth={4} opacity={0.85} />
            <path d={d} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 4" />
            <path d={d} pathLength="100" className="signal-tracer" strokeWidth={4.5} strokeDasharray="1 99" />
          </g>
        )
      })}
    </svg>
  )
}

function Detail({
  point,
  close,
  open,
  dispatch,
  w,
  h,
  phone,
}: Pick<Props, 'open' | 'dispatch' | 'w' | 'h' | 'phone'> & { point: Marker; close: () => void }) {
  const [index, setIndex] = useState(0)
  const { items, x, y } = point
  const item = items[index] ?? items[0]
  const box = useRef<HTMLElement>(null)
  const width = Math.min(w - 20, 320)
  const gap = 34
  const left = phone
    ? (w - width) / 2
    : cap(x + gap + width < w ? x + gap : x - width - gap, 10, w - width - 10)
  useLayoutEffect(() => {
    const el = box.current!
    const place = () => {
      const height = el.offsetHeight
      const top = phone ? (y < h / 2 ? y + gap : y - gap - height) : y - height / 2
      el.style.top = cap(top, 8, Math.max(8, h - height - 8)) + 'px'
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)
    return () => ro.disconnect()
  }, [x, y, h, phone])
  useLayoutEffect(() => {
    box.current!.focus({ preventScroll: true })
  }, [])
  const shortcut = item.shortcut
  return (
    <section
      ref={box}
      className="signal-detail"
      role="dialog"
      tabIndex={-1}
      onKeyDown={e => {
        if (e.key === 'Enter') e.stopPropagation()
      }}
      aria-labelledby="signal-heading"
      style={{ width, left, maxHeight: h - 16 }}
    >
      <header>
        <item.icon size={16} />
        <span>{item.label}</span>
        {item.strength !== undefined && (
          <small>
            {tr('强度 ', 'Lv. ')}
            {item.strength}
          </small>
        )}
        <i />
        {items.length > 1 && (
          <>
            <button
              aria-label={tr('上一项', 'Previous impact')}
              onClick={() => setIndex((index + items.length - 1) % items.length)}
            >
              <ChevronLeft />
            </button>
            <small>
              {index + 1}/{items.length}
            </small>
            <button
              aria-label={tr('下一项', 'Next impact')}
              onClick={() => setIndex((index + 1) % items.length)}
            >
              <ChevronRight />
            </button>
          </>
        )}
        <button onClick={close} aria-label={tr('收起详情', 'Close details')}>
          <X />
        </button>
      </header>
      <div key={index} aria-live="polite">
        <h3 id="signal-heading">{item.title}</h3>
        {item.progress !== undefined && (
          <div className="signal-progress">
            <i style={{ width: cap(item.progress) * 100 + '%' }} />
          </div>
        )}
        <p>{item.detail}</p>
      </div>
      <footer>
        <button
          data-signal-open={item.target}
          onClick={() => {
            close()
            open(item.target, undefined, item.section)
          }}
        >
          {item.link}
          <ArrowRight size={14} />
        </button>
        {shortcut && (
          <button
            data-quick-action={shortcut.action.type}
            onClick={() => {
              if (dispatch(shortcut.action).ok) close()
            }}
          >
            {shortcut.confirm}
          </button>
        )}
      </footer>
    </section>
  )
}

export function Signals({
  game,
  open,
  dispatch,
  centers,
  unit,
  w,
  h,
  phone,
  layer,
  setLayer,
  paused,
  freeze,
  toggleFreeze,
  dragging,
  forecast,
}: Props) {
  const [selection, select] = useState<Site>()
  const [highlight, highlightSite] = useState<Site>()
  const holder = useRef<HTMLDivElement>(null)
  const actions = useMemo(() => actionSignals(game, forecast), [game, forecast])
  const impacts = useMemo(() => marketSignals(game), [game])
  const current = layer === 'impact' ? impacts : layer === 'actions' ? actions : []
  const size = 2 * Math.round(cap(unit * 0.16, unit < 55 ? 12 : 15, 21))
  const markers: Marker[] = []
  for (const item of current) {
    const prev = markers.find(m => m.site === item.site)
    if (prev) {
      prev.items.push(item)
      continue
    }
    const base = centers.find(c => c.id === item.site)!
    const [dx, dy] = anchors[item.site]
    // A marker sits between the preceding row's labels. Pull it towards the
    // roof centre at smaller zoom levels to keep both neighbours clickable.
    const gap = unit < 50 ? 36 : unit < 76 ? 55 : 110
    const offset = centers.some(
      c => c.y < base.y && Math.abs(c.x - base.x) < unit * 1.1 && (c.x - base.x) * dx > 0,
    )
      ? Math.sign(dx) * Math.min(Math.abs(dx) * unit, Math.max(0, 0.978 * unit - gap))
      : dx * unit
    const lift = offset === 0 && item.site !== 'capital' ? Math.min(dy, -0.67) : dy
    markers.push({
      site: item.site,
      items: [item],
      x: Math.round(base.x + offset),
      y: Math.round(base.y + lift * unit),
    })
  }
  const detail = markers.find(m => m.site === selection)
  const close = useCallback(() => {
    holder.current
      ?.querySelector<HTMLButtonElement>('[data-signal="' + selection + '"]')
      ?.focus({ preventScroll: true })
    select(undefined)
  }, [selection])
  const layers = [
    ['map', Layers, tr('仅建筑', 'Buildings only')],
    ['actions', Zap, tr('行动', 'Actions')],
    ['impact', Radio, tr('行业冲击', 'Impacts')],
  ] as const
  const motion = freeze
    ? tr('播放园区动画', 'Play campus animations')
    : tr('暂停园区动画', 'Pause campus animations')
  useEffect(() => {
    select(undefined)
    highlightSite(undefined)
  }, [game, layer, paused, dragging])
  useEffect(() => {
    if (paused) return
    const outside = (event: Event) => {
      if (
        selection &&
        event.target instanceof Element &&
        !event.target.closest('[data-signal], .signal-detail')
      )
        select(undefined)
    }
    const key = (event: KeyboardEvent) => {
      if (
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.repeat ||
        event.target instanceof HTMLInputElement
      )
        return
      if (event.key === 'Escape' && selection) {
        event.preventDefault()
        close()
      }
      if (event.key.toLowerCase() === 'l')
        setLayer(layer === 'actions' ? 'impact' : layer === 'impact' ? 'map' : 'actions')
    }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [paused, selection, close, setLayer, layer])
  return (
    <>
      {layer === 'impact' && (
        <aside className="goals impact-key" aria-label={tr('本季生效', 'Active this quarter')}>
          <h3 className="goals-head">
            <Radio size={16} />
            {tr('本季生效', 'Active effects')}
            <span>{impacts.length}</span>
          </h3>
          {impacts.map(item => (
            <button
              key={item.section}
              aria-label={item.title + ' · ' + item.detail}
              title={item.detail}
              data-effect={item.section?.slice(6)}
              onFocus={() => highlightSite(item.site)}
              onBlur={() => highlightSite(undefined)}
              onMouseEnter={() => highlightSite(item.site)}
              onMouseLeave={() => highlightSite(undefined)}
              onClick={() => open(item.target, undefined, item.section)}
            >
              <item.icon size={16} />
              <span>{item.title}</span>
              <ChevronRight size={14} />
            </button>
          ))}
        </aside>
      )}
      <Changes
        game={game}
        centers={centers}
        unit={unit}
        enabled={!freeze && !dragging && layer !== 'map'}
        paused={paused}
      />
      <div
        className="signal-field"
        ref={holder}
        data-moving={dragging}
        style={{ '--signal': size + 'px' } as CSSProperties}
      >
        {layer === 'impact' && (
          <Paths
            markers={markers}
            source={centers.find(t => t.id === 'news')!}
            selected={selection ?? highlight}
            unit={unit}
          />
        )}
        {markers.map(({ site, x, y, items }, i) => {
          const first = items[0]
          const label = items.map(m => m.label).join(' · ')
          return (
            <button
              key={layer + site + first.label}
              className="signal"
              data-signal={site}
              aria-label={label}
              aria-expanded={selection === site}
              data-highlight={highlight === site}
              aria-haspopup="dialog"
              data-priority={i === 0 || first.warning || layer === 'impact'}
              data-flip={x > w - 172}
              style={{ left: x, top: y, '--offset': -i * 0.71 + 's' } as CSSProperties}
              onMouseEnter={() => highlightSite(site)}
              onMouseLeave={() => highlightSite(undefined)}
              onClick={() => select(selection === site ? undefined : site)}
            >
              <span className="signal-face">
                <first.icon />
                {items.length > 1 && <b>{items.length}</b>}
              </span>
              {!selection && <span className="signal-tag">{first.label}</span>}
            </button>
          )
        })}
        {detail && !paused && (
          <Detail key={detail.site} point={detail} {...{ close, open, dispatch, w, h, phone }} />
        )}
      </div>
      <div className="layer-switch" role="group" aria-label={tr('园区图层', 'Map layers')}>
        {layers.map(([id, Icon, title]) => (
          <button
            key={id}
            aria-pressed={layer === id}
            data-layer={id}
            aria-label={title}
            title={title + ' · L'}
            onClick={() => setLayer(id)}
          >
            <Icon />
            {id !== 'map' && <span>{title}</span>}
            {id === 'impact' && <b>{impacts.length}</b>}
          </button>
        ))}
        <button className="layer-motion" aria-label={motion} title={motion} onClick={toggleFreeze}>
          {freeze ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
        </button>
      </div>
    </>
  )
}
