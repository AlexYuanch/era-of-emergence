import { tr } from '../../i18n'
import { useState } from 'react'
import { Pencil, Check } from 'lucide-react'
import { finance, maxTeam, outlook, payTeam, recruitCost, researchGain, wage } from '../../game/business'
import { comma, focuses, pct, short, yuan } from '../../game/format'
import type { PanelProps } from '../contracts'
import { Command, Hint, KeyStat, Line, Link, NumberBox, Segmented } from '../Elements'
import { ages, charters } from '../../game/ages'

export default function Staff({ game: s, dispatch, open }: PanelProps) {
  const [name, setName] = useState(s.name)
  const [edit, setEdit] = useState(false)
  const [team, setTeam] = useState(s.team)
  const q = finance(s)
  const valid = Number.isSafeInteger(team) && team >= 1 && team <= maxTeam(s)
  const cost = valid ? recruitCost(s, team) : 0
  const forecast = {
    ...s,
    cash: s.cash - cost,
    trust: valid && team < s.team ? Math.max(0, s.trust - 3) : s.trust,
    team: valid ? team : s.team,
  }
  const f = outlook(forecast)
  const locked = s.flags.includes('staff')
    ? tr('本季已调整人数', 'Staffing already changed this quarter')
    : !valid
      ? tr('新规模应在 1 至 ', 'Team size must be between 1 and ') + comma(maxTeam(s)) + tr(' 人之间', '')
      : team === s.team
        ? tr('请输入期望的团队总人数', 'Enter a new team size')
        : cost > s.cash
          ? tr('调整费用超出现金余额', 'Insufficient cash for staffing changes')
          : ''
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack loose">
          <div className="bar wrap">
            {edit ? (
              <div className="row">
                <label className="field">
                  <input
                    aria-label={tr('公司名称', 'Company name')}
                    maxLength={10}
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </label>
                <button
                  className="btn secondary"
                  onClick={() => {
                    if (dispatch({ type: 'rename', name }).ok) setEdit(false)
                  }}
                >
                  <Check size={15} />
                  {tr('确定', 'Apply')}
                </button>
              </div>
            ) : (
              <h2>
                {s.name}{' '}
                <button
                  className="icon-btn"
                  aria-label={tr('修改公司名称', 'Rename company')}
                  onClick={() => setEdit(true)}
                >
                  <Pencil size={16} />
                </button>
              </h2>
            )}
            <span className="tag">
              {s.capital.listed
                ? tr('已上市', 'Public')
                : s.capital.round
                  ? tr('已融资 ', 'Round ') + s.capital.round + tr(' 轮', ' ')
                  : tr('创始团队', 'Bootstrapped')}
            </span>
          </div>
          <div className="grid2">
            <KeyStat
              label={tr('公司估值', 'Valuation')}
              sub={tr('创始人持股 ', 'Founder stake ') + pct(s.capital.founder, 1)}
            >
              {yuan(q.value)}
            </KeyStat>
            <KeyStat label={tr('团队人数', 'Team size')} sub={tr('包含创始人', 'Including you')}>
              {comma(s.team)}
            </KeyStat>
          </div>
          <div>
            <Line label={tr('当前时代', 'Current age')}>{ages[s.age.index].name}</Line>
            <Line label={tr('时代方针', 'Age policy')}>
              {s.age.charter
                ? charters[s.age.charter].name
                : s.age.index > 0
                  ? tr('待选择', 'Choose a policy')
                  : tr('自主创业', 'Independent')}
            </Line>
            <Line label={tr('创始人持股价值', 'Founder equity value')}>
              {yuan(q.value * s.capital.founder)}
            </Line>
            <Line label={tr('累计股权融资', 'Total equity raised')}>{yuan(s.capital.raised)}</Line>
          </div>
          <hr />
          <div className="stack tight">
            <h3>
              {tr('工作重心', 'Team focus')}
              <small>{tr('即时生效 · 不消耗行动点', 'Immediate · No AP cost')}</small>
            </h3>
            <Segmented
              value={s.focus}
              label={tr('工作重心', 'Team focus')}
              options={(['research', 'systems', 'sales'] as const).map(x => [x, focuses[x]])}
              disabled={s.status !== 'playing'}
              onChange={focus => dispatch({ type: 'focus', focus })}
            />
            <p>
              {
                {
                  research: tr(
                    '科研点产出增加 25%。适合提前解锁关键技术。',
                    'Gain 25% more RP to research breakthroughs early.',
                  ),
                  systems: tr(
                    '训练进度加快 30%，可用推理吞吐提升 20%。适合模型冲刺与流量高峰。',
                    'Train 30% faster and serve 20% more tokens. Useful for tight deadlines or peak demand.',
                  ),
                  sales: tr(
                    '本季新用户需求增加 32%。适合容量充裕时抢占市场。',
                    'Increase new demand by 32%. Make sure your cluster can keep up.',
                  ),
                }[s.focus]
              }
            </p>
          </div>
          <div className="bar bottom">
            <Link onClick={() => open('capital')}>{tr('资本市场', 'Capital markets')}</Link>
            <Link onClick={() => open('race')}>{tr('时代目标与胜利', 'Goals and victories')}</Link>
          </div>
        </section>
        <aside className="summary stack">
          <h3>
            {tr('招聘与缩编', 'Staffing')}
            <small>{tr('每季限一次', 'Once per quarter')}</small>
          </h3>
          <NumberBox
            label={tr('调整后总人数', 'Target team size')}
            value={team}
            onChange={setTeam}
            unit={tr('人', team === 1 ? 'person' : 'people')}
            max={maxTeam(s)}
            min={1}
            testid="team"
          />
          <div className="row-left">
            {[...new Set([1, s.team + 1, Math.ceil(s.team * 1.5), maxTeam(s)])]
              .filter(n => n <= maxTeam(s))
              .map(n => (
                <button className="btn minor" key={n} onClick={() => setTeam(n)}>
                  {comma(n)} {tr('人', n === 1 ? 'person' : 'people')}
                </button>
              ))}
          </div>
          <div>
            <Line label={tr('员工季薪', 'Quarterly salary per hire')}>{yuan(wage(s))}</Line>
            <Line label={tr('创始人生活费 / 季', 'Founder stipend / quarter')}>¥12,000</Line>
            <Line label={tr('调整费用 · 即付', 'Staffing fee · due now')}>{valid ? yuan(cost) : '—'}</Line>
            <Line label={tr('调整后季度薪酬', 'New quarterly payroll')}>
              {valid ? yuan(payTeam(s, team)) : '—'}
            </Line>
            <Line label={tr('每季科研点', 'RP per quarter')}>
              {researchGain(s)} → {valid ? researchGain(forecast) : '—'}
            </Line>
            <Line label={tr('预计服务用户', 'Est. users served')}>{short(f.users)}</Line>
            <Line label={tr('季末现金预测', 'Closing cash forecast')} tone={f.cashEnd < 0 ? 'warn' : 'total'}>
              {valid ? yuan(f.cashEnd) : '—'}
            </Line>
          </div>
          {team < s.team && (
            <Hint warn>
              {tr('缩编会产生补偿费，信任降低 3 点。', 'Layoffs require severance and cost 3 trust.')}
            </Hint>
          )}
          {f.cashEnd < 0 ? (
            <Hint warn>
              {tr(
                '季末将耗尽现金，建议缩减计划或补充融资。',
                'Cash will run out this quarter. Scale back or raise funds.',
              )}
            </Hint>
          ) : (
            <p>
              {tr(
                '扩招有助于科研、训练效率和客户交付，收益会逐渐递减。员工从入职当季开始计薪。',
                'Hiring improves research, training and customer delivery with diminishing returns. Salaries start this quarter.',
              )}
            </p>
          )}
          <div className="bottom">
            <Command game={s} reason={locked} onClick={() => dispatch({ type: 'staff', team })}>
              {tr('确认团队调整', 'Update team')}
            </Command>
          </div>
        </aside>
      </div>
    </div>
  )
}
