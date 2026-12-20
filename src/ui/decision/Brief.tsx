import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  UsersRound,
  Landmark,
  ChartNoAxesCombined,
  Award,
} from 'lucide-react'
import type { Game } from '../../game/types'
import { short, deltaMoney, when, yuan } from '../../game/format'
import { tr } from '../../i18n'
import { Link } from '../Elements'

function MiniTrend({ values, compare }: { values: number[]; compare: boolean }) {
  const lo = Math.min(...values, 0),
    hi = Math.max(...values, 0)
  const point = (n: number) => (hi === lo ? 12 : 20 - (16 * (n - lo)) / (hi - lo))
  const coords = values.map((n, i) => [(i * 94) / (values.length - 1) + 3, point(n)])
  const points = coords.map(c => c.join(',')).join(' ')
  const [px, py] = coords.at(-2)!
  const end = coords.at(-1)![1]
  return (
    <svg viewBox="0 0 100 24" className="mini-trend" aria-hidden>
      <path d={'M3 ' + point(0) + ' H97'} stroke="#d6d8d3" strokeDasharray="2 3" />
      <polygon points={`3,${point(0)} ${points} 97,${point(0)}`} fill="currentColor" opacity=".08" />
      <polyline
        points={points}
        opacity={compare ? 0.28 : 1}
        fill="none"
        stroke="currentColor"
        pathLength={100}
        strokeLinejoin="round"
        strokeWidth={1.7}
      />
      {compare && (
        <>
          <path d={`M${px} ${py} L97 ${end}`} stroke="currentColor" strokeWidth={2.3} />
          <circle cx={px} cy={py} r={2} fill="white" stroke="currentColor" strokeWidth={1.5} />
        </>
      )}
      <circle cx={97} cy={end} r="2.5" fill="currentColor" />
    </svg>
  )
}
export function Brief({ game: s, details }: { game: Game; details: () => void }) {
  const [compare, setCompare] = useState(false)
  const recent = s.ledger.slice(-8)
  const result = recent.at(-1)!
  const prev = recent.at(-2)
  const metrics = [
    ['income', Landmark, tr('营收', 'Revenue'), yuan(result.income)],
    ['profit', ChartNoAxesCombined, tr('盈亏', 'Profit'), deltaMoney(result.profit)],
    ['users', UsersRound, tr('活跃用户', 'Users'), short(result.users)],
  ] as const
  return (
    <div className="brief">
      <div className="bar result-heading">
        <strong>
          {when(result.turn)} {tr('已结算', 'results')}
        </strong>
        {prev && (
          <button
            className="result-compare"
            aria-pressed={compare}
            title={tr('对比 ', 'Compare with ') + when(prev.turn)}
            onClick={() => setCompare(v => !v)}
          >
            {tr('较上季', 'vs prior')}
          </button>
        )}
        <Link onClick={details}>{tr('明细', 'Details')}</Link>
      </div>
      <div className="grid3 result-metrics" aria-live="polite">
        {metrics.map(([key, Icon, name, value]) => {
          const delta = prev ? result[key] - prev[key] : 0
          const difference = key === 'users' ? (delta > 0 ? '+' : '') + short(delta) : deltaMoney(delta)
          const series = recent.map(q => q[key])
          return (
            <div key={key} data-metric={key}>
              <small>
                <Icon size={14} /> {name}
              </small>
              <div>
                <strong key={String(compare)}>{compare ? difference : value}</strong>
                {delta > 0 ? <ArrowUpRight size={14} /> : delta < 0 ? <ArrowDownRight size={14} /> : null}
              </div>
              {series.length > 1 && <MiniTrend values={series} compare={compare} />}
            </div>
          )
        })}
      </div>
      {result.notes.map(n => (
        <div className="brief-note" key={n}>
          {result.medal && n.startsWith(result.medal.title) ? <Award size={16} /> : <Check size={15} />}
          {n}
        </div>
      ))}
      {s.live !== null && !s.decision && !result.notes.length && <p>{result.feedback}</p>}
    </div>
  )
}
