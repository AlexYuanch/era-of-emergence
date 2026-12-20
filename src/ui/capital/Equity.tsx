import { useState } from 'react'
import { ArrowRight, Check, LockKeyhole } from 'lucide-react'
import type { Offer, OfferId } from '../../finance'
import { equityRequirement } from '../../finance/eligibility'
import { outlook } from '../../game/business'
import { comma, pct } from '../../game/format'
import { tr } from '../../i18n'
import { Blocked, exact, Money, preview, Row, Stats, type PageProps } from './shared'

function Valuation({ view, input, game }: PageProps) {
  const parts = [
    {
      label: tr('净资产', 'Net assets'),
      value: view.nav,
      note: (
        <>
          {tr('现金 + 持仓', 'Cash + holdings')} <Money value={view.portfolio} /> + {tr('设备', 'equipment')}{' '}
          <Money value={input.assets} /> − {tr('贷款', 'debt')} <Money value={game.capital.debt} />
        </>
      ),
    },
    {
      label: tr('经营价值', 'Business value'),
      value: view.business,
      note: (
        <>
          {tr('年化收入', 'ARR')} <Money value={input.arr} /> × {view.multiple}
        </>
      ),
    },
    {
      label: tr('技术与用户溢价', 'Tech & user premium'),
      value: view.premium,
      note: (
        <>
          {tr('能力', 'Capability')} {input.quality} · {tr('研究', 'Technologies')} {input.tech}
          {tr(' 项', '')} · {tr('用户', 'Users')} {comma(input.users)}
        </>
      ),
    },
  ]
  return (
    <section className="eoe-fin-valuation">
      <div className="eoe-fin-between">
        <h3>{tr('估值拆解', 'Valuation breakdown')}</h3>
        <span>
          {tr('市场系数', 'Market factor')} ×{view.sentiment}
        </span>
      </div>
      {view.nav >= 0 && view.value > 0 && (
        <div className="eoe-fin-bar" aria-hidden="true">
          {parts.map(p => (
            <i key={p.label} style={{ flexGrow: p.value }} />
          ))}
        </div>
      )}
      {parts.map(p => (
        <div key={p.label} className="eoe-fin-part">
          <span>{p.label}</span>
          <small>{p.note}</small>
          <b>
            <Money value={p.value} />
          </b>
        </div>
      ))}
      {view.nav < 0 && (
        <p>
          {tr(
            '净资产为负时会抵减估值，公司估值最低为零。',
            'Negative net assets reduce the valuation, which cannot fall below zero.',
          )}
        </p>
      )}
    </section>
  )
}

function Conditions({ offer, page }: { offer: Offer; page: PageProps }) {
  const { game, input } = page
  const ipo = offer.id === 'ipo'
  if (ipo)
    return (
      <details className="eoe-fin-conditions">
        <summary>{tr('IPO 上市条件与当前进度', 'IPO requirements and progress')}</summary>
        <Row label={tr('经营季度', 'Quarters in operation')}>
          {input.turn} / {tr('8 季', '8')}
        </Row>
        <Row label={tr('年化收入 (ARR)', 'Annualized revenue (ARR)')}>
          <Money value={input.arr} /> / {tr('¥5,000万', '¥50M')}
        </Row>
        <Row label={tr('模型能力', 'Model capability')}>{input.quality} / 50</Row>
        <Row label={tr('客户信任', 'Trust')}>{input.trust} / 65</Row>
        <Row label={tr('毛利率', 'Gross margin')}>{pct(game.margin, 2)} / 30%</Row>
        <p>
          {tr(
            '上市后只能公开增发，增发至少间隔 4 季。',
            'After the IPO, you can only raise equity through follow-on offerings, at least 4 quarters apart.',
          )}
        </p>
      </details>
    )
  const wait = game.capital.listed ? 4 : 2
  if (game.capital.lastTraction > 0)
    return (
      <p>
        {tr(
          `再融资至少间隔 ${wait} 季，经营指标需达上轮的 130%。指标只计年化收入、用户、研究和模型能力。`,
          `Wait at least ${wait} quarters and reach 130% of the previous round’s operating score. Only ARR, users, research and model capability count.`,
        )}
      </p>
    )
  return null
}

function offerLabel(offer: Offer) {
  return offer.id === 'ipo' ? tr('IPO 上市', 'IPO') : offer.name
}

export function Equity(page: PageProps) {
  const { game, view, open, forecast } = page
  const { founder, raised } = game.capital
  const [selection, setSelection] = useState<OfferId>(view.offers[0].id)
  const offer = view.offers.find(o => o.id === selection) ?? view.offers[0]
  const [review, setReview] = useState<{ game: typeof game; id: OfferId } | null>(null)
  const checked = review?.game === game && review.id === offer.id
  const { next, reason, points, submit } = preview(page, { type: 'raise', id: offer.id })
  const after = next && outlook(next)
  const ipo = offer.id === 'ipo'
  const action = ipo
    ? tr('确认 IPO 上市', 'Confirm IPO')
    : offer.id === 'follow'
      ? tr('确认公开增发', 'Confirm follow-on')
      : tr('确认私募融资', 'Confirm private round')
  const issuePreview = tr('发行预览', 'Offer preview')
  const preMoney = tr('投前估值', 'Pre-money valuation')
  const dilution = tr('稀释比例', 'Dilution')
  const proceeds = tr('净到账', 'Net proceeds')

  return (
    <>
      <Stats
        cash={game.cash}
        items={[
          [tr('公司估值', 'Valuation'), <Money value={view.value} />],
          [tr('创始人持股', 'Founder stake'), pct(founder, 2)],
          [tr('累计融资净额', 'Net funds raised'), <Money value={raised} />],
        ]}
      />
      <div className="eoe-fin-columns">
        <section>
          <div className="eoe-fin-between">
            <h3>{tr('融资报价', 'Funding offers')}</h3>
            <span>
              {game.capital.listed
                ? tr('已上市 · 仅可增发', 'Public · Follow-ons only')
                : tr('选择方案查看明细', 'Select an offer for details')}
            </span>
          </div>
          <div className="eoe-fin-offer eoe-fin-captions" aria-hidden="true">
            <span>{tr('方案', 'Offer')}</span>
            <span>{tr('投前估值', 'Pre-money')}</span>
            <span>{dilution}</span>
            <span>{proceeds}</span>
          </div>
          {view.offers.map(o => (
            <button
              type="button"
              key={o.id}
              aria-pressed={offer.id === o.id}
              aria-label={[
                offerLabel(o),
                preMoney + ' ' + exact(o.preMoney),
                dilution + ' ' + pct(o.dilution, 1),
                proceeds + ' ' + exact(o.net),
                o.reason,
              ].join(' ')}
              className="eoe-fin-offer"
              onClick={() => {
                setSelection(o.id)
                setReview(null)
              }}
            >
              <span>
                <i aria-hidden="true">{offer.id === o.id && <Check size={13} strokeWidth={3} />}</i>
                {offerLabel(o)}
                {o.reason && <LockKeyhole size={15} aria-label={tr('暂未解锁', 'Locked')} />}
              </span>
              <span>
                <Money value={o.preMoney} />
              </span>
              <span>{pct(o.dilution, 1)}</span>
              <span>
                <Money value={o.net} />
              </span>
            </button>
          ))}
          {reason && game.status === 'playing' && (
            <Blocked>
              {reason}
              {equityRequirement(game.capital, page.input, view.value).research && (
                <button className="eoe-fin-link" type="button" onClick={() => open('research')}>
                  {tr('前往研究', 'Open tech tree')} <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </Blocked>
          )}
          <Conditions offer={offer} page={page} />
        </section>
        <section className="eoe-fin-ticket" aria-label={issuePreview}>
          <div className="eoe-fin-between">
            <h3>{offer.name}</h3>
            <span>{issuePreview}</span>
          </div>
          <Row label={preMoney}>
            <Money value={offer.preMoney} full />
          </Row>
          <Row label={tr('募集总额', 'Gross proceeds')}>
            <Money value={offer.amount} full />
          </Row>
          <Row label={tr('发行费用', 'Offering fees')}>
            <Money value={-offer.fee} full />
          </Row>
          <Row label={tr('实际到账', 'Net proceeds')} strong>
            <Money value={offer.net} full />
          </Row>
          <div className="eoe-fin-ownership">
            <Row label={tr('创始人持股', 'Founder stake')}>
              {pct(founder, 2)} → {pct(offer.founderAfter, 2)}
            </Row>
            <div className="eoe-fin-bar" aria-hidden="true">
              <i style={{ flexGrow: offer.founderAfter }} />
              <i style={{ flexGrow: Math.max(0, 1 - offer.founderAfter - offer.dilution) }} />
              <i style={{ flexGrow: offer.dilution }} />
            </div>
            <div className="eoe-fin-legend">
              <span>{tr('创始人', 'Founder')}</span>
              <span>{tr('原投资者', 'Existing investors')}</span>
              <span>
                {tr('新股', 'New shares')} {pct(offer.dilution, 1)}
              </span>
            </div>
          </div>
          {next && after && (
            <>
              <Row label={tr('发行后现金', 'Cash after issue')}>
                <Money value={next.cash} full />
              </Row>
              <Row label={tr('预计季末现金', 'Est. quarter-end cash')}>
                <Money value={after.cashEnd} full />
              </Row>
              {ipo && (
                <p>
                  {tr('上市后每季办公费用增加 ', 'Going public adds ')}
                  <Money value={after.office - forecast.office} />
                  {tr('。', ' to quarterly office costs.')}
                </p>
              )}
            </>
          )}
          {!reason && (
            <label className="eoe-fin-confirm">
              <input
                type="checkbox"
                checked={checked}
                onChange={e => setReview(e.target.checked ? { game, id: offer.id } : null)}
              />
              {ipo
                ? tr('我已核对持股变化和上市费用', 'I’ve reviewed the dilution and listing costs.')
                : tr('我已核对到账金额和持股变化', 'I’ve reviewed the net proceeds and dilution.')}
            </label>
          )}
          <button
            className="eoe-fin-submit"
            type="button"
            disabled={!!reason || !checked}
            onClick={() => {
              if (checked && submit()) setReview(null)
            }}
          >
            {action} · {points} {tr('行动点', 'AP')}
          </button>
        </section>
        <Valuation {...page} />
      </div>
    </>
  )
}
