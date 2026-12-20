import { Check, Minus } from 'lucide-react'
import { bit, type Board, type ExperimentId } from '../../game/experiments'
import { tr } from '../../i18n'
import { lessons } from './lessons'

type Props = { id: ExperimentId; board: Board; answer: number; change: (n: number) => void }

function Diagram({ id, count }: { id: ExperimentId; count: number }) {
  if (id === 'gqa')
    return (
      <svg viewBox="0 0 340 116" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => {
          const x = 30 + 40 * i
          const j = Math.floor((i * count) / 8)
          const dest = 10 + ((j + 0.5) * 320) / count
          return (
            <g key={i}>
              <path className="lab-path" d={'M' + x + ' 32 C' + x + ' 62 ' + dest + ' 52 ' + dest + ' 85'} />
              <rect x={x - 14} y={6} width="28" height="26" rx="5" fill="#303430" />
              <text x={x} y={23}>
                Q{i + 1}
              </text>
            </g>
          )
        })}
        {Array.from({ length: count }, (_, j) => {
          const x = 10 + ((j + 0.5) * 320) / count
          return (
            <g key={j}>
              <rect x={x - 18} y="83" width="36" height="26" rx="6" fill="#cf4219" />
              <text x={x} y="100">
                KV{j + 1}
              </text>
            </g>
          )
        })}
      </svg>
    )
  if (id === 'pagedattention')
    return (
      <div className="lab-pages">
        {[3, 5, 9].map((n, i) => (
          <div key={i}>
            <b>{n}</b>
            {Array.from({ length: Math.ceil(n / count) }, (_, p) => (
              <span key={p}>
                {Array.from({ length: count }, (_, c) => (
                  <i key={c} data-empty={p * count + c >= n} />
                ))}
              </span>
            ))}
          </div>
        ))}
      </div>
    )
  if (id === 'zero')
    return (
      <div className="lab-slices">
        {[0, 1, 2, 3].map(card => (
          <div key={card}>
            <b>GPU {card + 1}</b>
            {[12, 2, 2].map((size, j) => (
              <span key={j} style={{ width: size * (j < count ? 0.25 : 1) * 5 + '%' }}>
                {j === 0 ? (j < count ? 3 : 12) + ' GB' : ''}
              </span>
            ))}
          </div>
        ))}
      </div>
    )
  if (id === 'flashattention')
    return (
      <div className="lab-tiles">
        {['Q', 'K', 'V', 'O'].map(name => (
          <div key={name}>
            <b>{name}</b>
            {Array.from({ length: 16 }, (_, i) => (
              <i
                key={i}
                style={{ animationDelay: Math.floor(i / count) * 0.12 + 's' }}
                data-bright={Math.floor(i / count) % 2 === 0}
              />
            ))}
          </div>
        ))}
      </div>
    )
  return (
    <div className="lab-pipe">
      {[0, 1, 2, 3].map(layer => (
        <div key={layer}>
          <b>{layer + 1}</b>
          {Array.from({ length: count + 3 }, (_, i) => (
            <i key={i} data-idle={i < layer || i >= layer + count} style={{ animationDelay: i * 0.07 + 's' }}>
              {i >= layer && i < layer + count ? i - layer + 1 : ''}
            </i>
          ))}
        </div>
      ))}
    </div>
  )
}

export function Models({ id, board: b, answer, change }: Props) {
  const toggle = (i: number) => change(answer ^ (1 << i))
  if (b.kind === 'budget') {
    const [label, ...units] = lessons()[id].knobs!
    return (
      <div className="lab-budget">
        <div className="lab-graphic" key={answer}>
          <Diagram id={id} count={b.groups[answer]} />
        </div>
        <div className="lab-adjust">
          <strong>{label}</strong>
          <div>
            {b.options.map((v, i) => (
              <button key={v} data-arg={i} aria-pressed={answer === i} onClick={() => change(i)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <div className="lab-meters">
          {b.values[answer].map((v, i) => {
            const ok = v <= b.limits[i]
            const max = Math.max(...b.values.map(row => row[i]))
            return (
              <div key={i} data-ok={ok}>
                <small>
                  {units[i]} {ok ? <Check /> : <Minus />}
                </small>
                <strong>
                  {v}{' '}
                  <span>
                    ≤ {b.limits[i]} {b.units[i]}
                  </span>
                </strong>
                <div>
                  <span style={{ width: (100 * v) / max + '%' }} />
                  <i style={{ left: (100 * b.limits[i]) / max + '%' }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
  if (b.kind === 'grid') {
    const mask = id === 'transformer'
    return (
      <div
        className="lab-grid"
        style={{ gridTemplateColumns: '32px repeat(' + b.columns + ',minmax(0,1fr))' }}
      >
        <span />
        {b.keys.map(k => (
          <strong key={k}>{k}</strong>
        ))}
        {b.rows.map((row, i) => (
          <div className="lab-layer" key={row}>
            <strong>{row}</strong>
            {b.keys.map((k, j) => {
              const index = i * b.columns + j
              const on = bit(answer, index)
              return (
                <button
                  key={k}
                  data-arg={index}
                  aria-label={
                    row + ' → ' + k + (mask ? '' : ' · ' + Math.round(b.weights[index] * 100) + '%')
                  }
                  aria-pressed={on}
                  onClick={() => {
                    if (mask) toggle(index)
                    else change((answer & ~(7 << (i * 3))) | (1 << index))
                  }}
                >
                  {mask ? (
                    on ? (
                      <span className="lab-eye" />
                    ) : (
                      <Minus />
                    )
                  ) : (
                    Math.round(b.weights[index] * 100) + '%'
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    )
  }
  if (b.kind === 'pair') {
    const prompt = id === 'prompt-cache'
    return (
      <div className="lab-pair">
        <b>{prompt ? tr('上次请求', 'Cached') : tr('目标模型', 'Target model')}</b>
        <div>
          {b.source.map((v, i) => (
            <span key={i}>{v}</span>
          ))}
        </div>
        <div>
          {b.draft.map((_, i) => (
            <i key={i} data-on={bit(answer, i)}>
              ↓
            </i>
          ))}
        </div>
        <div>
          {b.draft.map((v, i) => (
            <button key={i} data-arg={i} aria-pressed={bit(answer, i)} onClick={() => toggle(i)}>
              {v}
            </button>
          ))}
        </div>
        <b>{prompt ? tr('新请求', 'New request') : tr('草稿模型', 'Draft model')}</b>
      </div>
    )
  }
  return (
    <div className="lab-choice">
      {b.target && (
        <b>
          {id === 'data-dedup' ? tr('测试集', 'Held out') + ' · ' : ''}
          {b.target}
        </b>
      )}
      <div>
        {b.tiles.map(({ label, value, tag }, i) => (
          <button key={i} data-arg={i} aria-pressed={bit(answer, i)} onClick={() => toggle(i)}>
            <small>
              {id === 'data-dedup' ? '#' + (i + 1) : label} {bit(answer, i) ? <Check /> : null}
            </small>
            {id === 'data-dedup' && (
              <span className="lab-print">
                {Array.from({ length: 9 }, (_, j) => (
                  <i key={j} data-dark={(value * 17 + (j * 3 + 1) ** 2) % 7 < 4} />
                ))}
              </span>
            )}
            <strong>{tag ?? value}</strong>
            {!tag && (
              <span className="lab-score">
                <i style={{ width: (100 * value) / (id === 'nsa' ? 50 : 10) + '%' }} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
