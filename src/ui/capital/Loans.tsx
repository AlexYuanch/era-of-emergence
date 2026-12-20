import { useState } from 'react'
import { outlook } from '../../game/business'
import { pct } from '../../game/format'
import { tr } from '../../i18n'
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

export function Loans(page: PageProps) {
  const { game, view, forecast } = page
  const { debt, rate } = game.capital
  const [side, setSide] = useState<'draw' | 'repay'>('draw')
  const borrow = side === 'draw'
  const [value, setValue] = useQuantity(game)
  const limit = borrow ? view.available : Math.max(0, Math.floor(Math.min(game.cash, debt)))
  const ended = game.status !== 'playing'
  const { reason, next, submit } = preview(page, { type: side, amount: integerInput(value) })
  const after = next && outlook(next)
  const unavailable = ended
    ? tr('本局已结束', 'This game has ended')
    : !limit
      ? borrow
        ? tr('当前没有可用授信', 'No credit available')
        : debt
          ? tr('现金不足，暂时无法还款', 'Not enough cash to repay the loan')
          : tr('当前没有待还本金', 'No outstanding principal')
      : ''
  const cashEnd = tr('预计季末现金', 'Est. quarter-end cash')
  return (
    <>
      <Stats
        cash={game.cash}
        items={[
          [tr('授信总额', 'Credit limit'), <Money value={view.credit} />],
          [tr('可借额度', 'Available credit'), <Money value={view.available} />],
          [tr('未偿本金', 'Principal owed'), <Money value={debt} />],
        ]}
      />
      <div className="eoe-fin-columns">
        <section>
          <div className="eoe-fin-between">
            <h3>{tr('授信使用情况', 'Credit usage')}</h3>
            <span>
              {tr('已借', 'Drawn')} <Money value={debt} full /> / <Money value={view.credit} full />
            </span>
          </div>
          <div className="eoe-fin-bar" aria-hidden="true">
            <i style={{ flexGrow: debt }} />
            <i style={{ flexGrow: view.available }} />
          </div>
          <Row label={tr('新借款年利率', 'Annual rate on new loans')}>{pct(view.rate, 2)}</Row>
          <Row label={tr('在贷加权年利率', 'Weighted annual rate on debt')}>{debt ? pct(rate, 2) : '—'}</Row>
          <Row
            label={
              ended
                ? tr('按当前授信估算的季度利息', 'Est. quarterly interest at this limit')
                : tr('季末应付利息', 'Interest due at quarter end')
            }
            strong
          >
            <Money value={view.interest} full />
          </Row>
          {debt > view.credit && (
            <div className="eoe-fin-note">
              {tr('超出授信的 ', 'Interest includes an extra 8 percentage points per year on the ')}
              <Money value={debt - view.credit} full />
              {tr(' 加收 8 个百分点年息，已计入利息。', ' above your credit limit.')}
            </div>
          )}
          <p>
            {tr(
              '授信取决于设备残值、收入、毛利和信任。借款同时增加现金和负债，不会增加估值或证券额度。',
              'Credit depends on equipment resale value, revenue, gross margin and Trust. Borrowing increases cash and debt equally, leaving valuation and trading limits unchanged.',
            )}
          </p>
        </section>
        <section className="eoe-fin-ticket" aria-label={tr('贷款办理', 'Manage loans')}>
          <div className="eoe-fin-switch">
            {(['draw', 'repay'] as const).map(id => (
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
            unit="元"
            limit={limit}
            error={value && !unavailable ? reason : ''}
            disabled={ended}
          />
          {unavailable && !ended && <Blocked>{unavailable}</Blocked>}
          <Row
            label={
              next
                ? borrow
                  ? tr('借款后本金', 'Principal after loan')
                  : tr('还款后本金', 'Principal after repayment')
                : tr('当前本金', 'Current principal')
            }
          >
            <Money value={next?.capital.debt ?? debt} full />
          </Row>
          <Row label={tr('加权年利率', 'Weighted annual rate')}>
            {(next?.capital.debt ?? debt) ? pct(next?.capital.rate ?? rate, 2) : '—'}
          </Row>
          {!ended && (
            <Row label={tr('当季利息', 'Interest this quarter')}>
              <Money value={after?.interest ?? view.interest} full />
            </Row>
          )}
          <Row
            label={
              next
                ? borrow
                  ? tr('借款后现金', 'Cash after loan')
                  : tr('还款后现金', 'Cash after repayment')
                : tr('当前现金', 'Current cash')
            }
            strong
          >
            <Money value={next?.cash ?? game.cash} full />
          </Row>
          {!ended && (
            <Row label={cashEnd}>
              <Money value={(after ?? forecast).cashEnd} full />
            </Row>
          )}
          <button
            className="eoe-fin-submit"
            type="button"
            disabled={!!reason || !!unavailable}
            onClick={() => {
              if (submit()) setValue('')
            }}
          >
            {borrow ? tr('确认借款', 'Confirm loan') : tr('确认还款', 'Confirm repayment')}
          </button>
          <p>
            {tr(
              '季末按剩余本金计息，可随时部分或全部还款。借还款不消耗行动点。',
              'Interest is charged on the principal left at quarter end. Repay any amount up to the full balance at any time. Borrowing and repayment cost no AP.',
            )}
          </p>
        </section>
        {!ended && (
          <section className="eoe-fin-forecast">
            <div className="eoe-fin-between">
              <h3>{tr('本季现金预测', 'Quarterly cash forecast')}</h3>
              <span>{tr('按当前贷款计算', 'Based on current debt')}</span>
            </div>
            <Row label={tr('预计营收', 'Projected revenue')}>
              <Money value={forecast.income} signed />
            </Row>
            <Row label={tr('预计支出（含利息）', 'Expenses incl. interest')}>
              <Money value={-forecast.expenses} signed />
            </Row>
            <Row label={cashEnd} strong>
              <Money value={forecast.cashEnd} full />
            </Row>
          </section>
        )}
      </div>
    </>
  )
}
