import { tr } from '../../i18n'
import { useState } from 'react'
import { ChevronRight, Download, Trophy } from 'lucide-react'
import { ages, epilogues, paths, victoryNames, victories } from '../../game/ages'
import { benchmark, competitors } from '../../game/world'
import { finance } from '../../game/business'
import { FINAL_TURN, pct, short, when, yuan } from '../../game/format'
import { branchAt, exportRun, newSession } from '../../game/save'
import { KeyStat, Line, Link, Tabs } from '../Elements'
import { Records } from '../Records'
import type { MetaProps } from '../App'

export default function Ending({ hasCompetition, session, game: s, open, close, restore }: MetaProps) {
  const [tab, setTab] = useState(0)
  const value = finance(s).value
  const earned = s.status === 'won' ? victories(s, value) : []
  const [ending, setEnding] = useState(earned[0])
  const [initial, setInitial] = useState(s.ledger.length - 1)
  const end = epilogues[ending ?? (s.status === 'bankrupt' ? 'bankrupt' : 'survived')]
  const rank = competitors(s.turn, s.expert).filter(c => c.value >= value).length + 1
  const lead = s.ledger.find(l => l.value > benchmark(l.turn, s.expert))
  const main = benchmark(FINAL_TURN, s.expert)
  const profitable = s.ledger.find(l => l.profit > 0)
  const debut = s.ledger.find(l => l.online)
  const bestGrowth = s.ledger.reduce(
    (best, l, i) => {
      const delta = l.value - (s.ledger[i - 1]?.value ?? 500_000)
      return delta > best.delta ? { delta, turn: i } : best
    },
    { delta: 0, turn: -1 },
  )
  const tightest = s.ledger.reduce((low, l) => (low.cash < l.cash ? low : l))
  const review = (turn: number) => {
    setInitial(turn)
    setTab(1)
  }
  const highpoints = [
    { title: tr('首个上线版本', 'First launch'), turn: debut?.turn, stat: debut?.online },
    { title: tr('最低现金余额', 'Lowest closing cash'), turn: tightest.turn, stat: yuan(tightest.cash) },
    {
      title: tr('估值单季最大增长', 'Largest valuation gain'),
      turn: bestGrowth.turn,
      stat: '+' + yuan(bestGrowth.delta),
    },
  ]
  return (
    <div className="workspace">
      <Tabs
        label={tr('终局回顾', 'Game recap')}
        options={[
          [0, tr('最终成绩', 'Results')],
          [1, tr('回合回顾', 'Turn history')],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 1 ? (
        <Records game={s} initial={initial} onBranch={t => restore(branchAt(session, t))} />
      ) : (
        <div className="spread">
          <section className="stack loose">
            <div className="stack tight">
              <span className="eyebrow active">
                {s.name}　/　{when(s.turn)}　/　
                {s.expert ? tr('市场挑战', 'Market challenge') : tr('标准模式', 'Standard')}
              </span>
              <h2 className="ending-title">{end.title}</h2>
              <p>{end.body}</p>
              {earned.length > 0 && (
                <div className="row-left">
                  {earned.map(x => (
                    <button
                      key={x}
                      className={'tag ending-badge ' + (ending === x ? 'mark' : '')}
                      data-ending={x}
                      aria-pressed={x === ending}
                      onClick={() => setEnding(x)}
                    >
                      <Trophy size={13} /> {victoryNames[x]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid2">
              <KeyStat label={tr('最终估值', 'Final valuation')} sub={tr('当季排名 ', 'Final rank  ') + rank}>
                {yuan(value)}
              </KeyStat>
              <KeyStat
                label={tr('创始人持股价值', 'Founder equity value')}
                sub={tr('持股 ', 'Stake  ') + pct(s.capital.founder, 2)}
              >
                {yuan(value * s.capital.founder)}
              </KeyStat>
              <KeyStat label={tr('模型最高能力', 'Peak capability')}>{s.high.quality}</KeyStat>
              <KeyStat label={tr('用户峰值', 'Peak users')}>{short(s.high.users)}</KeyStat>
            </div>
            <hr />
            <div>
              <Line label={tr('首次实现季度盈利', 'First profitable quarter')}>
                {profitable ? when(profitable.turn) : tr('未实现', 'Never')}
              </Line>
              <Line label={tr('首次估值登顶', 'First valuation lead')}>
                {lead ? when(lead.turn) : tr('未实现', 'Never')}
              </Line>
              <Line label={tr('结余现金', 'Cash left')}>{yuan(s.cash)}</Line>
              <Line label={tr('距终局最高标杆', 'Final benchmark')}>
                {value > main
                  ? tr('已超过 ', 'Ahead by  ') + yuan(value - main)
                  : tr('相差 ', 'Behind by  ') + yuan(main - value)}
              </Line>
            </div>
            <div className="btn-row bottom">
              <button className="btn secondary" onClick={() => exportRun(session)}>
                <Download size={15} />
                {tr('导出本局', 'Export game')}
              </button>
              <button className="btn primary" onClick={() => setTab(1)}>
                {tr('回顾决策', 'Review decisions')}
                <ChevronRight size={16} />
              </button>
            </div>
          </section>
          <aside className="summary stack tight">
            <h3>{tr('时代足迹', 'Age milestones')}</h3>
            {ages.slice(0, s.age.index + 1).map((a, i) => (
              <Line key={a.start} label={a.numeral + '　' + a.name}>
                {s.age.scores[i] ?? s.age.goals.length} {tr('/ 4 项', '/ 4 goals')}
              </Line>
            ))}
            <hr />
            <h3>{tr('里程碑工程', 'Milestone projects')}</h3>
            {paths.map(k => (
              <Line key={k} label={victoryNames[k]}>
                {s.stages[k]} {tr('/ 3 阶段', '/ 3 stages')}
              </Line>
            ))}
            <hr />
            <Link onClick={() => open('missions')}>
              {tr('委托印章', 'Contract stamps')} · {s.ledger.filter(l => l.medal?.success).length}/13
            </Link>
            <Link onClick={() => open('evaluation')}>
              {tr('评测与合规记录', 'Evaluation & review history')}
            </Link>
            {hasCompetition && (
              <Link onClick={() => open('competition')}>{tr('模式大厅', 'Game modes')}</Link>
            )}
            <h3>{tr('关键季度', 'Key quarters')}</h3>
            <div className="highpoints">
              {highpoints.map(
                p =>
                  p.turn !== undefined &&
                  p.turn >= 0 && (
                    <button key={p.title} onClick={() => review(p.turn!)}>
                      <span>
                        {p.title}
                        <small>{when(p.turn)}</small>
                      </span>
                      <strong>{p.stat}</strong>
                      <ChevronRight size={14} />
                    </button>
                  ),
              )}
            </div>
            <div className="bottom stack tight">
              <p>
                {tr(
                  '重开前当前记录将存入“上次对局”。设置中可换挑战模式或设置新种子。',
                  'Restarting backs this game up as Previous game. Change the difficulty or seed in Settings.',
                )}
              </p>
              <div className="btn-row">
                <button className="btn secondary" onClick={() => open('settings')}>
                  {tr('设置与存档', 'Settings & saves')}
                </button>
                <button
                  className="btn accent-btn"
                  onClick={() => restore(newSession(s.name, s.seed, s.expert, s.historical))}
                >
                  {tr('同种子再来一局', 'Replay this seed')}
                </button>
              </div>
              <Link onClick={close}>{tr('返回园区查看终局', 'Explore final campus')}</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
