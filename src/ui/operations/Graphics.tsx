/** Compact vector scenes share the monochrome materials and orange indicators of the campus. */
import type { ReactNode } from 'react'
import type { Family } from '../../lab'

function Stage({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <svg
      className="ops-art"
      data-active={active}
      aria-hidden="true"
      viewBox="0 0 132 98"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  )
}

const shadow = <ellipse cx="66" cy="85" rx="47" ry="8" fill="#202525" opacity=".08" />
export function Disks({ tier, active }: { tier: number; active: boolean }) {
  return (
    <Stage active={active}>
      {shadow}
      {Array.from({ length: tier + 2 }, (_, i) => (
        <g key={i} transform={`translate(66 ${66 - 11 * i})`}>
          <path d="M-37 -1L0 14 37 -1V7L0 23 -37 7Z" fill="#636865" />
          <path d="M-37 -1L0 14V23L-37 7Z" fill="#939993" />
          <path d="M-37 -1L0 -17 37 -1 0 15Z" fill="white" stroke="#b2b6b0" />
          <path d="M5 10L31 -1" stroke="#eceeea" strokeWidth="2" />
          {[0, 1, 2].map(j => (
            <circle
              key={j}
              className="ops-blink"
              style={{ animationDelay: -0.28 * (i + j) + 's' }}
              cx={9 + 4 * j}
              cy={15 - 1.8 * j}
              r="1.4"
              fill="currentColor"
            />
          ))}
          <path d="M-32 5L-8 15" stroke="#52564f" strokeWidth="2" />
        </g>
      ))}
      <g transform={`translate(66 ${66 - 11 * (tier + 1)})`}>
        <path d="M-22 -1L0 -10 22 -1 0 9Z" fill="#d9dcd6" />
        <path d="M-16 -1L-1 -7M-11 1L4 -5M-6 3L9 -3M-1 5L14 -1" stroke="#9fa59f" strokeWidth="1.7" />
      </g>
    </Stage>
  )
}

export function Silicon({ family, active }: { family: Family; active: boolean }) {
  const tiles = family === 'GPU' ? 1 : family === 'NPU' ? 2 : family === 'TPU' ? 4 : 8
  return (
    <Stage active={active}>
      {shadow}
      <g transform="translate(66 49) scale(1 .53) rotate(45)">
        {[0, 90, 180, 270].map(a => (
          <g key={a} transform={`rotate(${a})`}>
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d={`M${-28 + 8 * i} 36v14`} stroke="#969e99" strokeWidth="3" />
            ))}
          </g>
        ))}
        <rect x="-40" y="-40" width="80" height="80" rx="5" fill="#2d312f" transform="translate(6 6)" />
        <rect x="-40" y="-40" width="80" height="80" rx="5" fill="#777f7c" stroke="#b8bdb9" strokeWidth="2" />
        <rect x="-35" y="-35" width="70" height="70" rx="3" fill="#545a56" stroke="#242927" />
        {[-27, 27].map(n =>
          [-27, 27].map(m => <circle key={n + '-' + m} cx={n} cy={m} fill="#d4d8d4" r="3" />),
        )}
        <rect x="-23" y="-23" width="46" height="46" rx="3" fill="#fff" transform="translate(-4 -4)" />
        <g className="ops-core" transform="translate(-4 -4)">
          {Array.from({ length: tiles }, (_, i) => {
            const cols = Math.min(tiles, 2),
              w = 40 / cols,
              h = 40 / (tiles / cols)
            return (
              <rect
                key={i}
                x={-19 + (i % cols) * w}
                y={-19 + Math.floor(i / cols) * h}
                width={w - 2}
                height={h - 2}
                rx="1.6"
                fill="currentColor"
              />
            )
          })}
        </g>
      </g>
    </Stage>
  )
}

export function Network({ active, progress, route }: { active: boolean; progress: number; route?: string }) {
  const heights = route === 'encoder' ? [4, 5, 3, 1] : route === 'moe' ? [3, 2, 6, 3] : [3, 5, 5, 3]
  const layers = heights.map((n, j) =>
    Array.from({ length: n }, (_, i) => ({ x: 18 + 32 * j, y: 47 + (i - (n - 1) / 2) * 13.5 })),
  )
  return (
    <Stage active={active}>
      {layers.map((layer, i) =>
        layer.map((a, j) =>
          layers[i + 1]?.map((b, k) => (
            <line
              key={i + '-' + j + '-' + k}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={(j + k + i) % 3 === 0 ? 'currentColor' : '#a8ada8'}
              strokeWidth={(j + k + i) % 3 === 0 ? 1.4 : 0.8}
              className={(j + k + i) % 3 === 0 ? 'ops-signal' : ''}
              style={{ animationDelay: i * 0.37 + 's' }}
              opacity=".75"
            />
          )),
        ),
      )}
      {layers.map((layer, i) =>
        layer.map((a, j) => (
          <g key={i + '-' + j} transform={`translate(${a.x} ${a.y})`}>
            <circle r="5.2" fill="white" stroke="#646a65" strokeWidth="1.3" />
            <circle
              className="ops-blink"
              style={{ animationDelay: -1.2 + i * 0.37 + 's' }}
              r="3"
              fill="currentColor"
            />
          </g>
        )),
      )}
      <rect x="16" y="89" width="100" height="4" rx="2" fill="#d9dcd7" />
      <rect x="16" y="89" width={100 * progress} height="4" rx="2" fill="currentColor" />
    </Stage>
  )
}

export function Endpoint({ active }: { active: boolean }) {
  return (
    <Stage active={active}>
      {shadow}
      <rect x="21" y="19" width="90" height="63" rx="8" fill="#343937" />
      <rect x="21" y="15" width="90" height="63" rx="7" fill="#fbfcfa" stroke="#878e88" strokeWidth="1.4" />
      {[0, 1, 2].map(i => (
        <circle key={i} cx={29 + 6 * i} cy="22" r="1.8" fill={i ? '#b6bbb7' : 'currentColor'} />
      ))}
      <rect x="25" y="28" width="82" height="46" rx="4" fill="#353a37" />
      <path d="M35 37l4 3-4 3M44 43h6" stroke="#f7f8f5" strokeWidth="2" />
      <g strokeWidth="3">
        <path d="M57 40h36" stroke="#d2d8d1" />
        <path
          d="M35 51h18m6 0h14m6 0h8M35 62h9m5 0h7m5 0h31"
          stroke="currentColor"
          pathLength="100"
          className="terminal-feed"
        />
      </g>
      <g transform="translate(102 70)">
        <circle r="13" fill="currentColor" stroke="white" strokeWidth="3" />
        <path d={active ? 'M-5 0l3 3 7-7' : 'M-4 0h8'} stroke="white" strokeWidth="2.5" />
      </g>
    </Stage>
  )
}

export function Audience({ active, served }: { active: boolean; served: number }) {
  return (
    <Stage active={active}>
      {Array.from({ length: 20 }, (_, i) => {
        const filled = active && i < Math.round(served * 20)
        return (
          <g key={i} transform={`translate(${26 + (i % 5) * 20} ${19 + Math.floor(i / 5) * 19})`}>
            <g
              fill={filled ? (i % 3 === 0 ? 'currentColor' : '#434a45') : '#c8cdc8'}
              className="person-enter"
              style={{ animationDelay: i * 0.026 + 's' }}
            >
              <circle cy="-2" r="3.8" />
              <path d="M-7 8Q-7 2.8 0 2.8Q7 2.8 7 8V9H-7Z" />
            </g>
          </g>
        )
      })}
    </Stage>
  )
}

export function Inspection({ active, load }: { active: boolean; load: number }) {
  return (
    <Stage active={active}>
      {shadow}
      {[0, 1].map(i => (
        <g key={i} transform={`translate(${28 + i * 7} ${18 - i * 8})`}>
          <path d="M0 0H46L58 12V70H0Z" fill={i ? '#fefefc' : '#acb2ad'} stroke="#8d938d" strokeWidth="1.5" />
          <path d="M46 0V12H58" fill="#dbdfd9" stroke="#999e98" />
        </g>
      ))}
      {[0, 1, 2, 3].map(i => (
        <g key={i} transform={'translate(46 ' + (28 + i * 13) + ')'}>
          <path d="M0 0l2 2 4-5" stroke={i * 25 >= load ? 'currentColor' : '#929791'} strokeWidth="2" />
          <path d="M12 0h19" stroke="#737a75" strokeWidth="3" />
        </g>
      ))}
      <g className="inspect-lens">
        <path d="M91 66L107 83" stroke="#3e4440" strokeWidth="7" />
        <circle cx="81" cy="56" r="16" fill="white" fillOpacity=".93" stroke="#444a45" strokeWidth="3.5" />
        <path d="M74 56l5 5 9-11" stroke="currentColor" strokeWidth="3.5" />
      </g>
    </Stage>
  )
}
