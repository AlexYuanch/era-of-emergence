import { MissionLink } from '../missions'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { outlook } from '../../game/business'
import { ages } from '../../game/ages'
import { comma, deltaMoney, exactYuan, FINAL_TURN, pct, short, when, yuan } from '../../game/format'
import { Hint, Line, Link } from '../Elements'
import { ArrowRight, ChevronDown, TriangleAlert } from 'lucide-react'
import './quarter.css'

function CashFlow({
  game: s,
  forecast: f,
}: {
  game: PanelProps['game']
  forecast: ReturnType<typeof outlook>
}) {
  const reward = f.medal?.cash ?? 0
  const maximum = Math.max(f.income, reward, f.expenses, 1)
  const costs = [
    [tr('工资与创始人生活费', 'Payroll and founder stipend'), f.wages],
    [tr('场地、管理和上市费用', 'Office, overhead and listing fees'), f.office],
    [
      s.fleet.cloud ? tr('云集群租金', 'Cloud rent') : tr('机房电费', 'Electricity'),
      f.compute - f.facility.rent,
    ],
    [tr('外租存储', 'Offsite storage'), f.facility.rent],
    [tr('服务交付与合规成本', 'Delivery and compliance'), f.delivery],
    [tr('贷款利息', 'Interest due'), f.interest],
  ] as const
  const drivers = [
    {
      name: tr('服务收入', 'Service revenue'),
      amount: f.income,
      detail: f.m ? (
        <Line label={tr('用户 × 人均收入', 'Users × revenue per user')}>
          {comma(f.users)} × {exactYuan(f.rate)}
        </Line>
      ) : (
        <p>{tr('尚无模型上线，本季没有服务收入。', 'No model is live, so there is no service revenue.')}</p>
      ),
    },
    ...(reward ? [{ name: tr('委托奖励', 'Contract reward'), amount: reward, detail: f.medal?.title }] : []),
    {
      name: tr('待付支出', 'Costs due'),
      amount: -f.expenses,
      detail: costs.map(([label, amount]) =>
        amount ? (
          <div className="cost-part" key={label}>
            <Line label={label}>{exactYuan(-amount)}</Line>
            <i aria-hidden style={{ width: pct(amount / f.expenses, 3) }} />
          </div>
        ) : null,
      ),
    },
  ]
  return (
    <div className="quarter-cash">
      <div className="balance-path" data-deficit={f.cashEnd < 0}>
        <div>
          <small>{tr('当前现金', 'Cash now')}</small>
          <strong title={exactYuan(s.cash)}>{yuan(s.cash)}</strong>
        </div>
        <div>
          <small>{tr('结算净变动', 'Net change')}</small>
          <strong title={exactYuan(f.settlement)}>{deltaMoney(f.settlement)}</strong>
        </div>
        <div>
          <small>{tr('季末现金', 'Closing cash')}</small>
          <strong title={exactYuan(f.cashEnd)}>{yuan(f.cashEnd)}</strong>
        </div>
      </div>
      {drivers.map(({ name, amount, detail }) => (
        <details key={name} className="cash-driver" data-outgo={amount < 0}>
          <summary>
            <span>{name}</span>
            <i aria-hidden>
              <b style={{ width: pct(Math.abs(amount) / maximum, 3) }} />
            </i>
            <strong title={exactYuan(amount)}>{deltaMoney(amount)}</strong>
            <ChevronDown size={14} aria-hidden />
          </summary>
          <div>{detail}</div>
        </details>
      ))}
    </div>
  )
}

export default function Quarter({ game: s, dispatch, open, close }: PanelProps) {
  const f = outlook(s)
  const eraEnd = s.turn === ages[s.age.index].end
  const gap = f.cashEnd < 0
  const pending = s.decision || (s.age.index > 0 && !s.age.charter)
  return (
    <div className="workspace pad stack quarter-preview">
      <div className="bar">
        <h3>{tr('本季现金流', 'Cash flow')}</h3>
        <Link onClick={() => open('report')}>{tr('明细与预测', 'Full report')}</Link>
      </div>
      <CashFlow game={s} forecast={f} />
      {gap && (
        <Hint warn>
          <strong>
            {tr('资金缺口 ', 'Cash shortfall ')}
            {exactYuan(-f.cashEnd)}
          </strong>
          {tr(
            '。继续结算会破产，证券不会自动出售。',
            '. Settling now means bankruptcy. Shares won’t sell automatically.',
          )}
          <br />
          <Link onClick={() => open('capital')}>{tr('处理资金缺口', 'Review financing')}</Link>
        </Hint>
      )}
      <div className="quarter-outcomes">
        <Line label={tr('科研点', 'RP')}>
          {s.points} → {s.points + f.pointGain}
        </Line>
        <Line label={tr('活跃用户', 'Active users')}>
          {short(s.users)} → {short(f.users)}
        </Line>
        {f.trustChange !== 0 && (
          <Line label={tr('信任', 'Trust')}>
            {s.trust} → {Math.max(0, Math.min(100, s.trust + f.trustChange))}
          </Line>
        )}
        {f.m && (
          <Line label={tr('在线需求满足率', 'Demand served')} tone={f.sla < 0.9 ? 'warn' : ''}>
            {pct(f.sla, 1)}
          </Line>
        )}
        {s.job && f.training ? (
          <Line label={s.job.model.name}>
            {pct(s.job.progress, 1)} → {pct(s.job.progress + f.training.delta, 1)}
            {f.training.left === 1 ? tr(' · 即将入库', ' · Ready at quarter end') : ''}
          </Line>
        ) : (
          s.live === null && (
            <Line label={tr('模型状态', 'Model status')}>
              {s.models.length ? tr('待发布', 'Unreleased') : tr('尚未启动训练', 'No active job')}
            </Line>
          )
        )}
        {s.project && (
          <Line label={tr('里程碑工程', 'Milestone project')}>
            {s.project.remaining === 1
              ? tr('本季完工', 'Completes this quarter')
              : tr('还需 ', '') + (s.project.remaining - 1) + tr(' 季', ' q')}
          </Line>
        )}
      </div>
      <MissionLink game={s} open={open} />
      {pending ? (
        <Hint>{tr('需先处理当季事件或选择时代方针。', 'Resolve pending decisions before settling.')}</Hint>
      ) : gap ? null : s.turn === FINAL_TURN ? (
        <Hint warn>
          {tr(
            '这是最后一季。结算后将按最终估值、完成的项目和现金余额判定结局。',
            'Final quarter. The outcome depends on your closing cash, valuation and completed projects.',
          )}
        </Hint>
      ) : eraEnd ? (
        <Hint>
          {tr('即将进入', 'Next age · ')}
          {ages[s.age.index + 1].name}
          {tr('。本时代已完成', '. You’ve reached ')}
          {s.age.goals.length}{' '}
          {tr('项目标，成绩会在结算后更新。', ' goals this age. The final count updates after settlement.')}
        </Hint>
      ) : s.ap > 0 ? (
        <Hint>
          <strong>{tr(`剩余 ${s.ap} 个行动点`, `${s.ap} AP left`)}</strong>
          {tr('不会带入下季。', '. Unspent points expire at quarter end.')}
          {!s.fleet.count
            ? tr(
                '暂无算力，仍需支付办公与生活费用。',
                ' Office and living costs still apply without a cluster.',
              )
            : ''}
        </Hint>
      ) : (
        <p>
          {tr(
            '已付款项已扣除。结算后不能撤销。',
            'Already-paid costs are excluded. Settlement closes undo history.',
          )}
        </p>
      )}
      <div className="btn-row quarter-footer">
        <button className="btn secondary" onClick={close}>
          {tr('继续规划', 'Keep planning')}
        </button>
        <button
          className={gap && !pending ? 'btn confirm-deficit' : 'btn accent-btn'}
          data-testid="confirm-next"
          onClick={() => (pending ? open('decision') : dispatch({ type: 'next' }))}
        >
          {gap && !pending && <TriangleAlert size={16} />}
          {pending
            ? tr('待决事项', 'Decisions')
            : gap
              ? tr('确认破产结算', 'Declare bankruptcy')
              : s.turn === FINAL_TURN
                ? tr('查看最终成绩', 'View results')
                : tr('进入 ', 'Enter ') + when(s.turn + 1)}
          {(!gap || pending) && <ArrowRight size={17} />}
        </button>
      </div>
    </div>
  )
}
