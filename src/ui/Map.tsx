import type { Step } from './onboarding/lesson'
import { CampusActivity } from './CampusActivity'
import { Signals, type Layer } from './pulse/SignalLayer'
import { artUrl } from './assets'
import { tr, isEn } from '../i18n'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Atom,
  Building2,
  Cpu,
  Layers3,
  Landmark,
  Radio,
  Package,
  LocateFixed,
  Minus,
  Plus,
  Maximize,
  Minimize,
  FlaskConical,
  Network,
  ChartNoAxesCombined,
  type LucideIcon,
} from 'lucide-react'
import type { Game, Path } from '../game/types'
import { sites } from '../game/sites'
import type { PanelProps } from './contracts'
import type { outlook } from '../game/business'
import { cap } from '../game/format'
import { goals, paths } from '../game/ages'

const districtTiles = () =>
  [
    { id: 'research', name: tr('科技研究', 'Research'), icon: Atom, col: -1, row: -1, img: 'research' },
    {
      id: 'capital',
      name: tr('资本市场', 'Capital markets'),
      icon: Landmark,
      col: 1,
      row: -1,
      img: 'capital',
    },
    { id: 'fleet', name: tr('算力中心', 'Compute'), icon: Cpu, col: -2, row: 0, img: 'fleet' },
    { id: 'staff', name: tr('公司总部', 'Headquarters'), icon: Building2, col: 0, row: 0, img: 'hq' },
    { id: 'news', name: tr('行业情报', 'Industry'), icon: Radio, col: 2, row: 0, img: 'news' },
    { id: 'train', name: tr('模型训练', 'Training'), icon: Layers3, col: -1, row: 1, img: 'train' },
    { id: 'product', name: tr('产品中心', 'Products'), icon: Package, col: 1, row: 1, img: 'product' },
  ] as const
type District = CoreDistrict | Path
type CoreDistrict = ReturnType<typeof districtTiles>[number]['id']
type Tile = { id: District; name: string; icon: LucideIcon; col: number; row: number; img: string }
const projectIcons = { science: FlaskConical, commerce: ChartNoAxesCombined, ecosystem: Network }
function campusTiles(s: Game): Tile[] {
  const more: Tile[] = []
  for (const k of paths) {
    const n = s.sites[k]
    if (n === undefined) continue
    const site = sites()[k][n]
    more.push({
      id: k,
      col: site.col,
      row: site.row,
      name: site.label,
      icon: projectIcons[k],
      img: s.stages[k] === 0 ? 'construction' : k + s.stages[k],
    })
  }
  return [...districtTiles(), ...more].sort((a, b) => a.row - b.row)
}
function pinName(t: Tile, phone: boolean, small: boolean, company: string) {
  if (!small && !phone) return t.id === 'staff' ? company : t.name
  if (t.id === 'staff') return tr('总部', 'HQ')
  if (t.id === 'capital') return small ? tr('资本', 'Fin.') : tr('资本市场', 'Markets')
  if (!small) return t.name
  return {
    research: tr('科研', 'R&D'),
    fleet: tr('算力', 'Chips'),
    train: tr('训练', 'Train'),
    product: tr('产品', 'Apps'),
    news: tr('行业', 'News'),
    science: tr('科技', 'Lab'),
    ecosystem: tr('生态', 'Hub'),
    commerce: tr('商业', 'Biz'),
  }[t.id]
}
const sine = Math.sin((37 * Math.PI) / 180)
const cosine = Math.cos((37 * Math.PI) / 180)
const spread = 1.13
type P = { x: number; y: number }
type View = P & { zoom: number }
const origin: View = { x: 0, y: 0, zoom: 1 }

function layout(w: number, h: number, view: View, tiles: Tile[]) {
  const phone = w <= 740 && !(w >= 540 && window.innerHeight < 560)
  const tablet = !phone && w <= 1050
  const left = phone ? 0 : w <= 740 ? 138 : tablet ? 166 : Math.min(268, w * 0.18)
  const zoom = view.zoom
  const columns = tiles.map(t => t.col),
    rows = tiles.map(t => t.row)
  const minX = Math.min(...columns),
    maxX = Math.max(...columns),
    minY = Math.min(...rows),
    maxY = Math.max(...rows)
  const extraX = maxX - minX - 4,
    extraY = maxY - minY - 2
  const r =
    (phone
      ? Math.min((w - 21) / (5.53 + extraX), (h - 204) / (3.86 + extraY))
      : Math.min((w - left - 65) / (5.91 + extraX), (h - 76) / (3.85 + extraY))) * zoom
  const unit = Math.max(r, 34)
  const dx = ((spread * Math.sqrt(3)) / 2) * unit
  const dy = spread * 1.5 * sine * unit
  const cx = (w + left) * 0.5 + view.x - ((minX + maxX) * dx) / 2
  const cy = h * 0.5 + view.y + (phone ? -9 : -5) - ((minY + maxY) * dy) / 2
  const centers = tiles.map(t => ({ ...t, x: cx + t.col * dx, y: cy + t.row * dy }))
  return { phone, unit, cx, cy, dx, dy, centers }
}

function hex(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3
    const tx = x + r * Math.cos(a),
      ty = y + sine * r * Math.sin(a)
    if (i) g.lineTo(tx, ty)
    else g.moveTo(tx, ty)
  }
  g.closePath()
}

const imgs = new Map<string, HTMLImageElement>()
function loadArt(tiles: Tile[], redraw?: () => void) {
  for (const id of [...tiles.map(t => t.img), 'hq2', 'hq3']) {
    let el = imgs.get(id)
    if (!el) {
      el = new Image()
      el.src = artUrl('campus/' + id + '.webp')
      imgs.set(id, el)
    }
    if (!el.complete) {
      const image = el
      image.onload = redraw
        ? () => {
            image.onload = null
            redraw()
          }
        : null
    }
  }
}
function paint(
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  view: View,
  hover: string,
  level: number,
  focus: string,
  tiles: Tile[],
) {
  const pr = Math.min(2.5, window.devicePixelRatio || 1)
  const width = Math.round(w * pr),
    height = Math.round(h * pr)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const g = canvas.getContext('2d')
  if (!g) return
  g.setTransform(pr, 0, 0, pr, 0, 0)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.fillStyle = '#f5f5f2'
  g.fillRect(0, 0, w, h)
  const { cx, cy, unit: r, dx, dy, centers, phone } = layout(w, h, view, tiles)
  // Screen-space survey dots. The changing origin is tied to the draggable map.
  const step = 20 * view.zoom
  g.fillStyle = 'rgba(120,122,115,.26)'
  for (let x = cx % step; x < w; x += step)
    for (let y = cy % step; y < h; y += step) {
      g.beginPath()
      g.arc(x, y, 0.73, 0, Math.PI * 2)
      g.fill()
    }
  g.lineWidth = 1
  for (let j = -4; j <= 4; j++)
    for (let i = -8; i <= 8; i++) {
      if ((i + j) % 2) continue
      const x = cx + i * dx,
        y = cy + j * dy
      const d = Math.sqrt((i * i) / 4 + 0.75 * j * j)
      if (d < 1.1 || d > 3.6) continue
      g.strokeStyle = 'rgba(152,155,148,' + Math.max(0, (3.2 - d) * 0.127) + ')'
      hex(g, x, y, r * spread * 0.985)
      g.stroke()
      if (d > 2.5) continue
      g.beginPath()
      g.moveTo(x - 4, y)
      g.lineTo(x + 4, y)
      g.moveTo(x, y - 4)
      g.lineTo(x, y + 4)
      g.strokeStyle = 'rgba(158,161,155,.46)'
      g.stroke()
    }
  // Foundation lines link adjacent districts.
  for (const t of centers)
    for (const b of centers) {
      if (b.id <= t.id || Math.hypot((b.x - t.x) / dx, ((b.y - t.y) / dy) * 1.732) > 2.05) continue
      g.beginPath()
      g.moveTo(t.x, t.y)
      g.lineTo(b.x, b.y)
      g.strokeStyle = '#d0d1cb'
      g.lineWidth = phone ? 3 : 5
      g.stroke()
      g.strokeStyle = '#f5f5f2'
      g.lineWidth = 1.2
      g.stroke()
    }
  for (const t of centers) {
    const selected = hover === t.id
    const lifted = selected ? 6 : 0
    const mark = t.id === focus
    const x = t.x,
      y = t.y - lifted
    g.save()
    hex(g, t.x, t.y + 0.12 * r, r * 0.914)
    g.shadowColor = selected ? 'rgba(43,43,34,.32)' : 'rgba(42,48,43,.27)'
    g.shadowBlur = r * (selected ? 0.18 : 0.104) * pr
    g.shadowOffsetY = pr * r * 0.047
    g.shadowOffsetX = pr * r * 0.019
    g.fillStyle = '#d3d4d0'
    g.fill()
    g.restore()
    if (selected || mark) {
      hex(g, t.x, t.y + 0.084 * r, r * 1.009)
      g.fillStyle = 'rgba(237,85,45,.085)'
      g.fill()
      g.strokeStyle = selected ? '#ec552d' : '#ef7048'
      g.lineWidth = selected ? 2 : 1.5
      g.stroke()
    }
    const pic = imgs.get(t.id === 'staff' && level > 1 ? 'hq' + level : t.img)
    if (pic?.complete && pic.naturalWidth) {
      const side = r * 2.18
      g.drawImage(pic, x - side * 0.5, y - side * 0.5 - 0.375 * cosine * r, side, side)
    }
  }
}

export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  else if (document.documentElement.requestFullscreen)
    void document.documentElement.requestFullscreen().catch(() => {})
}
type Props = Pick<PanelProps, 'game' | 'open' | 'dispatch'> & {
  lesson?: Step | null
  forecast: ReturnType<typeof outlook>
  paused: boolean
  covered: boolean
}
export function Campus({ game, lesson, open, dispatch, forecast, paused, covered }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 1, h: 1 })
  const [view, setView] = useState(origin)
  const [full, setFull] = useState(false)
  const [hover, setHover] = useState('')
  const [drag, setDrag] = useState(false)
  const [layer, setLayer] = useState<Layer>('actions')
  const [freeze, setFreeze] = useState(false)
  const pointer = useRef<{
    x: number
    y: number
    start: View
    id: string
    drag: boolean
    pid: number
  } | null>(null)
  const touches = useRef(new Map<number, P>())
  const pinch = useRef<{ distance: number; center: P; start: View; anchor: P } | null>(null)
  const level = game.age.index < 1 ? 1 : game.age.index < 3 ? 2 : 3
  const focus = lesson ? (lesson === 'launch' ? 'train' : lesson) :
    layer === 'actions' && game.ap > 0 && game.age.index === 0 && game.status === 'playing'
      ? goals(game).find(e => !e.achieved && !(e.tab === 'train' && game.job))?.tab || ''
      : ''
  const tiles = campusTiles(game)
  const tileKey = tiles.map(t => t.img + '@' + t.col + ',' + t.row).join(';')
  const visit = (id: District) => {
    if (id === 'commerce' || id === 'science' || id === 'ecosystem') open('race', id)
    else open(id)
  }
  const { w, h } = size
  const { centers, unit, phone } = layout(w, h, view, tiles)
  const adjust = (x: number, y: number, z: number) => {
    setView({ zoom: cap(z, 0.68, 1.75), x: cap(x, -w * 0.62, w * 0.62), y: cap(y, -h * 0.62, h * 0.62) })
  }
  useLayoutEffect(() => {
    const el = box.current!
    const observe = () => {
      setSize({ w: el.clientWidth, h: el.clientHeight })
      setFull(!!document.fullscreenElement)
    }
    const ro = new ResizeObserver(observe)
    ro.observe(el)
    document.addEventListener('fullscreenchange', observe)
    observe()
    return () => {
      ro.disconnect()
      document.removeEventListener('fullscreenchange', observe)
    }
  }, [])
  const hoveredTile = paused ? '' : hover
  const focusedTile = game.job && focus === 'product' ? '' : focus
  useLayoutEffect(() => {
    // A full-screen lobby can warm the art cache without rasterizing the hidden campus.
    if (covered || w <= 1 || h <= 1) {
      loadArt(tiles)
      return
    }
    let alive = true
    let frame: number | undefined
    const draw = () => {
      frame = undefined
      if (alive && canvas.current) paint(canvas.current, w, h, view, hoveredTile, level, focusedTile, tiles)
    }
    // Several buildings typically finish loading together. Batch their shadows and sprites.
    loadArt(tiles, () => {
      if (alive && frame === undefined) frame = requestAnimationFrame(draw)
    })
    draw()
    return () => {
      alive = false
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [w, h, view, hoveredTile, level, focusedTile, covered, tileKey])
  useEffect(() => {
    const el = box.current!
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || paused || touches.current.size) return
      if (!(e.target instanceof Element && e.target.closest('canvas, .map-pin, .signal'))) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const px = e.clientX - rect.left, py = e.clientY - rect.top
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1)
      setView(v => {
        const zoom = cap(v.zoom * Math.exp(-0.00155 * dy), 0.68, 1.75)
        if (zoom === v.zoom) return v
        // Keep the same point under the cursor, including at minimum tile size.
        const before = layout(w, h, v, tiles)
        const after = layout(w, h, { ...v, zoom }, tiles)
        const scale = after.unit / before.unit
        return {
          zoom,
          x: cap(v.x + px - after.cx - (px - before.cx) * scale, -w * 0.62, w * 0.62),
          y: cap(v.y + py - after.cy - (py - before.cy) * scale, -h * 0.62, h * 0.62),
        }
      })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [paused, w, h, tileKey])
  function measureTouch() {
    const [a, b] = touches.current.values()
    return {
      distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
  }
  const stopGesture = () => {
    touches.current.clear()
    pinch.current = null
    pointer.current = null
    setDrag(false)
    setHover('')
  }
  function target(x: number, y: number) {
    const rect = canvas.current!.getBoundingClientRect()
    x -= rect.left
    y -= rect.top
    const t = [...centers].reverse().find(t => {
      const dx = Math.abs(x - t.x) / unit,
        dy = (y - t.y) / unit
      return (
        (dx < 0.835 && Math.abs(dy - 0.02) < 0.63 - 0.32 * dx) ||
        (dx < 0.48 && dy > -(t.id === 'news' ? 1 : 0.8) && dy < 0.2)
      )
    })
    return t?.id ?? ''
  }
  return (
    <div ref={box} className="campus" data-map-layer={layer} data-static={freeze||paused} data-zoom={view.zoom.toFixed(2)}
        onPointerDown={e => {
          if (e.button !== 0 || touches.current.size >= 2) return
          const background = e.target === canvas.current
          if (!background && !(e.target instanceof Element && e.target.closest('.signal, .map-pin'))) return
          // Leave a single tap on its button. The canvas owns both pointers during a pinch.
          if (background) canvas.current!.setPointerCapture(e.pointerId)
          touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (touches.current.size === 2) {
            for (const id of touches.current.keys()) canvas.current!.setPointerCapture(id)
            const { distance, center } = measureTouch()
            const rect = e.currentTarget.getBoundingClientRect()
            const { cx, cy } = layout(w, h, view, tiles)
            pinch.current = {
              distance,
              center,
              start: view,
              anchor: { x: center.x - rect.left - cx, y: center.y - rect.top - cy },
            }
            pointer.current = null
            setDrag(true)
            setHover('')
            return
          }
          pointer.current = {
            pid: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            start: view,
            id: background ? target(e.clientX, e.clientY) : '',
            drag: false,
          }
        }}
        onPointerMove={e => {
          if (touches.current.has(e.pointerId))
            touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const gesture = pinch.current
          if (gesture) {
            const { distance, center } = measureTouch()
            const { start, anchor } = gesture
            const z = cap((start.zoom * distance) / gesture.distance, 0.68, 1.75)
            const delta = z / start.zoom - 1
            adjust(
              start.x + center.x - gesture.center.x - anchor.x * delta,
              start.y + center.y - gesture.center.y - anchor.y * delta,
              z,
            )
            return
          }
          const p = pointer.current
          if (!p) {
            if (e.target === canvas.current) setHover(target(e.clientX, e.clientY))
            return
          }
          if (p.pid !== e.pointerId) return
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y
          if (!p.drag && Math.hypot(dx, dy) > 5) {
            p.drag = true
            canvas.current!.setPointerCapture(e.pointerId)
            setDrag(true)
            setHover('')
          }
          if (p.drag) adjust(p.start.x + dx, p.start.y + dy, p.start.zoom)
        }}
        onPointerUp={e => {
          if (!touches.current.delete(e.pointerId)) return
          if (pinch.current) {
            // The remaining finger can pan without accidentally opening a district.
            const [pid, point] = touches.current.entries().next().value!
            pinch.current = null
            pointer.current = { ...point, pid, start: view, id: '', drag: true }
            return
          }
          const p = pointer.current
          if (!p || p.pid !== e.pointerId) return
          pointer.current = null
          setDrag(false)
          const t = target(e.clientX, e.clientY)
          if (p.id && p.id === t && t && !p.drag) visit(t)
          setHover('')
        }}
        onPointerCancel={e => {if (touches.current.has(e.pointerId)) stopGesture()}}
        onLostPointerCapture={e => {
          if (e.target === canvas.current && touches.current.has(e.pointerId)) stopGesture()
        }}
      >
      <canvas
        ref={canvas}
        aria-label={tr(
          '总部与六个可交互园区。可拖动地图，双指或滚轮缩放。',
          'Headquarters and six interactive districts. Drag to pan. Pinch or scroll to zoom.',
        )}
        style={{ cursor: drag ? 'grabbing' : hover ? 'pointer' : 'grab' }}
        onPointerLeave={() => setHover('')}
        onDoubleClick={() => setView(origin)}
      />
      <CampusActivity centers={centers} unit={unit} paused={paused||freeze} hover={paused?'':hover} game={game}/>
      {centers.map(t => {
        const hot = (t.id === focus && !(game.job && t.id === 'product')) || game.project?.path === t.id
        return (
          <button
            key={t.id}
            data-district={t.id}
            aria-label={t.name}
            title={t.name}
            className={
              'map-pin ' +
              (unit < 76 || (isEn() && unit < 112 && t.id === 'capital') ? 'small-pin ' : '') +
              (unit < 50 ? 'micro-pin ' : '') +
              (t.id === 'staff' ? 'main-pin ' : '') +
              (hover === t.id ? 'raised ' : '') +
              (hot ? 'hot-pin' : '')
            }
            style={{ left: t.x, top: t.y + unit * (phone ? 0.48 : 0.49), maxWidth:t.id==='staff'?Math.min(unit*1.35,180):undefined } as CSSProperties}
            onMouseEnter={() => setHover(t.id)}
            onMouseLeave={() => setHover('')}
            onFocus={() => setHover(t.id)}
            onBlur={() => setHover('')}
            onClick={() => {
              setHover('')
              visit(t.id)
            }}
          >
            <t.icon size={15} strokeWidth={1.9} />
            <span>{pinName(t, phone || (isEn() && unit < 112 && t.id === 'capital'), unit < (isEn() ? 64 : 60), game.name)}</span>
            {(hot || (t.id === 'train' && game.job)) && <i />}
          </button>
        )
      })}
      {!lesson && <Signals {...{game, forecast, dispatch, open, centers, unit, w, h, phone, layer, setLayer, paused, freeze}}
        toggleFreeze={()=>setFreeze(v=>!v)} dragging={drag}/>}
      <div className="map-tools">
        <button
          title={tr('放大', 'Zoom in')}
          aria-label={tr('放大', 'Zoom in')}
          disabled={view.zoom >= 1.75}
          onClick={() => adjust(view.x, view.y, view.zoom + 0.14)}
        >
          <Plus />
        </button>
        <button
          title={tr('缩小', 'Zoom out')}
          aria-label={tr('缩小', 'Zoom out')}
          disabled={view.zoom <= 0.68}
          onClick={() => adjust(view.x, view.y, view.zoom - 0.14)}
        >
          <Minus />
        </button>
        <button
          title={tr('复位地图', 'Reset map')}
          aria-label={tr('复位地图', 'Reset map')}
          onClick={() => setView(origin)}
        >
          <LocateFixed />
        </button>
        {document.fullscreenEnabled && (
          <button
            title={tr('全屏 · F', 'Full screen · F')}
            aria-label={full ? tr('退出全屏', 'Exit full screen') : tr('全屏', 'Full screen')}
            onClick={toggleFullscreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
    </div>
  )
}
