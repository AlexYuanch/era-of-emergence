import { bit, indexes, type Board, type ExperimentId } from '../../game/experiments'
import { tr } from '../../i18n'
import { lessons } from './lessons'

const x = (i: number, n: number) => 32 + (i * 256) / (n - 1)
const point = (i: number, n: number, y: number, label: string, active = true) => (
  <g key={i} transform={'translate(' + x(i, n) + ' ' + y + ')'} data-active={active}>
    <rect x={-17} y={-12} width={34} height={24} rx={6} />
    <text y={4}>{label}</text>
  </g>
)
function wire(i: number, from: number, to: number, warn = false) {
  return (
    <path
      key={i}
      className="bench-link"
      data-warn={warn}
      d={'M' + from + ' 29 C' + from + ' 70 ' + to + ' 48 ' + to + ' 90'}
    />
  )
}

export function FeedbackGraph({ id, answer, board: b }: { id: ExperimentId; answer: number; board: Board }) {
  if (b.kind === 'grid') {
    const mask = id === 'transformer'
    const edges = indexes(answer, b.weights.length)
    const wrong = (i: number) => (mask ? i % b.columns > Math.floor(i / b.columns) : b.weights[i] < 0.5)
    const mistakes = edges.filter(wrong).length
    const missed = (mask ? 10 : b.rows.length) - (edges.length - mistakes)
    return (
      <div className="bench-feedback">
        <svg viewBox="0 0 320 120" aria-hidden>
          {edges.map(i => wire(i, x(Math.floor(i / b.columns), 4), x(i % b.columns, b.columns), wrong(i)))}
          {b.rows.map((v, i) => point(i, b.rows.length, 17, v))}
          {b.keys.map((v, i) => point(i, b.columns, 102, v))}
        </svg>
        <div>
          <span>
            {mask ? tr('偷看后文', 'Future leaks') : tr('错分', 'Misrouted')} <b>{mistakes}</b>
          </span>
          <span>
            {tr('漏连', 'Missing')} <b>{missed}</b>
          </span>
        </div>
      </div>
    )
  }
  if (b.kind === 'budget') {
    const labels = lessons()[id].knobs!
    return (
      <div className="bench-feedback">
        <div>
          <span>{tr('初始设置', 'Initial')}</span>
          <span>{tr('当前设置', 'Current')}</span>
        </div>
        {b.values[answer].map((v, i) => {
          const max = Math.max(...b.values.map(row => row[i]))
          return (
            <div key={i} className="bench-baseline">
              <small>{labels[i + 1]}</small>
              <div>
                <i style={{ width: (100 * b.values[0][i]) / max + '%' }} />
                <i style={{ width: (100 * v) / max + '%' }} />
              </div>
              <b>
                {b.values[0][i]} → {v}
                {b.units[i]}
              </b>
            </div>
          )
        })}
      </div>
    )
  }
  const pair = b.kind === 'pair'
  const chosen = indexes(answer, 6)
  const both = pair ? b.source : b.tiles.map(t => t.label)
  const target = pair ? b.draft : chosen.map(i => both[i])
  const cutoff = pair ? b.source.findIndex((v, i) => v !== b.draft[i]) : 6
  const at = (i: number) => (target.length === 1 ? 160 : x(i, target.length))
  return (
    <div className="bench-feedback">
      <svg viewBox="0 0 320 120" aria-hidden>
        {chosen.map((i, j) => wire(i, x(i, 6), at(pair ? i : j), i >= cutoff))}
        {both.map((v, i) => point(i, 6, 17, v))}
        {target.map((v, i) => (
          <g key={v} transform={'translate(' + at(i) + ' 102)'} data-active={!pair || bit(answer, i)}>
            <rect x={-17} y={-12} width={34} height={24} rx={6} />
            <text y={4}>{v}</text>
          </g>
        ))}
        {!target.length && <path d="M105 101 H215" stroke="#babfb7" strokeDasharray="4 5" />}
      </svg>
      <div>
        <span>
          {pair ? tr('已选前缀', 'Prefix selection') : tr('保留', 'Kept')} <b>{chosen.length} / 6</b>
        </span>
        {pair && (
          <span>
            {tr('越界', 'Past break')} <b>{chosen.filter(i => i >= cutoff).length}</b>
          </span>
        )}
        {id === 'deepseekmath' && (
          <span>
            {tr('组均值', 'Mean')} <b>5</b>
          </span>
        )}
      </div>
    </div>
  )
}
