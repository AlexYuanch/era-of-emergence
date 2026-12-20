import { tr } from '../../i18n'
import { useState } from 'react'
import { Atom, ChartNoAxesCombined, Circle, CircleCheck, Network, Trophy } from 'lucide-react'
import {
  ages,
  charters,
  goals,
  gradeEffects,
  gradeTitles,
  paths,
  projectLock,
  projectSchedule,
  stages,
  victoryNames,
} from '../../game/ages'
import { finance } from '../../game/business'
import { alias, benchmark, competitors } from '../../game/world'
import { FINAL_TURN, pct, short, when, yuan } from '../../game/format'
import { marketMarks, valuationMarks, USD_CNY } from '../../finance'
import { Command, Gauge, Hint, KeyStat, Line, Link, Source, Tabs } from '../Elements'
import type { PanelProps } from '../contracts'
import type { Path, Site } from '../../game/types'
import { sites } from '../../game/sites'

const details = () => ({
  science: {
    icon: Atom,
    desc: tr(
      '攻克推理与验证技术，完成一套独立的通用能力评测。',
      'Master reasoning and verification, then complete an independent general capability evaluation.',
    ),
  },
  ecosystem: {
    icon: Network,
    desc: tr(
      '开放多个模型版本，积累社区用户，并建立全球协作网络。',
      'Release open weights, grow a developer community and build a global network.',
    ),
  },
  commerce: {
    icon: ChartNoAxesCombined,
    desc: tr(
      '带着可持续的业务上市，在融资扩张中保留创始人股权。',
      'Take a profitable business public while retaining enough founder equity.',
    ),
  },
})
function Position({ game: s, open }: PanelProps) {
  const v = finance(s)
  const target = benchmark(FINAL_TURN, s.expert)
  const current = competitors(s.turn, s.expert)
  const rank = current.filter(c => c.value >= v.value).length + 1
  const final = competitors(FINAL_TURN, s.expert).slice(0, 2)
  const sources = [...valuationMarks, ...(s.expert ? marketMarks : [])]
  const ratio = v.value / target
  return (
    <div className="spread">
      <section className="stack loose">
        <div className="stack tight">
          <span className="eyebrow active">{tr('主目标 · 2026 Q4', 'Main objective · 2026 Q4')}</span>
          <h2>{tr('成为全球估值最高的 AI 公司', 'Build the world’s most valuable AI company')}</h2>
          <p>
            {tr(
              '2026 年末现金不为负，且综合估值严格超过全部对手即可获胜。也可以独立完成任意一条工程路线，同一局可以同时赢得多个结局。',
              'Finish 2026 with nonnegative cash and a valuation strictly above every rival. Completing any project track also earns a victory. Multiple endings can unlock in one game.',
            )}
          </p>
        </div>
        <div className="grid2">
          <KeyStat
            label={tr('公司估值', 'Valuation')}
            sub={tr('本季第 ', 'Current rank ') + rank + ' / ' + (current.length + 1) + tr(' 名', ' ')}
          >
            {yuan(v.value)}
          </KeyStat>
          <KeyStat
            label={tr('终局最高标杆', 'Final benchmark')}
            sub={
              s.expert
                ? tr('市场挑战 · 行情快照', 'Challenge · market snapshot')
                : tr('标准模式 · 融资与发行价', 'Standard · funding and IPO')
            }
          >
            {yuan(target)}
          </KeyStat>
        </div>
        <div>
          <Gauge value={v.value} total={target} warn={true} />
          <Line label={tr('已达到标杆的比例', 'Share of final benchmark')}>
            {ratio > 0 && ratio < 0.0001 ? '< 0.01%' : pct(ratio, 2)}
          </Line>
        </div>
        <div>
          <Line label={tr('净资产', 'Net assets')}>{yuan(v.nav)}</Line>
          <Line label={tr('年化收入 × ', 'ARR × ') + v.multiple}>{yuan(v.business)}</Line>
          <Line label={tr('模型、技术、用户与团队溢价', 'Model, research, user and team premium')}>
            {yuan(v.premium)}
          </Line>
        </div>
        <div className="btn-row bottom">
          <Link onClick={() => open('capital')}>{tr('估值与融资', 'Valuation and funding')}</Link>
          <Link onClick={() => open('news')}>{tr('查看对手轨迹', 'Explore rivals')}</Link>
        </div>
      </section>
      <aside className="summary stack">
        <h3>
          {tr('终局估值依据', 'Benchmark sources')}
          <small>
            {tr('固定汇率 1 ∶', 'Fixed FX · 1 ∶')}
            {USD_CNY}
          </small>
        </h3>
        <details open={s.status !== 'playing' || s.turn === FINAL_TURN}>
          <summary>{tr('展开 2026 年标杆与出处', 'Reveal 2026 benchmarks and sources')}</summary>
          <div className="stack">
            {final.map(x => {
              const source = sources.findLast(m => m.actor === x.actor)!
              return (
                <div className="stack tight" key={x.actor}>
                  <hr />
                  <Line label={x.name} tone="total">
                    {yuan(x.value)}
                  </Line>
                  <p>
                    {source.date} · {alias(source.label)}
                    {tr('。约', '. About ')}
                    {short(source.usdBillions * 1e9)} {tr('美元。', ' USD.')}
                  </p>
                  <Source url={source.url}>{tr('标杆来源', 'View source')}</Source>
                </div>
              )
            })}
          </div>
        </details>
        <p>
          {tr(
            '只在比较终局时使用这些固定标杆。对手在各季度使用当时已经公开的价格或模拟估值。没有假设 12 月 31 日的真实收盘价。',
            'These targets apply only to final scoring. Quarterly rivals use contemporary public data or simulated values. No December 31 closing price is assumed.',
          )}
        </p>
        <Hint>
          {tr(
            '经营到最后一季才会结算胜利。若任一季末现金为负，即使估值已经领先，也会提前破产。',
            'Victories are scored at the end of the last turn. Negative closing cash in any quarter means bankruptcy, even if you lead in valuation.',
          )}
        </Hint>
      </aside>
    </div>
  )
}
function Project({ game: s, dispatch, open, path }: PanelProps & { path: Path }) {
  const built = s.sites[path]
  const [selected, select] = useState<Site>(built ?? 0)
  const plot = built ?? selected
  const options = sites()[path]
  const items = stages(s)[path]
  const completed = s.stages[path]
  const next = items[completed]
  const reason = projectLock(s, path)
  const current = s.project?.path === path
  const schedule = projectSchedule(s, path)
  return (
    <div className="spread">
      <section className="stack">
        <p className="lead">{details()[path].desc}</p>
        <div className="project-list">
          {items.map((item, i) => {
            const done = i < completed
            const live = current && i === completed
            return (
              <article key={item.title} className={done ? 'complete' : i === completed ? 'current' : ''}>
                <div className="bar wrap">
                  <h4>{item.title}</h4>
                  <span className={'tag ' + (i === completed ? 'mark' : '')}>
                    {done
                      ? tr('已完成', 'Complete')
                      : live
                        ? tr('剩余 ', 'Remaining ') + s.project?.remaining + tr(' 季', ' q')
                        : when(item.turn) + tr(' 起', ' onward')}
                  </span>
                </div>
                <p className="dim">
                  {yuan(item.cost)} {tr('· 工期', '· Duration ')}
                  {item.duration} {tr('季', 'q')}
                </p>
                {!done &&
                  !live &&
                  item.gates.map(([g, ok]) => (
                    <div key={g} className={'requirement ' + (ok ? 'met' : '')}>
                      {ok ? <CircleCheck size={14} /> : <Circle size={14} />} {g}
                    </div>
                  ))}
              </article>
            )
          })}
        </div>
      </section>
      <aside className="summary stack loose">
        <h3>
          {victoryNames[path]} <small>{completed} / 3</small>
        </h3>
        <Gauge value={completed} total={3} warn />
        <div>
          <Line label={tr('剩余游戏季度', 'Turns left')}>
            {s.status === 'playing' ? FINAL_TURN + 1 - s.turn : 0} {tr('季', 'q')}
          </Line>
          <Line label={tr('本路线剩余工期', 'Work remaining')}>
            {schedule.work} {tr('季', 'q')}
          </Line>
          {completed < 3 && s.status === 'playing' && (
            <>
              {schedule.cost > 0 && (
                <Line label={tr('未付工程款合计', 'Unpaid project costs')}>{yuan(schedule.cost)}</Line>
              )}
              {schedule.latestStart !== null && (
                <Line
                  label={tr('下一阶段最晚开工', 'Start next stage by')}
                  tone={schedule.tooLate ? 'warn' : ''}
                >
                  {when(schedule.latestStart)}
                </Line>
              )}
              {schedule.finish !== null && !schedule.tooLate && (
                <Line label={tr('满足条件时最早完工', 'Earliest finish if gates are met')}>
                  {when(schedule.finish)}
                </Line>
              )}
            </>
          )}
          {path === 'science' ? (
            <>
              <Line label={tr('最高综合能力', 'Peak capability')}>{s.high.quality}</Line>
              <Line label={tr('当前团队', 'Team size')}>
                {short(s.team)} {tr('人', s.team === 1 ? 'person' : 'people')}
              </Line>
            </>
          ) : path === 'commerce' ? (
            <>
              <Line label={tr('盈利季数', 'Profitable quarters')}>{s.profitable}</Line>
              <Line label={tr('当前创始人持股', 'Founder stake')}>{pct(s.capital.founder, 1)}</Line>
            </>
          ) : (
            <>
              <Line label={tr('累计开放服务', 'Open usage')}>
                {short(s.openUsers)} {tr('人季', 'user-quarters')}
              </Line>
              <Line label={tr('公开模型版本', 'Open releases')}>{s.openModels.length}</Line>
            </>
          )}
          <Line label={tr('当前信任', 'Trust')}>{s.trust} / 100</Line>
        </div>
        <div className="stack tight">
          <h4>{built === undefined ? tr('选择建设地块', 'Choose a site') : tr('园区选址', 'Campus site')}</h4>
          {built === undefined ? (
            <div className="plot-options">
              {options.map((opt, i) => (
                <button
                  key={i}
                  className="plot-option"
                  aria-pressed={plot === i}
                  data-site={i}
                  onClick={() => select(i as Site)}
                >
                  <strong>{opt.label}</strong>
                  <span>
                    {tr('邻接 ', 'Near ')}
                    {opt.neighbor}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <strong>
              {options[plot].label} · {options[plot].neighbor}
            </strong>
          )}
          <p>
            {options[plot].bonus}
            {built === undefined
              ? tr(
                  '。开工后选址锁定，首阶段完成后生效。',
                  '. Permanent after kickoff. Bonuses start when stage one is complete.',
                )
              : tr(' · 已生效 ', ' · Active stages ') + completed}
          </p>
        </div>
        {completed === 3 ? (
          <Hint>
            {tr(
              '三个阶段全部完成。保持现金充足至 2026 年底，即可锁定这项胜利。',
              'All three stages are complete. Keep cash nonnegative through 2026 to secure this victory.',
            )}
          </Hint>
        ) : (
          <>
            <p>
              {tr(
                '每项工程启动时检查条件并一次付费，当季即开始建设。不同路线共享一个建设名额，建设期间可以训练、经营和研究。',
                'Pay up front when you meet the requirements. Construction starts immediately. All tracks share a single project slot. Training, research and sales continue.',
              )}
            </p>
            {path === 'ecosystem' && (
              <p>
                {tr(
                  '开放服务人季是每季采用开放权重模式时活跃用户数的总和。',
                  'Open user-quarters add up active users in each quarter you serve an open model.',
                )}
              </p>
            )}
            {s.project && (
              <Hint>
                {stages(s)[s.project.path][s.stages[s.project.path]].title}
                {tr('正在建设，还需', ' is in progress. Time left · ')}
                {s.project.remaining} {tr('季。', 'q.')}
              </Hint>
            )}
            {schedule.tooLate && s.status === 'playing' && (
              <Hint warn>
                {tr(
                  '计入已占用的工期与行动点后，这条路线无法在年底前完工。可转向其他胜利路线。',
                  'With the current build slot and AP, this track will miss the deadline. Consider another victory route.',
                )}
              </Hint>
            )}
            <div className="bottom stack tight">
              <Command
                game={s}
                reason={reason}
                onClick={() => dispatch({ type: 'project', path, site: plot })}
                testid={'start-' + path}
              >
                {tr('启动', 'Start ')}
                {next.title} · {yuan(next.cost)}
              </Command>
              <Link
                onClick={() =>
                  open(path === 'commerce' ? 'capital' : path === 'science' ? 'train' : 'product')
                }
              >
                {tr('前往', 'Go to ')}
                {path === 'commerce'
                  ? tr('资本市场', 'Capital markets')
                  : path === 'science'
                    ? tr('模型训练', 'Training')
                    : tr('产品中心', 'Products')}
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
function Epochs({ game: s, open }: PanelProps) {
  return (
    <div className="spread">
      <section className="stack">
        <h3>
          {tr('四个时代', 'Four ages')}
          <small>{tr('共 39 季', '39 quarters')}</small>
        </h3>
        {ages.map((a, i) => (
          <div className="stack tight" key={a.name}>
            <hr />
            <div className="bar">
              <strong>
                {a.numeral}　{a.name}
              </strong>
              <span className={s.age.index === i ? 'tag mark' : 'tag'}>
                {s.age.index === i
                  ? tr('本时代', 'Current')
                  : i < s.age.index
                    ? tr('完成 ', 'Completed ') + s.age.scores[i] + ' / 4'
                    : when(a.start) + tr(' 起', ' onward')}
              </span>
            </div>
            <p>{a.motto}</p>
            {i === s.age.index && (
              <div className="grid2">
                {goals(s, i).map(g => (
                  <button
                    className={'requirement ' + (g.achieved ? 'met' : '')}
                    key={g.label}
                    onClick={() => open(g.tab)}
                  >
                    {g.achieved ? <CircleCheck size={15} /> : <Circle size={15} />}
                    {g.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>
      <aside className="summary stack">
        <h3>
          {tr('当前状态 ·', 'Current status · ')}
          {gradeTitles[s.age.grade]}
        </h3>
        <p>{gradeEffects[s.age.grade]}</p>
        {s.age.charter && (
          <Hint>
            {charters[s.age.charter].name} · {charters[s.age.charter].desc}
          </Hint>
        )}
        <hr />
        <h3>{tr('时代切换', 'Age transitions')}</h3>
        <p>
          {tr(
            '完成全部四项目标，下一时代进入黄金期，每季行动点由 3 增至 4。完成两至三项，进入新时期时拿到 20 点额外科研点。',
            'Complete all four goals for a golden age with 4 AP per turn instead of 3. Reach two or three goals for a one-time bonus of 20 RP.',
          )}
        </p>
        <p>
          {tr(
            '完成不足两项时进入追赶期，已到公开时间的技术研究费再打七五折。追赶期也能完成胜利工程。',
            'Reach fewer than two goals for a 25% catch-up discount on published technologies. Victory projects remain available.',
          )}
        </p>
        <p>
          {tr(
            '每次跨时代可选择一项方针。末代目标计入回顾，胜负由终局估值和三条工程决定。',
            'Choose a policy at each new age. Final-age goals are recorded in the recap. Victory depends on valuation or completed project tracks.',
          )}
        </p>
        {s.age.index > 0 && !s.age.charter && (
          <button className="btn primary" onClick={() => open('decision')}>
            {tr('选择本时代方针', 'Choose an age policy')}
          </button>
        )}
      </aside>
    </div>
  )
}
export default function Race(p: PanelProps) {
  const [tab, setTab] = useState<Path | 'value' | 'age'>(p.victoryTrack ?? p.game.project?.path ?? 'value')
  return (
    <div className="workspace">
      <Tabs
        label={tr('胜利条件', 'Victory conditions')}
        value={tab}
        onChange={setTab}
        options={[
          [
            'value',
            <>
              <Trophy size={16} />
              {tr('估值胜利', 'Valuation victory')}
            </>,
          ],
          ...paths.map(path => {
            const Icon = details()[path].icon
            return [
              path,
              <>
                <Icon size={16} />
                {victoryNames[path]}
              </>,
            ] as const
          }),
          ['age', tr('时代目标', 'Age goals')],
        ]}
      />
      {tab === 'value' ? (
        <Position {...p} />
      ) : tab === 'age' ? (
        <Epochs {...p} />
      ) : (
        <Project key={tab} {...p} path={tab} />
      )}
    </div>
  )
}
