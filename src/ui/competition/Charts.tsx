import { useEffect, useRef, useState } from 'react'
import { short, when } from '../../game/format'
import { tr } from '../../i18n'
import { metricName, metrics, standings, type Company } from '../../competition/history'

export function Rolling({ n, format = short }: { n: number; format?: (n: number) => string }) {
  const current = useRef(n)
  const [value, set] = useState(n)
  useEffect(() => {
    const start = performance.now(),
      from = current.current
    if (from === n || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = n
      set(n)
      return
    }
    let id: number
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 450))
      current.current = p === 1 ? n : from + (n - from) * (1 - (1 - p) ** 3)
      set(current.current)
      if (p < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [n])
  return <>{format(value)}</>
}
export type Series = { name: string; color: string; points: (number | null)[]; dash?: string }
export function Plot({
  series,
  turn,
  start = 0,
  select,
  format = short,
}: {
  series: Series[]
  turn: number
  start?: number
  select: (t: number) => void
  format?: (n: number) => string
}) {
  const [hover, set] = useState<number>()
  const values = series.flatMap(s => s.points).filter((n): n is number => n !== null)
  const min = Math.min(...values, 0),
    max = Math.max(...values, 0)
  const span = max - min || 1
  const len = Math.max(1, ...series.map(s => s.points.length))
  const x = (i: number) => 12 + (436 * i) / Math.max(1, len - 1)
  const y = (n: number) => 139 - (119 * (n - min)) / span
  const index = Math.max(0, Math.min(len - 1, (hover ?? turn) - start))
  function position(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return (
      start +
      Math.max(
        0,
        Math.min(len - 1, Math.round(((((e.clientX - r.left) * 460) / r.width - 12) / 436) * (len - 1))),
      )
    )
  }
  if (len === 1)
    return (
      <div className="eo-plot eo-single">
        <small>{when(start)}</small>
        {series.map((s, i) => (
          <div key={i}>
            <div className="eo-bar">
              <span>{s.name}</span>
              <b>{s.points[0] != null ? format(s.points[0]) : '—'}</b>
            </div>
            <div className="eo-track">
              <i
                style={{
                  background: s.color,
                  width: (Math.abs(s.points[0] ?? 0) / (Math.max(max, -min) || 1)) * 100 + '%',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    )
  return (
    <div className="eo-plot">
      <div className="eo-bar">
        <small>{when(start + index)}</small>
        <small>{format(max)}</small>
      </div>
      <svg
        viewBox="0 0 460 150"
        role="img"
        aria-label={tr('季度趋势，点击选择季度', 'Quarterly trend. Click to select a quarter')}
        onPointerMove={e => set(position(e))}
        onPointerLeave={() => set(undefined)}
        onClick={e => select(position(e))}
      >
        {[20, 60, 100, 139].map(n => (
          <path key={n} d={'M12 ' + n + 'h436'} stroke="#dcdfda" strokeDasharray="4 4" />
        ))}
        <path d={'M' + x(index) + ' 9v134'} stroke="#717671" strokeDasharray="3 4" />
        {series.map((s, j) => {
          const d = s.points
            .map((v, i) => (v === null ? '' : (s.points[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v)))
            .join(' ')
          return (
            <g key={j} stroke={s.color} fill="none">
              <path
                d={d}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={s.dash}
              />
              {s.points.map(
                (v, i) =>
                  v !== null &&
                  (index === i || (s.points[i - 1] == null && s.points[i + 1] == null)) && (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(v)}
                      r={index === i ? 4 : 2.5}
                      fill={s.color}
                      stroke="white"
                    />
                  ),
              )}
            </g>
          )
        })}
      </svg>
      <div className="eo-bar">
        <small>{when(start)}</small>
        <small>{when(start + len - 1)}</small>
      </div>
      <div className="eo-legend">
        {series.map((s, i) => (
          <span key={i}>
            <i style={{ background: s.color }} />
            {s.name}
            <b>{s.points[index] != null ? format(s.points[index]!) : '—'}</b>
          </span>
        ))}
      </div>
    </div>
  )
}
export function Radar({ rows, ids }: { rows: Company[]; ids: string[] }) {
  const [axis, highlight] = useState(0)
  const keys = metrics.filter(k => ids.every(id => rows.find(r => r.key === id)?.values[k] != null))
  if (keys.length < 3) return <p>{tr('可比维度不足三项', 'Fewer than three shared metrics')}</p>
  const angle = (i: number) => (i * 2 * Math.PI) / keys.length
  const point = (i: number, r: number) => [180 + Math.sin(angle(i)) * r, 122 - Math.cos(angle(i)) * r]
  const polygon = (levels: number[]) => levels.map((r, i) => point(i, r).join(',')).join(' ')
  const data = ids.map(id =>
    keys.map(k => {
      const ranking = standings(rows, k)
      return 100 * (1 - (ranking.find(r => r.key === id)!.rank - 1) / Math.max(1, ranking.length - 1))
    }),
  )
  const ink = (i: number) => colors[ids.includes('me') ? i : i + 1]
  const active = Math.min(axis, keys.length - 1)
  return (
    <div className="eo-radar">
      <svg viewBox="-12 0 384 248" role="img" aria-label={tr('各维度相对排名', 'Relative ranks by metric')}>
        {[20, 40, 60, 80, 100].map(r => (
          <polygon key={r} points={polygon(keys.map(() => r))} fill="none" stroke="#d7dad4" />
        ))}
        {keys.map((k, i) => {
          const [x, y] = point(i, 100)
          return (
            <g key={k}>
              <path d={'M180 122L' + x + ' ' + y} stroke="#d7dad4" />
              <text
                x={point(i, 108)[0]}
                y={point(i, 113)[1] + 4}
                textAnchor={Math.abs(x - 180) < 10 ? 'middle' : x < 180 ? 'end' : 'start'}
                fontSize="11.5"
                onPointerEnter={() => highlight(i)}
                onClick={() => highlight(i)}
                fill={active === i ? 'var(--eo-red)' : '#373a36'}
              >
                {metricName(k)}
              </text>
            </g>
          )
        })}
        {data.map((p, i) => (
          <polygon
            key={i}
            points={polygon(p)}
            stroke={ink(i)}
            fill={ink(i)}
            fillOpacity=".09"
            strokeWidth="2"
            pointerEvents="none"
          />
        ))}
      </svg>
      <div className="eo-bar">
        <small>{metricName(keys[active])}</small>
        <small>{tr('名次换算 · 首位 100，末位 0', 'Rank scale · First 100, last 0')}</small>
      </div>
      <div className="eo-legend">
        {ids.map((id, i) => (
          <span key={id}>
            <i style={{ background: ink(i) }} />
            {rows.find(r => r.key === id)?.name}
            <b>{Math.round(data[i][active])}</b>
          </span>
        ))}
      </div>
    </div>
  )
}
export const colors = ['#ed552d', '#222723', '#929791', '#605d53']
