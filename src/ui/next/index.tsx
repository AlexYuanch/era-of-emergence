import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { outlook, researchGain } from '../../game/business'
import { ages } from '../../game/ages'
import { deltaMoney, FINAL_TURN, pct, short, when, yuan } from '../../game/format'
import { Hint, KeyStat, Line, Link } from '../Elements'
import { ArrowRight } from 'lucide-react'

export default function Quarter({ game: s, dispatch, open, close }: PanelProps) {
  const f = outlook(s)
  const eraEnd = s.turn === ages[s.age.index].end
  const gap = f.cashEnd < 0
  return (
    <div className="workspace pad stack">
      <div className="bar">
        <h3>{tr('本季现金流', 'Quarterly cash flow')}</h3>
        <Link onClick={() => open('report')}>{tr('明细与预测', 'View breakdown')}</Link>
      </div>
      <div className="grid3">
        <KeyStat label={tr('服务收入', 'Service revenue')}>{yuan(f.income)}</KeyStat>
        <KeyStat label={tr('待付支出', 'Costs due')}>{yuan(f.expenses)}</KeyStat>
        <KeyStat label={tr('季末现金', 'Closing cash')}>
          <span className={gap ? 'accent' : ''}>{yuan(f.cashEnd)}</span>
        </KeyStat>
      </div>
      <hr />
      <div>
        <Line label={tr('结算净变动', 'Net change at settlement')}>{deltaMoney(f.net)}</Line>
        <Line label={tr('科研点', 'RP')}>
          {s.points} → {s.points + researchGain(s)}
        </Line>
        <Line label={tr('活跃用户', 'Active users')}>
          {short(s.users)} → {short(f.users)}
        </Line>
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
      {gap ? (
        <Hint warn>
          {tr('尚缺', 'Short by ')}
          {yuan(-f.cashEnd)}
          {tr(
            '，继续结算会破产。证券不会自动出售。',
            '. Ending the turn now will bankrupt the company. Your shares will not be sold automatically.',
          )}
          <br />
          <Link onClick={() => open('capital')}>{tr('处理资金缺口', 'Review financing')}</Link>
        </Hint>
      ) : s.turn === FINAL_TURN ? (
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
          {tr('还剩', 'You still have ')}
          {s.ap} {tr('个行动点，未用完的点数不会带入下季。', 'AP. Unspent points expire at quarter end.')}
          {s.ap > 0 && !s.fleet.count
            ? tr(
                ' 没有算力时，仍需支付办公与生活费用。',
                ' You still pay office and living expenses without a cluster.',
              )
            : ''}
        </Hint>
      ) : (
        <p>
          {tr(
            '已在本季支付的采购、研发及人员调整费用不会重复扣除。进入下季后无法直接撤销本季操作。',
            'Purchases, research and hiring are already paid. Ending the turn closes this quarter’s undo history.',
          )}
        </p>
      )}
      <div className="btn-row">
        <button className="btn secondary" onClick={close}>
          {tr('继续规划', 'Keep planning')}
        </button>
        <button
          className="btn accent-btn"
          data-testid="confirm-next"
          onClick={() => dispatch({ type: 'next' })}
        >
          {gap
            ? tr('确认破产结算', 'Declare bankruptcy')
            : s.turn === FINAL_TURN
              ? tr('查看最终成绩', 'View results')
              : tr('进入 ', 'Enter ') + when(s.turn + 1)}
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  )
}
