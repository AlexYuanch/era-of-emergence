import { useEffect, useState } from 'react'
import type { Game } from '../game/types'
import './activity.css'

type Center = { id: string; x: number; y: number }
type Props = { centers: Center[]; unit: number; game: Game; hover: string; paused: boolean }

/** Coordinates are fractions of the same hex radius used by the canvas, including its hover lift. */
export function CampusActivity({ centers, unit, game: s, hover, paused }: Props) {
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const visibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])
  const anchor = (key: string) => {
    const t = centers.find(c => c.id === key)!
    return { x: t.x, y: t.y - (hover === key ? 6 : 0) }
  }
  const origin = (key: string) => {
    const { x, y } = anchor(key)
    return 'translate(' + x + ' ' + y + ') scale(' + unit / 100 + ')'
  }
  const live = s.live !== null && s.fleet.count > 0
  const busy = !!s.job
  const started = !!s.fleet.count
  const feeder = anchor('fleet'),
    lab = anchor('train'),
    product = anchor('product')
  const flow = (a: CenterPoint, b: CenterPoint, lift: number) => {
    const path =
      'M ' +
      a.x +
      ' ' +
      a.y +
      ' Q ' +
      (a.x + b.x) / 2 +
      ' ' +
      (Math.min(a.y, b.y) - lift * unit) +
      ' ' +
      b.x +
      ' ' +
      b.y
    return (
      <g className={s.routing ? 'data-fast' : ''} fill="none" strokeLinecap="round">
        <path d={path} stroke="#fffbf8" strokeWidth={unit * 0.016} />
        <path
          d={path}
          pathLength="100"
          stroke="currentColor"
          strokeWidth={unit * 0.009}
          strokeDasharray="1.6 3.4"
          opacity=".78"
        />
        <path
          d={path}
          pathLength="100"
          className="data-pulse"
          strokeWidth={unit * 0.029}
          stroke="currentColor"
          strokeDasharray="2 48"
        />
      </g>
    )
  }
  return (
    <svg aria-hidden="true" className="campus-motion" data-paused={hidden || paused}>
      <g transform={origin('news')}>
        <g transform="translate(-3.6 -105.7)">
          <Beacon />
        </g>
      </g>
      <g transform={origin('research')}>
        <g transform="translate(-28.2 -59.2)">
          <Beacon delay={1.35} />
        </g>
      </g>
      {started && (
        <g transform={origin('fleet')} data-machine="fans">
          {[
            [-10.3, -55.7],
            [11.7, -48.2],
            [33.5, -40.6],
            [-28.1, -36.8],
            [-6, -29.2],
            [15.9, -21.4],
          ].map(([x, y], i) => (
            <g key={i} transform={'translate(' + x + ' ' + y + ') scale(.99 .615)'}>
              <circle r="7" fill="#474c4e" />
              <g className="machine-fan" style={{ animationDuration: (busy ? 1.05 : 2.35) + i * 0.08 + 's' }}>
                {[0, 90, 180, 270].map(d => (
                  <path
                    key={d}
                    d="M0 0 C4 -1 5 -3 3 -5.7 Q.9 -6.7 0 -6 Z"
                    transform={'rotate(' + d + ')'}
                    fill="#afb4b3"
                  />
                ))}
              </g>
              <circle r="1.65" fill="#dddeda" />
            </g>
          ))}
          {[0, 1, 2, 3, 4].map(n => (
            <rect
              className="machine-led"
              style={{ animationDelay: -n * 0.51 + 's' }}
              key={n}
              x={-25 + n * 10.6}
              y={-10.8 + n * 3.5}
              width="1.6"
              height="2.6"
              fill="#ff754a"
            />
          ))}
        </g>
      )}
      {busy && (
        <>
          {flow(
            { x: feeder.x + 0.15 * unit, y: feeder.y - 0.16 * unit },
            { x: lab.x, y: lab.y - 0.52 * unit },
            0.14,
          )}
          <g transform={origin('train')} data-machine="training">
            <g transform="translate(0 -50.2)">
              <path
                className="training-layer"
                d="M-15 3 L-3 -10 L15 -3 L3 10Z"
                fill="#ff754a"
                stroke="#ffffff"
              />
              <path
                className="training-layer"
                style={{ animationDelay: '-1s' }}
                d="M-15 3 L-3 -10 L15 -3 L3 10Z"
                fill="#ff754a"
                stroke="#ffffff"
              />
              <g transform="scale(1 .6)">
                <circle r="25" fill="none" stroke="#fff" strokeWidth="2.5" />
                <circle
                  r="25"
                  fill="none"
                  stroke="currentColor"
                  pathLength="100"
                  strokeWidth="2.9"
                  strokeLinecap="round"
                  strokeDasharray={Math.max(1, s.job!.progress * 100) + ' 100'}
                  transform="rotate(-90)"
                />
              </g>
            </g>
          </g>
        </>
      )}
      {live && (
        <>
          {flow(
            { x: lab.x + 0.37 * unit, y: lab.y - 0.13 * unit },
            { x: product.x - 0.36 * unit, y: product.y - 0.19 * unit },
            0.23,
          )}
          <g transform={origin('product')} data-machine="service">
            <g transform="translate(2 -55) scale(1 .615)">
              <circle className="service-ring" r="14.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle
                className="service-ring"
                r="14.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ animationDelay: '-1.35s' }}
              />
            </g>
            {[0, 1, 2].map(i => (
              <g key={i} transform={'translate(' + (i * 8 - 6) + ' ' + (-55 + (i % 2) * 3) + ')'}>
                <g className="service-token" style={{ animationDelay: -i * 0.72 + 's' }}>
                  <path d="M-3 0L0 -1.8L3 0L0 1.8Z" fill="#ffad88" />
                  <path d="M-3 0L0 1.8V5L-3 3.2Z" fill="#e95628" />
                  <path d="M3 0L0 1.8V5L3 3.2Z" fill="#bb3718" />
                </g>
              </g>
            ))}
          </g>
        </>
      )}
      {s.project && (
        <g transform={origin(s.project.path)}>
          <g transform="translate(0 -42)">
            <Beacon />
          </g>
        </g>
      )}
    </svg>
  )
}
type CenterPoint = { x: number; y: number }
function Beacon({ delay = 0 }: { delay?: number }) {
  return (
    <>
      <circle
        className="tower-signal"
        r="6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        style={{ animationDelay: -delay + 's' }}
      />
      <circle
        className="tower-signal"
        r="6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        style={{ animationDelay: -(delay + 0.47) + 's' }}
      />
      <circle r="2" className="tower-light" fill="#ffca9d" />
    </>
  )
}
