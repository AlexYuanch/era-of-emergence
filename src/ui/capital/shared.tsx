import { useId, useState, type ReactNode } from 'react'
import { LockKeyhole } from 'lucide-react'
import { financeAction, type FinanceAction, type FinanceInput, type FinanceView } from '../../finance'
import { effort } from '../../game/engine'
import { comma, deltaMoney, moneyRound, yuan } from '../../game/format'
import { labels, tr } from '../../i18n'
import { exact, shareCount } from '../../i18n/finance'
import type { outlook } from '../../game/business'
import type { PanelProps } from '../contracts'

export type PageProps = Pick<PanelProps, 'game' | 'dispatch' | 'open'> & {
  input: FinanceInput
  view: FinanceView
  forecast: ReturnType<typeof outlook>
}

// 只合并引擎返回的本金、持仓和现金变动，供原有经营预测读取。实际成交统一走宿主。
export function preview({ game, input, dispatch }: PageProps, order: FinanceAction) {
  const action = { type: 'capital', order } as const
  const result = financeAction(game.capital, input, order)
  const points = effort(action)
  const reason =
    game.status !== 'playing'
      ? tr('本局已结束', 'This game has ended')
      : !result.ok
        ? result.message
        : game.ap < points
          ? tr('本季行动点不足', 'Not enough AP this quarter')
          : ''
  const next =
    result.ok && game.status === 'playing'
      ? {
          ...game,
          capital: result.capital,
          cash: moneyRound(game.cash + result.cashDelta),
        }
      : undefined
  return { next, points, reason, delta: result.cashDelta, submit: () => !reason && dispatch(action).ok }
}

// 宿主撤销或切换季度后，旧订单的数量不应自动带到新报价。
export function useQuantity(game: PageProps['game']) {
  const [draft, setDraft] = useState({ game, value: '' })
  const value = game === draft.game ? draft.value : ''
  return [value, (value: string) => setDraft({ game, value })] as const
}

export { exact }
export function Money({ value, signed, full }: { value: number; signed?: boolean; full?: boolean }) {
  const amount = (signed && value > 0 ? '+' : '') + exact(value)
  return (
    <span className="eoe-fin-money" title={amount}>
      {full ? amount : signed ? deltaMoney(value) : yuan(value)}
    </span>
  )
}

export function Stats({ cash, items }: { cash: number; items: [string, ReactNode][] }) {
  return (
    <dl className="eoe-fin-stats" aria-live="polite">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div>
        <dt>{tr('现金余额', 'Cash balance')}</dt>
        <dd>
          <Money value={cash} />
        </dd>
      </div>
    </dl>
  )
}

export function Row({
  label,
  children,
  strong,
}: {
  label: ReactNode
  children: ReactNode
  strong?: boolean
}) {
  return (
    <div className={'eoe-fin-row' + (strong ? ' eoe-fin-total' : '')}>
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}

export function Blocked({ children }: { children: ReactNode }) {
  return (
    <div className="eoe-fin-blocked" role="status">
      <LockKeyhole size={16} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export const orderLabels = labels(
  { draw: '借款', repay: '还款', buy: '买入', sell: '卖出' },
  { draw: 'Borrow', repay: 'Repay', buy: 'Buy', sell: 'Sell' },
)

type QuantityProps = {
  side: string
  unit: '元' | '股'
  limit: number
  value: string
  setValue: (s: string) => void
  disabled: boolean
  error: string
}

export function Quantity({ side, unit, limit, value, setValue, disabled, error }: QuantityProps) {
  const id = useId()
  const shares = unit === '股'
  const label = tr(
    side + (shares ? '股数' : '金额'),
    (shares ? 'Shares to ' : 'Amount to ') + side.toLowerCase(),
  )
  const maximum = tr(
    `最多${side} ${comma(limit)} ${unit}`,
    'Max ' + (shares ? shareCount(limit) : exact(limit)),
  )
  return (
    <div className="eoe-fin-quantity">
      <div className="eoe-fin-between">
        <label htmlFor={id}>{label}</label>
        <span id={id + '-limit'}>{maximum}</span>
      </div>
      <div className="eoe-fin-field">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          disabled={disabled || limit < 1}
          value={value}
          aria-invalid={!!error}
          aria-describedby={id + '-limit ' + id + '-error'}
          onChange={e => setValue(e.target.value.trim())}
        />
        <span>{tr(unit, shares ? (value === '1' ? 'share' : 'shares') : 'CNY')}</span>
      </div>
      <div className="eoe-fin-presets">
        {[0.25, 0.5, 1].map(part => {
          const size = Math.floor(limit * part)
          return (
            <button
              type="button"
              key={part}
              disabled={disabled || size < 1}
              onClick={() => setValue(String(size))}
            >
              {part === 1 ? tr('全部', 'Max') : part * 100 + '%'}
            </button>
          )
        })}
      </div>
      <div className="eoe-fin-error" id={id + '-error'} role="status">
        {error}
      </div>
    </div>
  )
}

// 只接受十进制整数字面量，数量与上限校验由 financeAction 负责。
export const integerInput = (value: string) => (/^\d+$/.test(value) ? Number(value) : NaN)
