import { tr } from '../../i18n'
import { useState } from 'react'
import { finance, outlook } from '../../game/business'
import { deltaMoney, pct, short, when, yuan } from '../../game/format'
import { Hint, KeyStat, Line, Link, Tabs } from '../Elements'
import type { PanelProps } from '../contracts'
import { Records } from '../Records'

export default function Report({ game: s, open }: PanelProps) {
  const finished = s.status !== 'playing'
  const [tab, setTab] = useState<'cash' | 'chart'>(finished ? 'chart' : 'cash')
  const f = outlook(s)
  const v = finance(s)
  return (
    <div className="workspace">
      {!finished && (
        <Tabs
          label={tr('经营报表', 'Reports')}
          value={tab}
          onChange={setTab}
          options={[
            ['cash', tr('本季预测', 'Forecast')],
            ['chart', tr('季度回顾', 'Quarterly history')],
          ]}
        />
      )}
      {tab === 'chart' ? (
        <Records game={s} />
      ) : (
        <div className="spread">
          <section className="stack">
            <h3>
              {when(s.turn)} {tr('· 现金流', ' · Cash flow')}
              <Link onClick={() => open('capital')}>{tr('资本市场', 'Capital markets')}</Link>
            </h3>
            <div className="grid2">
              <KeyStat label={tr('可用现金', 'Cash on hand')}>{yuan(s.cash)}</KeyStat>
              <KeyStat
                label={tr('季末预测', 'Closing cash')}
                sub={
                  f.net < 0
                    ? tr('按本季净流出可支撑 ', 'Runway at current burn · ') +
                      Math.floor(s.cash / -f.net) +
                      tr(' 个完整季度', ' full quarters')
                    : tr('本季结算净流入', 'Positive cash flow')
                }
              >
                <span className={f.cashEnd < 0 ? 'accent' : ''}>{yuan(f.cashEnd)}</span>
              </KeyStat>
            </div>
            <div>
              <Line label={tr('季初余额', 'Opening balance')}>{yuan(s.cashStart)}</Line>
              <Line label={tr('设备、证券及融资净流动', 'Hardware, trades and financing')}>
                {deltaMoney(s.cash - s.cashStart + s.investment - s.otherIncome)}
              </Line>
              {s.otherIncome > 0 && (
                <Line label={tr('一次性合同收入', 'One-off contracts')}>{deltaMoney(s.otherIncome)}</Line>
              )}
              <Line label={tr('已支付的一次性投入', 'One-off costs paid')}>{deltaMoney(-s.investment)}</Line>
            </div>
            <hr />
            <div>
              <Line label={tr('本季度服务收入', 'Service revenue')}>{deltaMoney(f.income)}</Line>
              <Line label={tr('工资与创始人生活费', 'Payroll and founder stipend')}>
                {deltaMoney(-f.wages)}
              </Line>
              <Line label={tr('场地、管理和上市费用', 'Office, overhead and listing fees')}>
                {deltaMoney(-f.office)}
              </Line>
              <Line label={s.fleet.cloud ? tr('云集群租金', 'Cloud rent') : tr('机房电费', 'Electricity')}>
                {deltaMoney(f.facility.rent - f.compute)}
              </Line>
              {f.facility.rent > 0 && (
                <Line label={tr('外租存储', 'Offsite storage')}>{deltaMoney(-f.facility.rent)}</Line>
              )}
              <Line label={tr('服务交付与合规成本', 'Delivery and compliance')}>
                {deltaMoney(-f.delivery)}
              </Line>
              <Line label={tr('贷款利息', 'Interest due')}>{deltaMoney(-f.interest)}</Line>
              {!!f.medal?.cash && (
                <Line label={tr('限时委托奖金', 'Contract reward')}>{deltaMoney(f.medal.cash)}</Line>
              )}
              <Line
                label={tr('结算净变动', 'Net change at settlement')}
                tone={f.settlement < 0 ? 'warn' : 'total'}
              >
                {deltaMoney(f.settlement)}
              </Line>
            </div>
            <p>
              {tr(
                '净变动只包含结算时收付的款项。模型语料、招聘、项目和经营活动在操作时入账，计算盈利季数时也会计入。',
                'Net change includes only settlement flows. Data, hiring, projects and events enter the books immediately and count toward quarterly profit.',
              )}
            </p>
            {f.cashEnd < 0 && (
              <Hint warn>
                {tr(
                  '本季可能破产。可减租、出售证券、申请贷款或股权融资。',
                  'Bankruptcy risk. Rent less compute, sell shares, borrow or raise equity.',
                )}
              </Hint>
            )}
          </section>
          <aside className="summary stack">
            <h3>
              {tr('经营指标', 'Operating metrics')}
              <Link onClick={() => open('product')}>{tr('产品中心', 'Products')}</Link>
            </h3>
            <div className="grid2">
              <KeyStat label={tr('上季年化收入', 'Last quarter ARR')}>{yuan(s.income * 4)}</KeyStat>
              <KeyStat label={tr('本季预估毛利率', 'Est. gross margin')}>{pct(f.margin, 1)}</KeyStat>
            </div>
            <div>
              <Line label={tr('全行业可触达用户', 'Addressable users')}>{short(f.market)}</Line>
              <Line label={tr('意向用户', 'Demand')}>{short(f.demand)}</Line>
              <Line label={tr('预计活跃', 'Est. active users')}>{short(f.users)}</Line>
              <Line label={tr('预计服务满足率', 'Est. demand served')}>{pct(f.sla, 1)}</Line>
              <Line label={tr('集群综合占用', 'Cluster load')}>{pct(f.utilization, 1)}</Line>
              <Line label={tr('本季科研产出', 'Research output')}>+{f.pointGain}</Line>
              <Line label={tr('信任变化', 'Trust')}>
                {s.trust} → {Math.max(0, Math.min(s.trust + f.trustChange, 100))}
              </Line>
              <Line label={tr('未偿借款', 'Outstanding debt')}>{yuan(s.capital.debt)}</Line>
              <Line label={tr('证券持仓市值', 'Portfolio value')}>{yuan(v.portfolio)}</Line>
              <Line label={tr('累计盈利', 'Profitable quarters')}>
                {s.profitable} {tr('季', 'q')}
              </Line>
            </div>
            <hr />
            <h4>{tr('本季已做决策', 'This quarter’s actions')}</h4>
            {s.log.length ? (
              s.log.map((x, i) => (
                <p key={i} className="log-row">
                  {x}
                </p>
              ))
            ) : (
              <p>{tr('本季还没有执行操作。', 'No actions taken yet.')}</p>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
