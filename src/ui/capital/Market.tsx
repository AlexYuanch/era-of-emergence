import { useState } from 'react'
import { POSITION_CAP, TRADE_FEE, type Stock, type Ticker } from '../../finance'
import { finance, outlook } from '../../game/business'
import { comma, moneyRound, pct, short } from '../../game/format'
import { tr } from '../../i18n'
import { shareCount } from '../../i18n/finance'
import { Prices } from './Prices'
import {
  Blocked,
  integerInput,
  Money,
  orderLabels,
  preview,
  Quantity,
  Row,
  Stats,
  useQuantity,
  type PageProps,
} from './shared'

function Ticket({ page, stock }: { page: PageProps; stock: Stock }) {
  const { game } = page
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const buy = side === 'buy'
  const [value, setValue] = useQuantity(game)
  const limit = buy ? stock.maxBuy : stock.shares
  const ended = game.status !== 'playing'
  const { next, reason, delta, submit } = preview(page, {
    type: side,
    id: stock.id,
    shares: integerInput(value),
  })
  const after = next && finance(next).stocks.find(s => s.id === stock.id)
  // 市值变动是成交金额，与引擎实际扣收的现金之差即为手续费（含最低费和取整）。
  const gross = after ? moneyRound(Math.abs(after.marketValue - stock.marketValue)) : 0
  const fee = moneyRound(buy ? -delta - gross : gross - delta)
  const unavailable =
    !limit && !ended
      ? buy
        ? tr('现金或仓位不足，当前无法再买入', 'Not enough cash or room under the position limit')
        : tr('没有可卖出的' + stock.name + '持仓', 'No ' + stock.name + ' shares to sell')
      : ''
  return (
    <section className="eoe-fin-ticket" aria-label={tr('证券委托', 'Trade order')}>
      <div className="eoe-fin-between">
        <h3>{stock.name}</h3>
        <span>
          ¥{stock.price.toFixed(2)} / {tr('股', 'share')}
        </span>
      </div>
      <div className="eoe-fin-switch">
        {(['buy', 'sell'] as const).map(id => (
          <button
            type="button"
            key={id}
            aria-pressed={side === id}
            onClick={() => {
              setSide(id)
              setValue('')
            }}
          >
            {orderLabels[id]}
          </button>
        ))}
      </div>
      <Quantity
        side={orderLabels[side]}
        value={value}
        setValue={setValue}
        unit="股"
        limit={limit}
        error={value && !unavailable ? reason : ''}
        disabled={ended}
      />
      {unavailable && <Blocked>{unavailable}</Blocked>}
      <Row label={tr('成交金额', 'Trade value')}>{next ? <Money value={gross} full /> : '—'}</Row>
      <Row label={tr('手续费 · ', 'Fee · ') + pct(TRADE_FEE, 2)}>
        {next ? <Money value={fee} full /> : '—'}
      </Row>
      {buy ? (
        <Row label={tr('买入后浮动盈亏', 'Unrealized P&L after buy')}>
          {after ? <Money value={after.pnl} full signed /> : '—'}
        </Row>
      ) : (
        <Row label={tr('本次实现盈亏', 'Realized P&L on sale')}>
          {next ? (
            <Money value={moneyRound(next.capital.realized - game.capital.realized)} full signed />
          ) : (
            '—'
          )}
        </Row>
      )}
      <Row label={buy ? tr('实际支出', 'Total cost') : tr('实际到账', 'Net proceeds')} strong>
        {next ? <Money value={delta} signed full /> : '—'}
      </Row>
      <Row label={next ? tr('成交后持仓', 'After trade') : tr('当前持仓', 'Current position')}>
        {shareCount(after?.shares ?? stock.shares)}
      </Row>
      <Row label={next ? tr('成交后现金', 'Cash after trade') : tr('当前现金', 'Current cash')}>
        <Money value={next?.cash ?? game.cash} full />
      </Row>
      {next && outlook(next).cashEnd < 0 && (
        <div className="eoe-fin-note">
          {tr(
            '成交后预计季末现金为负，请预留经营资金。',
            'This trade would leave you short of cash at quarter end. Keep a reserve for operating costs.',
          )}
        </div>
      )}
      <button
        className="eoe-fin-submit"
        type="button"
        disabled={!!reason || !limit}
        onClick={() => {
          if (submit()) setValue('')
        }}
      >
        {buy ? tr('确认买入', 'Buy ') : tr('确认卖出', 'Sell ')}
        {stock.name}
      </button>
    </section>
  )
}

export function Market(page: PageProps) {
  const { game, view } = page
  const [selected, setSelected] = useState<Ticker>(view.stocks[0].id)
  const stock = view.stocks.find(s => s.id === selected) ?? view.stocks[0]
  const floating = moneyRound(view.stocks.reduce((total, s) => total + s.pnl, 0))
  const cap = pct(POSITION_CAP)
  const fee = pct(TRADE_FEE, 2)
  const unrealized = tr('浮动盈亏', 'Unrealized P&L')
  return (
    <>
      <Stats
        cash={game.cash}
        items={[
          [tr('持仓总市值', 'Portfolio value'), <Money value={view.portfolio} />],
          [unrealized, <Money value={floating} signed />],
          [tr('已实现盈亏', 'Realized P&L'), <Money value={game.capital.realized} signed />],
        ]}
      />
      <div className="eoe-fin-columns">
        <section>
          <div
            className="eoe-fin-quotes"
            role="group"
            aria-label={tr('模拟证券行情', 'Simulated market quotes')}
          >
            {view.stocks.map(s => (
              <button
                type="button"
                key={s.id}
                aria-pressed={stock.id === s.id}
                onClick={() => setSelected(s.id)}
              >
                <b>{s.name}</b>
                <span>¥{s.price.toFixed(2)}</span>
                <small title={tr('较上季涨跌', 'Change since last quarter')}>
                  {s.prices.length === 1
                    ? tr('首季', 'First qtr')
                    : (s.change > 0 ? '+' : '') + pct(s.change, 2)}
                </small>
                {s.shares > 0 && (
                  <em title={shareCount(s.shares)}>
                    {short(s.shares, 1)} {tr('股', s.shares === 1 ? 'share' : 'shares')}
                  </em>
                )}
              </button>
            ))}
          </div>
          <Prices stock={stock} key={stock.id + '-' + game.turn} />
          <dl className="eoe-fin-position" aria-live="polite">
            <div>
              <dt>{tr('持有股数', 'Shares held')}</dt>
              <dd>{comma(stock.shares)}</dd>
            </div>
            <div>
              <dt>{tr('含费成本', 'Cost incl. fees')}</dt>
              <dd>
                <Money value={game.capital.basis[stock.id]} />
              </dd>
            </div>
            <div>
              <dt>{tr('持仓市值', 'Market value')}</dt>
              <dd>
                <Money value={stock.marketValue} />
              </dd>
            </div>
            <div>
              <dt>{unrealized}</dt>
              <dd>
                <Money value={stock.pnl} signed />
              </dd>
            </div>
          </dl>
          <p>
            {tr(
              `模拟行情按季更新。买入后总持仓不得超过净流动资金的 ${cap}，借款不增加额度。超限仍可卖出。买卖各收 ${fee} 手续费，最低 ¥1。限整股成交，不消耗行动点。`,
              `Simulated prices update quarterly. Purchases must keep total holdings within ${cap} of net liquid assets. Borrowing won’t raise this limit. You can still sell above it. Each trade costs ${fee} (minimum ¥1). Whole shares only. No AP cost.`,
            )}
          </p>
        </section>
        <Ticket key={stock.id} page={page} stock={stock} />
      </div>
    </>
  )
}
