import { useState, type PointerEvent } from 'react'
import type { Stock } from '../../finance'
import { when } from '../../game/format'
import { tr } from '../../i18n'

export function Prices({ stock }: { stock: Stock }) {
  const { prices, name } = stock
  const [cursor, setCursor] = useState<number>()
  const last = prices.length - 1
  const index = cursor ?? last
  const high = Math.max(...prices)
  const low = Math.min(...prices)
  const x = (i: number) => (last ? (i / last) * 100 : 0)
  const y = (price: number) => (high === low ? 50 : ((high - price) / (high - low)) * 100)
  const ticks = high === low ? [high] : high - low < 0.02 ? [high, low] : [high, (high + low) / 2, low]

  function track(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const offset = Math.round((last * (event.clientX - rect.left)) / rect.width)
    setCursor(Math.max(0, Math.min(last, offset)))
  }

  return (
    <figure className="eoe-fin-chart">
      <figcaption className="eoe-fin-between">
        <h3>
          {name}
          {tr('走势', ' price history')}
        </h3>
        <span>
          {when(index)}　<b>¥{prices[index].toFixed(2)}</b>
        </span>
      </figcaption>
      <div
        className="eoe-fin-plot"
        role={last ? 'slider' : 'img'}
        tabIndex={last ? 0 : undefined}
        aria-label={
          last
            ? name +
              tr(
                '季度价格，左右方向键查看',
                ' quarterly prices. Use the left and right arrow keys to explore.',
              )
            : name + tr('首季价格 ' + prices[0] + ' 元', ' first-quarter price ¥' + prices[0].toFixed(2))
        }
        aria-valuemin={last ? 0 : undefined}
        aria-valuemax={last || undefined}
        aria-valuenow={last ? index : undefined}
        aria-valuetext={
          last ? when(index) + ' ' + tr(prices[index] + ' 元', '¥' + prices[index].toFixed(2)) : undefined
        }
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={e => {
          if (e.pointerType === 'mouse') setCursor(undefined)
        }}
        onBlur={() => setCursor(undefined)}
        onKeyDown={e => {
          if (!last) return
          const key = e.key
          if (key === 'Home') setCursor(0)
          else if (key === 'End') setCursor(last)
          else if (key === 'ArrowRight' || key === 'ArrowUp') setCursor(Math.min(index + 1, last))
          else if (key === 'ArrowLeft' || key === 'ArrowDown') setCursor(Math.max(0, index - 1))
          else return
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {ticks.map(t => (
          <div key={t} className="eoe-fin-gridline" style={{ top: y(t) + '%' }}>
            <span>{t.toFixed(2)}</span>
          </div>
        ))}
        {last ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              points={prices.map((p, i) => x(i) + ',' + y(p)).join(' ')}
            />
          </svg>
        ) : (
          <span className="eoe-fin-first">
            {tr('首季报价，下季起显示走势', 'Price trend starts next quarter')}
          </span>
        )}
        {cursor !== undefined && last > 0 && <i className="eoe-fin-cross" style={{ left: x(index) + '%' }} />}
        <i className="eoe-fin-dot" style={{ left: x(index) + '%', top: y(prices[index]) + '%' }} />
      </div>
      <div className="eoe-fin-axis" aria-hidden="true">
        <span>{when(0)}</span>
        {last >= 4 && (
          <span style={{ left: x(Math.floor(last / 2)) + '%' }}>{when(Math.floor(last / 2))}</span>
        )}
        {last > 0 && <span>{when(last)}</span>}
      </div>
    </figure>
  )
}
