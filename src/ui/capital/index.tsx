import { useState } from 'react'
import { ChartLine, ChartPie, Landmark } from 'lucide-react'
import { finance, financialInput, outlook } from '../../game/business'
import { when } from '../../game/format'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { Equity } from './Equity'
import { Loans } from './Loans'
import { Market } from './Market'
import './panel.css'

const pages = [
  {
    get label() {
      return tr('股权融资', 'Equity')
    },
    Icon: ChartPie,
    Screen: Equity,
  },
  {
    get label() {
      return tr('银行贷款', 'Loans')
    },
    Icon: Landmark,
    Screen: Loans,
  },
  {
    get label() {
      return tr('证券交易', 'Trading')
    },
    Icon: ChartLine,
    Screen: Market,
  },
]

export default function CapitalPanel({ game, dispatch, open }: PanelProps) {
  const [page, setPage] = useState(0)
  const { Screen } = pages[page]
  const playing = game.status === 'playing'
  return (
    <div className="eoe-fin-root">
      <div className="eoe-fin-nav" role="group" aria-label={tr('资本市场分区', 'Capital markets sections')}>
        {pages.map(({ label, Icon }, i) => (
          <button type="button" key={i} aria-pressed={i === page} onClick={() => setPage(i)}>
            <Icon size={17} aria-hidden="true" />
            {label}
          </button>
        ))}
        <span>
          {game.capital.listed ? tr('已上市', 'Public') : tr('未上市', 'Private')} ·{' '}
          {game.capital.lastRaise < 0
            ? tr('尚未引入投资者', 'No outside investors')
            : tr('上次股权融资 ', 'Last raise ') + when(game.capital.lastRaise)}
        </span>
      </div>
      {!playing && (
        <p className="eoe-fin-note" role="status">
          {tr('本局已结束，仅可查看记录。', 'Game over. Records are read-only.')}
        </p>
      )}
      <Screen
        game={game}
        dispatch={dispatch}
        open={open}
        view={finance(game)}
        input={financialInput(game)}
        forecast={outlook(game)}
      />
    </div>
  )
}
