import { useState } from 'react'
import { ArrowRight, Check, Cpu, Database, RotateCcw, Zap } from 'lucide-react'
import { routingBoard, traceRoute } from '../../game/routing'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { outlook } from '../../game/business'
import { decimal, short } from '../../game/format'
import { Line, Link } from '../Elements'

const positions = [
  [24, 0],
  [48, 24],
  [24, 48],
  [0, 24],
]
export function Switchboard({ game: s, dispatch, open }: PanelProps) {
  const board = routingBoard(s.seed, s.turn)
  const blank = '0'.repeat(board.cells.length)
  const [draft, setDraft] = useState(blank)
  const turns = s.routing ?? draft
  const trace = traceRoute(board, turns)!
  const linked = !!s.routing
  const canPlay = !!s.fleet.count && !linked && s.status === 'playing'
  const spin = (index: number) => {
    if (!canPlay) return
    setDraft(prev => prev.slice(0, index) + ((Number(prev[index]) + 1) % 4) + prev.slice(index + 1))
  }
  const names = tr('上 右 下 左', 'up right down left').split(' ')
  const f = outlook(s)
  const preview = linked ? f : outlook({ ...s, routing: 'preview' })
  return (
    <div className="spread circuit-panel">
      <section className="stack">
        <div className="bar">
          <h3>{tr('接通数据链路', 'Connect the data path')}</h3>
          <button
            className="btn minor"
            onClick={() => setDraft(blank)}
            disabled={!canPlay || draft === blank}
          >
            <RotateCcw size={14} />
            {tr('复位', 'Reset')}
          </button>
        </div>
        <div className="rack-puzzle" data-linked={trace.solved}>
          <div className="rack-source">
            <Database />
            <ArrowRight size={16} />
          </div>
          <div className="rack-tiles" style={{ gridTemplateColumns: 'repeat(' + board.n + ',1fr)' }}>
            {trace.cells.map((mask, i) => {
              const active = trace.path.includes(i)
              const directions = positions.flatMap((_, d) => (mask & (1 << d) ? [names[d]] : []))
              const ends = positions.filter((_, d) => mask & (1 << d))
              return (
                <button
                  key={i}
                  disabled={!canPlay}
                  className={active ? 'connected' : ''}
                  aria-label={
                    tr('旋转线路 ', 'Rotate segment ') +
                    (i + 1) +
                    ' · ' +
                    directions.join(' / ') +
                    (active ? tr(' 已接通', ' connected') : '')
                  }
                  data-segment={i}
                  data-ports={mask}
                  onClick={() => spin(i)}
                >
                  <svg
                    key={mask}
                    className={draft !== blank && !linked ? 'turn-segment' : undefined}
                    viewBox="0 0 48 48"
                    aria-hidden
                  >
                    <path
                      d={'M' + ends[0].join(' ') + ' L24 24 L' + ends[1].join(' ')}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinejoin="round"
                    />
                    <circle cx="24" cy="24" r="4.4" fill="white" stroke="currentColor" strokeWidth="3" />
                  </svg>
                </button>
              )
            })}
          </div>
          <div className="rack-target">
            <ArrowRight size={16} />
            <Cpu />
          </div>
        </div>
      </section>
      <aside className="summary stack">
        <h3>
          {tr('机房调度', 'Network routing')}
          <small>
            {board.n} × {board.n}
          </small>
        </h3>
        <div className={'network-gain' + (trace.solved ? ' linked' : '')}>
          {linked ? <Check /> : <Zap />}
          <b>+12%</b>
          <span>{tr('本季训练与推理吞吐', 'Training and serving this quarter')}</span>
        </div>
        <p>
          {tr(
            '点按旋转，从左上磁盘接到右下芯片。只需一条通路。',
            'Tap to rotate. Connect the top-left disk to the bottom-right chip with one continuous path.',
          )}
        </p>
        <div>
          {f.training && (
            <Line label={tr('剩余独占天数', 'Days at full load')}>
              {decimal(f.training.days, 1)}
              {!linked ? ' → ' + decimal(preview.training!.days, 1) : ''}
            </Line>
          )}
          {f.m && (
            <Line label={tr('推理吞吐', 'Serving tokens/s')}>
              {short(f.servingTPS)}
              {!linked ? ' → ' + short(preview.servingTPS) : ''}
            </Line>
          )}
          {f.demand > 0 && (
            <Line label={tr('预计用户', 'Est. users')}>
              {short(f.users)}
              {!linked ? ' → ' + short(preview.users) : ''}
            </Line>
          )}
        </div>
        <div className="stack bottom tight">
          {!s.fleet.count ? (
            <Link onClick={() => open('fleet')}>{tr('先配置算力', 'Set up compute first')}</Link>
          ) : (
            <button
              data-testid="route-apply"
              className="btn accent-btn"
              disabled={!canPlay || !trace.solved}
              onClick={() => dispatch({ type: 'route', turns })}
            >
              {linked
                ? tr('本季已加速', 'Active this quarter')
                : trace.solved
                  ? tr('启用加速 · 0 行动点', 'Activate · 0 AP')
                  : tr('等待接通', 'Waiting for link')}
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
