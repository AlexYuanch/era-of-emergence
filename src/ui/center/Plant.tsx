import { tr } from '../../i18n'
import { powerKW, storageGB, type facilityStats } from '../../game/facility'
import { pct } from '../../game/format'

/** Isometric elevations share the simulated rack load, power budget and disk occupancy. */
function Rack({ x, y, load }: { x: number; y: number; load: number }) {
  return (
    <g transform={'translate(' + x + ',' + y + ')'}>
      <path d="M0 56 42 35 79 55 36 77Z" fill="#dadbd5" />
      <path d="M3 -16 31 -30 69 -11 41 3Z" fill="#fff" stroke="#c1c4be" />
      <path d="M3 -16 41 3V70L3 51Z" fill="#d4d7d2" stroke="#bcbfb9" />
      <path d="M41 3 69 -11V56L41 70Z" fill="#a8ada8" stroke="#969c95" />
      <g transform="matrix(1 .5 0 1 6 -12)">
        {Array.from({ length: 7 }, (_, i) => (
          <g transform={'translate(0,' + i * 9 + ')'} key={i}>
            <rect width="32" height="7" fill={i < Math.ceil(load * 7) ? '#333638' : '#959993'} rx="1" />
            <rect x="3" y="2.4" width="16" height="2" fill="#6b706d" />
            <circle
              className={i < Math.ceil(load * 7) ? 'rack-led' : ''}
              cx="28.3"
              cy="3.5"
              r="1.55"
              fill={i < Math.ceil(load * 7) ? '#ff7143' : '#dcded7'}
              style={{ animationDelay: -i * 0.37 + 's' }}
            />
          </g>
        ))}
      </g>
      <g transform="matrix(1 -.5 0 1 45 7)" stroke="#858b86" strokeWidth="1.2">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={'M0 ' + i * 3 + 'h19'} />
        ))}
      </g>
    </g>
  )
}

export function Plant({
  stats: f,
  devices,
  load,
}: {
  stats: ReturnType<typeof facilityStats>
  devices: number
  load: number
}) {
  const racks = devices < 8 ? 1 : devices < 256 ? 2 : 3
  const disks = Math.min(5, 2 + Math.round(f.diskUsed * 3))
  return (
    <div className="plant-diagram">
      <svg viewBox="0 0 435 161" aria-hidden>
        <path d="M23 101 207 15 411 111 320 154 149 154Z" fill="#e9ebe6" stroke="#d8dbd4" />
        <path
          className="plant-fiber"
          d="M70 97 157 140 232 103 304 139 365 108"
          stroke="#ff6839"
          strokeWidth="2.8"
          fill="none"
        />
        <g transform="translate(74 100)">
          <ellipse rx="37" ry="16" fill="#d5d7d1" cy="3" />
          {Array.from({ length: disks }, (_, i) => (
            <g key={i} transform={'translate(0,' + -i * 11 + ')'}>
              <path d="M-31 -10a31 12 0 0 0 62 0V0a31 12 0 0 1-62 0Z" fill="#acb1ad" stroke="#989e97" />
              <ellipse rx="31" ry="12" cy="-10" fill="#fbfcfa" stroke="#c7cac5" />
              <circle cx="-10" cy="6" r="1.5" fill="#fc6536" />
            </g>
          ))}
          <ellipse rx="8" ry="3.6" cy={-disks * 11} fill="#c3c8c2" />
        </g>
        {Array.from({ length: racks }, (_, i) => (
          <Rack key={i} x={187 + ((racks - 1) / 2 - i) * 38} y={66 - (racks - 1 - i) * 17} load={load} />
        ))}
        <g transform="translate(363 87)">
          <path d="M-36 10 0 -8 36 10 0 28Z" fill="#c5c9c5" />
          <path d="M-34 -8 0 9V24L-34 7Z" fill="#c3c7c2" />
          <path d="M0 9 34 -8V7L0 24Z" fill="#a6aba6" />
          <path d="M-34 -8 0 -25 34 -8 0 9Z" stroke="#bbc0b9" fill="white" />
          <g transform="translate(0 -8) scale(1 .5)">
            <circle r="19" fill="#494e4b" />
            <g className="rack-fan">
              {[0, 90, 180, 270].map(a => (
                <path
                  key={a}
                  transform={'rotate(' + a + ')'}
                  d="M0 0 Q-9 -11 2 -17 Q14 -13 0 0Z"
                  fill="#b6bcb7"
                />
              ))}
            </g>
            <circle r="4.2" fill="#ff6b3e" />
          </g>
        </g>
      </svg>
      <div>
        <span>
          {tr('存储', 'Storage')}
          <b>{storageGB(f.gb)}</b>
        </span>
        <span>
          {tr('负载', 'Load')}
          <b>{pct(load, 1)}</b>
        </span>
        <span>
          {tr('本地功率', 'Local power')}
          <b>{powerKW(f.kw)}</b>
        </span>
      </div>
    </div>
  )
}
