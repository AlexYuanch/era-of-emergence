import { Provenance, Governance, sourceName } from '../Provenance'
import { artUrl } from '../assets'
import { tr } from '../../i18n'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { outlook, plans, priceOptions, auditCost, campaignCost } from '../../game/business'
import { channels, comma, decimal, pct, routes, short, tokenCount, when, yuan } from '../../game/format'
import type { PanelProps } from '../contracts'
import { Command, Gauge, Hint, KeyStat, Line, Link, NextLink, Pick, Segmented, Tabs } from '../Elements'
import { liveModel } from '../../game/world'

export default function Products({ game: s, dispatch, open, section }: PanelProps) {
  const [id, setId] = useState(s.models.at(-1)?.id || 1)
  const [channel, setChannel] = useState(s.channel)
  const [pricing, setPricing] = useState(s.pricing)
  const [tab, setTab] = useState<'deploy' | 'growth' | 'library'>(section === 'growth' ? 'growth' : 'deploy')
  const m = s.models.find(m => m.id === id) ?? s.models.at(-1)
  if (!m)
    return (
      <div className="workspace">
        <div className="empty-view">
          <img src={artUrl('campus/product.webp')} alt="" />
          <h2>
            {s.job
              ? tr('模型还在训练中', 'Training in progress')
              : tr('还没有训练完成的模型', 'No models yet')}
          </h2>
          <p>
            {s.job
              ? tr(
                  '结算后可以在此发布模型。请先检查训练进度与现金储备。',
                  'Launch a model here once training finishes. Check progress and cash before ending the turn.',
                )
              : tr(
                  '先在算力中心配置芯片，再制定训练配方。模型在季度结算时入库。',
                  'Set up a cluster in Compute and design a training run. Completed models enter your library at quarter end.',
                )}
          </p>
          <NextLink onClick={() => open(s.fleet.count ? 'train' : 'fleet')}>
            {s.fleet.count ? tr('前往模型训练', 'Go to training') : tr('前往算力中心', 'Go to compute')}
          </NextLink>
        </div>
      </div>
    )
  const f = outlook({ ...s, live: m.id, channel, pricing })
  const live = liveModel(s)
  const capacity = f.serving!
  const same = m.id === s.live && channel === s.channel && pricing === s.pricing
  const growth = outlook(s)
  const locked = !capacity.ok ? capacity.errors[0] : same ? tr('当前正在使用此方案', 'Already live') : ''
  return (
    <div className="workspace">
      <Tabs
        label={tr('产品与运营', 'Product and operations')}
        value={tab}
        onChange={setTab}
        options={[
          ['deploy', tr('模型发布', 'Launch')],
          ['growth', tr('运营与反馈', 'Operations')],
          ['library', tr('模型库 · ', 'Library · ') + s.models.length],
        ]}
      />
      {tab === 'deploy' ? (
        <div className="spread">
          <section className="stack">
            <div className="bar">
              <h3>{tr('选择线上模型', 'Select a model')}</h3>
              <div className="row-left">
                <Link onClick={() => open('evaluation')}>{tr('评测', 'Evaluate')}</Link>
                <Link onClick={() => open('train')}>{tr('训练新模型', 'Train another model')}</Link>
              </div>
            </div>
            <Pick
              label={live ? tr('当前线上 · ', 'Live · ') + live.name : tr('尚未对外服务', 'No live model')}
              value={m.id}
              onChange={setId}
              options={[...s.models]
                .reverse()
                .map(x => [x.id, x.name + ' · ' + x.params + 'B ' + routes[x.route]])}
            />
            <div className="grid4">
              {[
                [tr('综合能力', 'Capability'), m.quality],
                [tr('推理', 'Reasoning'), m.reasoning],
                [tr('代码', 'Coding'), m.coding],
                [tr('安全', 'Safety'), m.safety],
              ].map(([label, n]) => (
                <KeyStat label={label} key={label}>
                  {n}
                </KeyStat>
              ))}
            </div>
            <Provenance game={s} model={m} />
            <div className="stack tight">
              <h4>{tr('发布方式', 'Distribution')}</h4>
              <Segmented
                label={tr('发布方式', 'Distribution')}
                value={channel}
                onChange={setChannel}
                options={(['api', 'open', 'enterprise'] as const).map(x => [x, channels[x]])}
              />
              <p>{plans[channel].details}</p>
              {s.users > 0 && (f.moved || pricing > s.settledPrice) && (
                <Hint>
                  {tr('切换渠道或提价后，预计保留 ', 'After this channel or price change, expect to keep ')}
                  {pct(f.retention, 1)}
                  {tr(' 的上季用户。', ' of last quarter’s users.')}
                </Hint>
              )}
            </div>
            <div className="stack tight">
              <h4>{tr('对标准价的倍率', 'Price relative to market')}</h4>
              <Segmented
                label={tr('定价倍率', 'Price multiplier')}
                value={pricing}
                options={priceOptions.map(x => [x, pct(x)])}
                onChange={setPricing}
              />
              <p className="dim">
                {tr('预估单客季度收入 ¥', 'Est. quarterly revenue per user ¥')}
                {f.rate}
                {tr('，每位用户消耗', ' for ')}
                {tokenCount(f.perUser)}{' '}
                {tr(
                  '托管词元。线上只保留一个主力版本，切换或改价消耗 1 个行动点。',
                  ' hosted tokens. You can run one live model. A switch or price change costs 1 AP.',
                )}
              </p>
            </div>
            <div className="bottom">
              <Link onClick={() => setTab('growth')}>
                {tr('查看用户反馈与推广', 'Feedback and campaigns')}
              </Link>
            </div>
          </section>
          <aside className="summary stack">
            <h3>
              {tr('部署预估', 'Deployment forecast')}
              <small>
                {tr('市场能力门槛', 'Market bar')}
                {decimal(f.bar)}
              </small>
            </h3>
            <div className="grid2">
              <KeyStat
                label={tr('预计活跃用户', 'Est. active users')}
                sub={tr('意向用户 ', 'Demand ') + short(f.demand)}
              >
                {short(f.users)}
              </KeyStat>
              <KeyStat
                label={tr('预计季度收入', 'Est. revenue')}
                sub={tr('上季度 ', 'Last quarter ') + yuan(s.income)}
              >
                {yuan(f.income)}
              </KeyStat>
            </div>
            <div>
              <Line label={tr('可满足的需求', 'Demand served')}>{pct(f.sla, 1)}</Line>
              <Gauge value={f.sla} warn={f.sla < 0.9} />
            </div>
            <div>
              <Line label={tr('有效吞吐 · 独占', 'Full-cluster throughput')}>
                {short(Math.round(f.servingTPS))} tok/s
              </Line>
              <Line label={tr('服务副本 / 批量', 'Replicas × chips / batch')}>
                {capacity.replicas} × {capacity.cardsPerReplica} {tr('颗 /', 'chips /')}
                {capacity.batch}
              </Line>
              <Line label={tr('推理精度 / 资源瓶颈', 'Precision / bottleneck')}>
                {capacity.precision} ·{' '}
                {capacity.bottleneck === 'memory'
                  ? tr('带宽', 'Bandwidth')
                  : capacity.bottleneck === 'compute'
                    ? tr('计算', 'Compute')
                    : tr('无法装载', 'No fit')}
              </Line>
              <Line label={tr('单颗显存 / 单路 KV', 'Memory / chip · KV / seq.')}>
                {decimal(capacity.vram, 2)} / {decimal(capacity.kv, 3)} GB
              </Line>
              <Line label={tr('满载每百万词元成本', 'Full-load cost / 1M tokens')}>
                {capacity.ok ? '¥' + decimal(f.perMillion, 3) : '—'}
              </Line>
              <Line label={tr('本季服务上限', 'Service capacity')}>
                {short(f.limit)} {tr('人', 'users')}
              </Line>
              <Line label={tr('预计毛利率', 'Est. gross margin')} tone={f.margin < 0 ? 'warn' : 'total'}>
                {pct(f.margin, 1)}
              </Line>
            </div>
            {(f.sla < 0.9 || f.gap < -10 || f.cashEnd < 0) && (
              <Hint warn>
                {f.cashEnd < 0
                  ? tr('当前方案无法覆盖本季开销。', 'This plan may exhaust your cash.')
                  : f.sla < 0.9
                    ? tr(
                        '推理资源不足。可扩容、改善 KV 管理或降低训练配额。',
                        'Inference is saturated. Add chips, improve KV handling or reduce the training cap.',
                      )
                    : tr(
                        '产品落后于市场，建议训练更强的模型。',
                        'This model trails the market. Train a stronger one.',
                      )}
              </Hint>
            )}
            <div className="bottom stack tight">
              {same ? (
                <NextLink onClick={() => setTab('growth')}>
                  {tr('查看运营与反馈', 'View operations')}
                </NextLink>
              ) : (
                <Command
                  game={s}
                  reason={locked}
                  testid="deploy"
                  onClick={() => {
                    const r = dispatch({ type: 'deploy', id: m.id, channel, pricing })
                    if (r.ok) setTab('growth')
                  }}
                >
                  {s.live ? tr('更新线上方案', 'Update deployment') : tr('发布模型', 'Launch model')}
                </Command>
              )}
              <Link onClick={() => open('fleet')}>{tr('调整集群', 'Edit cluster')}</Link>
            </div>
          </aside>
        </div>
      ) : tab === 'growth' ? (
        <div className="spread">
          <section className="stack loose">
            <h3>
              {live ? live.name + ' · ' + channels[s.channel] : tr('尚未发布模型', 'No live model')}
              <Link onClick={() => setTab('deploy')}>{tr('调整产品', 'Edit deployment')}</Link>
            </h3>
            <div className="grid3">
              <KeyStat label={tr('活跃用户', 'Active users')}>{short(s.users)}</KeyStat>
              <KeyStat label={tr('信任', 'Trust')}>
                {s.trust}
                <small> / 100</small>
              </KeyStat>
              <KeyStat label={tr('开放服务人季', 'Open user-quarters')}>{short(s.openUsers)}</KeyStat>
            </div>
            <hr />
            <h3>
              {tr('客户回访', 'Customer feedback')}
              <small>{tr('模拟反馈', 'Simulated')}</small>
            </h3>
            {s.ledger.some(x => x.users > 0) ? (
              s.ledger
                .filter(x => x.users > 0 || x.turn === s.turn - 1)
                .slice(-3)
                .reverse()
                .map(x => (
                  <div className="stack tight" key={x.turn}>
                    <div className="bar">
                      <span className="dim">
                        {when(x.turn)} · {short(x.users)} {tr('人', 'users')}
                      </span>
                      <span className="dim">
                        {tr('信任 ', 'Trust ')}
                        {x.trust}
                      </span>
                    </div>
                    <p>{x.feedback}</p>
                  </div>
                ))
            ) : (
              <p>
                {tr(
                  '模型发布并结算后开始收到客户反馈。需求会受竞争、价格和服务能力的共同影响。',
                  'Feedback arrives after your first quarter of service. Competition, price and capacity shape customer demand.',
                )}
              </p>
            )}
          </section>
          <aside className="summary stack">
            <h3>
              {tr('运营决策', 'Operations')}
              <small>{tr('每项每季限一次', 'Each once per quarter')}</small>
            </h3>
            <p>
              {tr(
                '渠道推广将本季新增需求提高 48%。受限于容量时，推广可能进一步拉低服务满足率。',
                'A campaign adds 48% to new demand. Check capacity first to avoid longer queues.',
              )}
            </p>
            <Command
              game={s}
              onClick={() => dispatch({ type: 'campaign' })}
              reason={
                s.flags.includes('campaign')
                  ? tr('本季已推广', 'Campaign already active')
                  : !live
                    ? tr('请先发布模型', 'Launch a model first')
                    : s.cash < campaignCost(s)
                      ? tr('资金不足', 'Insufficient funds')
                      : ''
              }
            >
              {tr('渠道推广 ·', 'Run campaign · ')}
              {yuan(campaignCost(s))}
            </Command>
            <Governance game={s} />
            <Link onClick={() => open('evaluation')}>{tr('评测与版本对比', 'Evaluation & comparison')}</Link>
            <p>
              {tr(
                '审计覆盖已完成版本，核查量 −16，信任 +5，本季额外合规费 −75%。',
                'Audit current versions. Review load −16, Trust +5, extra compliance fees −75% this quarter.',
              )}
            </p>
            <Command
              game={s}
              testid="audit"
              onClick={() => dispatch({ type: 'audit' })}
              reason={
                s.flags.includes('audit')
                  ? tr('本季已审计', 'Audit complete')
                  : s.cash < auditCost(s)
                    ? tr('资金不足', 'Insufficient funds')
                    : ''
              }
            >
              {tr('独立审计 ·', 'Commission audit · ')}
              {yuan(auditCost(s))}
            </Command>
            <hr />
            <div>
              <Line label={tr('预计活跃用户', 'Est. active users')}>{short(growth.users)}</Line>
              <Line label={tr('需求满足率', 'Demand served')}>{pct(growth.sla, 1)}</Line>
              <Line
                label={tr('季末现金预测', 'Closing cash forecast')}
                tone={growth.cashEnd < 0 ? 'warn' : 'total'}
              >
                {yuan(growth.cashEnd)}
              </Line>
            </div>
            <Link onClick={() => open('report')}>{tr('经营报表', 'Reports')}</Link>
          </aside>
        </div>
      ) : (
        <div className="pad stack">
          <h3>
            {tr('版本记录', 'Version history')}
            <Link onClick={() => open('train')}>{tr('模型训练', 'Training')}</Link>
          </h3>
          <div className="library-list">
            {[...s.models].reverse().map(x => (
              <button
                key={x.id}
                onClick={() => {
                  setId(x.id)
                  setTab('deploy')
                }}
              >
                <span>
                  <b>{x.name}</b>
                  {x.parent && <small>← {s.models.find(b => b.id === x.parent)?.name}</small>}
                  <small>
                    {when(x.turn)} · {routes[x.route]} {x.params}B · {x.tokens}
                    {tr('B 词元', 'B tokens')} · {sourceName(x)}
                  </small>
                </span>
                <span>
                  {tr('能力', 'Score ')}
                  {x.quality}
                  <small>
                    {comma(x.context)} {tr('上下文', 'Context')}
                  </small>
                </span>
                <span>
                  {x.id === s.live
                    ? tr('在线', 'Live')
                    : s.released.includes(x.id)
                      ? tr('已发布', 'Released')
                      : tr('待发布', 'Unreleased')}
                  <small>
                    {s.openModels.includes(x.id)
                      ? tr('权重已开放', 'Open weights')
                      : x.tech.length + tr(' 项技术', ' techs')}
                  </small>
                </span>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
