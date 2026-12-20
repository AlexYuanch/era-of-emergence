import { corpora, corpusIds } from '../../lab/data'
import { Distill } from './Distill'
import { SourcePick, Provenance } from '../Provenance'
import { tr } from '../../i18n'
import { useState } from 'react'
import { estimate, evaluate, ACCELERATORS, serve, START_PLAN, type Plan } from '../../lab'
import {
  allocationOptions,
  contexts,
  dataPrice,
  labOf,
  outlook,
  trainingStatus,
  unitPrice,
} from '../../game/business'
import { comma, decimal, FINAL_TURN, modes, pct, routes, tokenCount, when, yuan } from '../../game/format'
import { pilotLoad } from '../../game/opening'
import { Tune } from './Tune'
import {
  Tabs,
  Command,
  Gauge,
  Hint,
  KeyStat,
  Line,
  Link,
  NextLink,
  NumberBox,
  Pick,
  Segmented,
} from '../Elements'
import type { PanelProps } from '../contracts'

function Allocation({ game: s, dispatch }: PanelProps) {
  return (
    <div className="stack tight">
      <label className="field-name">
        {tr('训练最多占用本季算力', 'Training share of quarterly compute')}
      </label>
      <Segmented
        label={tr('训练占用上限', 'Training allocation cap')}
        value={s.allocation}
        options={allocationOptions.map(v => [v, pct(v)])}
        disabled={s.status !== 'playing'}
        onChange={value => dispatch({ type: 'allocation', value })}
      />
      <p className="dim">
        {tr(
          '提前完成时，剩余算力自动用于在线服务。调整配额不消耗行动点。',
          'Unused compute returns to inference. Adjusting the cap costs no AP.',
        )}
      </p>
    </div>
  )
}

function Active(props: PanelProps) {
  const { game: s, dispatch, open, close } = props
  const [confirm, setConfirm] = useState(false)
  const job = s.job!
  const m = job.model
  const q = trainingStatus(s)!
  const f = outlook(s)
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack loose">
          <div className="stack tight">
            <span className="eyebrow active">
              {tr('训练中 · ', 'Training since ')}
              {when(m.turn)}
              {tr(' 启动', '')}
            </span>
            <h2>{m.name}</h2>
            {m.parent && (
              <p>
                {m.recipe === 'distill' ? tr('教师模型', 'Teacher') : tr('后训练基座', 'Post-training base')}{' '}
                · {s.models.find(x => x.id === m.parent)?.name} · {tokenCount((job.workTokens ?? 0) * 1e9)}{' '}
                {tr('等效训练词元', 'compute-equivalent tokens')}
              </p>
            )}
            <p>
              {routes[m.route]} · {m.params}
              {tr('B 参数 ·', 'B parameters · ')}
              {m.tokens}
              {tr('B 词元 ·', 'B tokens · ')}
              {comma(m.context)} {tr('上下文', 'Context')}
            </p>
          </div>
          <div className="stack tight">
            <Line label={tr('已完成', 'Progress')} tone="total">
              {pct(job.progress, 1)}
            </Line>
            <Gauge value={job.progress} />
            <Line label={tr('结算后进度', 'After this quarter')}>{pct(job.progress + q.delta, 1)}</Line>
          </div>
          <Provenance game={s} model={m} facility={f.facility} visit={() => open('center')} />
          {pilotLoad(s) > 0 && (
            <button className="btn accent-btn" data-testid="pilot-trigger" onClick={() => open('launch')}>
              {tr('本季试发 · 不耗行动点', 'Launch this quarter · 0 AP')}
            </button>
          )}
          <Allocation {...props} />
          <Line label={tr('本季实际占用', 'Compute used this quarter')}>
            {pct(q.load, 1)} {tr('· 约', '· about ')}
            {decimal(q.load * 90)} {tr('天', 'days')}
          </Line>
          <p>
            {tr(
              '训练使用立项时的技术快照。后续可以改变算力、人员和配额，无法中途更换模型架构。终止不会退回已付费用。',
              'Technology is locked at kickoff. You can change hardware, team size and compute allocation. Canceling forfeits progress and dataset fees.',
            )}
          </p>
          {s.status === 'playing' && (
            <div className="row-left">
              {confirm ? (
                <>
                  <button className="btn secondary" onClick={() => setConfirm(false)}>
                    {tr('保留训练', 'Keep training')}
                  </button>
                  <button className="btn accent-btn" onClick={() => dispatch({ type: 'cancel' })}>
                    {tr('确认放弃进度', 'Discard progress')}
                  </button>
                </>
              ) : (
                <button className="btn secondary" onClick={() => setConfirm(true)}>
                  {tr('终止训练', 'Cancel training')}
                </button>
              )}
            </div>
          )}
        </section>
        <aside className="stack loose summary">
          <h3>{tr('工期与服务', 'Schedule & service')}</h3>
          <div className="grid2">
            <KeyStat label={tr('预计剩余', 'Time left')}>
              {q.left} {tr('季', 'q')}
            </KeyStat>
            <KeyStat label={tr('综合能力预估', 'Est. capability')}>
              {m.quality} <small>/ 100</small>
            </KeyStat>
          </div>
          <div>
            <Line label={tr('训练精度', 'Precision')}>{q.e.precision}</Line>
            <Line label={tr('单颗显存', 'Memory / chip')}>{decimal(q.e.vram, 2)} GB</Line>
            <Line label={tr('每颗主机内存', 'Host RAM / chip')}>{q.e.ram} GB</Line>
            <Line label={tr('有效计算', 'Effective compute')}>{tokenCount(q.e.tf * 1e12)} FLOP/s</Line>
            <Line label={tr('语料已付', 'Data paid')}>{yuan(job.cost)}</Line>
          </div>
          {s.live && (
            <Line label={tr('线上服务满足率', 'Live demand served')} tone={f.sla < 0.9 ? 'warn' : ''}>
              {pct(f.sla, 1)}
            </Line>
          )}
          <Hint warn={q.left + s.turn > FINAL_TURN + 1 || f.cashEnd < 0}>
            {q.left + s.turn > FINAL_TURN + 1
              ? tr(
                  '当前工期将越过终局，请在算力中心扩容。',
                  'This job will miss the deadline. Expand the cluster.',
                )
              : f.cashEnd < 0
                ? tr('当前配置会导致现金耗尽，请先融资。', 'Cash will run out. Raise funds first.')
                : q.left === 1
                  ? tr(
                      '本季结束后模型将加入产品中心。',
                      'This model will be ready in Products after this quarter.',
                    )
                  : tr('按当前配置将在 ', 'On track to finish at the end of ') +
                    when(s.turn + q.left - 1) +
                    tr(' 季末完成。', ' .')}
          </Hint>
          <div className="bottom stack">
            <Link onClick={() => open('fleet')}>{tr('调整集群', 'Edit cluster')}</Link>
            <NextLink onClick={close}>{tr('返回园区', 'Back to campus')}</NextLink>
          </div>
        </aside>
      </div>
    </div>
  )
}

const presets = (): { name: string; plan: Plan }[] => [
  { name: tr('80M 验证', '80M pilot'), plan: START_PLAN },
  {
    name: tr('340M 检索', '340M retrieval'),
    plan: { ...START_PLAN, route: 'encoder', params: 0.34, tokens: 6.8, data: 'curated' },
  },
  {
    name: tr('1.3B 基座', '1.3B base'),
    plan: { ...START_PLAN, params: 1.3, tokens: 26, context: 1024, parallel: 'shard' },
  },
  {
    name: tr('7B 通用', '7B general'),
    plan: { ...START_PLAN, params: 7, tokens: 140, context: 4096, parallel: 'zero', data: 'curated' },
  },
  {
    name: tr('70B 旗舰', '70B flagship'),
    plan: { ...START_PLAN, params: 70, tokens: 1400, context: 8192, parallel: 'zero', data: 'curated' },
  },
  {
    name: '400B MoE',
    plan: { route: 'moe', params: 400, tokens: 6000, context: 16384, parallel: 'zero', data: 'synthetic' },
  },
]
export default function TrainPanel(props: PanelProps) {
  const [tab, setTab] = useState<'base' | 'tune' | 'distill'>(
    props.section === 'distill' ? 'distill' : 'base',
  )
  if (props.game.job) return <Active {...props} />
  if (!props.game.models.length) return <Pretrain {...props} />
  return (
    <div className="workspace">
      <Tabs
        label={tr('训练类型', 'Run type')}
        value={tab}
        onChange={setTab}
        options={[
          ['base', tr('预训练', 'Pretraining')],
          ['tune', tr('后训练', 'Post-training')],
          ['distill', <span data-testid="distill-tab">{tr('蒸馏', 'Distill')}</span>],
        ]}
      />
      {tab === 'base' ? (
        <Pretrain {...props} />
      ) : tab === 'distill' ? (
        <Distill {...props}>
          <Allocation {...props} />
        </Distill>
      ) : (
        <Tune {...props}>
          <Allocation {...props} />
        </Tune>
      )}
    </div>
  )
}
function Pretrain(props: PanelProps) {
  const { game: s, dispatch, open } = props
  const m = s.models.at(-1)
  const [plan, setPlan] = useState<Plan>(() => {
    const base: Plan = m
      ? {
          route: m.route,
          params: m.params,
          tokens: m.tokens,
          context: m.context,
          data: m.data,
          ...(m.source && { source: m.source }),
          parallel: m.parallel,
        }
      : START_PLAN
    const id = corpusIds.find(k => props.section === 'corpus:' + k && corpora()[k].turn <= s.turn)
    return id ? { ...base, source: id, data: corpora()[id].mix } : base
  })
  const [title, setTitle] = useState('')
  const gpu = ACCELERATORS.find(g => g.id === s.fleet.gpu)!
  const lab = labOf(s)
  const e = estimate(lab, plan)
  const valid = e.ok
  const predicted = evaluate(lab, plan)
  const future = valid ? serve(lab, predicted) : null
  const expense = dataPrice(s, e.dataCost)
  const job = {
    model: { ...predicted, id: s.models.length + 1, name: title, turn: s.turn },
    cost: expense,
    progress: 0,
  }
  const scenario = { ...s, job, cash: s.cash - expense }
  const train = trainingStatus(scenario)!
  const f = outlook(scenario)
  const q = unitPrice(s)
  const power = valid
    ? Math.round(s.fleet.cloud ? q.rental * train.left : (q.fullPower * train.days) / 90)
    : 0
  const forecast = train.left + s.turn - 1
  const update = (changes: Partial<Plan>) => setPlan(p => ({ ...p, ...changes }))
  const warning =
    f.cashEnd < 0
      ? tr('当前计划会使季末现金为负。', 'Cash will be negative at quarter end.')
      : forecast > FINAL_TURN
        ? tr('按当前配额无法在终局前完工。', 'Training will exceed the game deadline at this allocation.')
        : future && !future.ok
          ? tr('当前设备尚不能部署这个模型。', 'The current cluster cannot serve this model.')
          : s.live && f.sla < 0.85
            ? tr(
                '训练将挤占在线资源，本季服务满足率仅 ',
                'Training reduces inference capacity. Demand served drops to ',
              ) +
              pct(f.sla, 1) +
              '。'
            : ''
  const name = title.trim() || 'FC-' + String(s.models.length + 1).padStart(2, '0')
  const lock = !e.ok
    ? tr('请先解决资源预检问题', 'Resolve the hardware or technology requirements first')
    : s.models.some(x => x.name === name)
      ? tr('请使用新的版本名称', 'Enter a new model name')
      : s.cash < expense
        ? tr('语料预算不足', 'Not enough cash for data')
        : ''
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack">
          <h3>
            {tr('训练配方', 'Training recipe')}
            <Link onClick={() => open('research')}>{tr('查看已掌握技术', 'View technologies')}</Link>
          </h3>
          <div className="row-left">
            {presets().map(x => (
              <button className="btn minor" key={x.name} onClick={() => setPlan(x.plan)}>
                {x.name}
              </button>
            ))}
          </div>
          <label className="field">
            <span>{tr('模型代号', 'Model name')}</span>
            <input
              type="text"
              maxLength={22}
              placeholder={name}
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </label>
          <div className="stack tight">
            <Segmented
              label={tr('模型架构', 'Architecture')}
              value={plan.route}
              onChange={route => update({ route })}
              options={[
                ['encoder', 'Encoder'],
                ['dense', 'Dense'],
                ['moe', 'MoE'],
              ]}
            />
            <p className="dim">
              {
                {
                  encoder: tr(
                    '双向编码，擅长分类、语义检索与企业数据服务。',
                    'Bidirectional encoding suits classification, semantic search and enterprise services.',
                  ),
                  dense: tr(
                    '稠密自回归，每个词元使用全部参数，适合通用生成。',
                    'An autoregressive model that uses all parameters per token. Good for general generation.',
                  ),
                  moe: tr(
                    '稀疏路由，只激活部分专家，仍须容纳模型的全部权重。',
                    'Sparse routing activates a subset of experts per token. All weights must still fit in memory.',
                  ),
                }[plan.route]
              }
            </p>
          </div>
          <div className="grid2">
            <NumberBox
              label={tr('总参数量', 'Parameters')}
              testid="params"
              unit="B"
              value={plan.params}
              min={0.001}
              max={10000}
              step="any"
              onChange={params => update({ params })}
            />
            <NumberBox
              label={tr('训练词元数', 'Training tokens')}
              testid="tokens"
              unit="B"
              value={plan.tokens}
              min={0.000001}
              max={1e6}
              step="any"
              onChange={tokens => update({ tokens })}
            />
          </div>
          <div className="grid3 plan-fields">
            <Pick
              label={tr('上下文', 'Context')}
              value={plan.context}
              options={contexts.map(x => [x, comma(x)])}
              onChange={context => update({ context })}
            />
            <SourcePick game={s} plan={plan} change={setPlan} />
            <Pick
              label={tr('并行策略', 'Parallelism')}
              value={plan.parallel}
              options={(['dp', 'shard', 'zero'] as const).map(x => [x, modes[x]])}
              onChange={parallel => update({ parallel })}
            />
          </div>
          <Provenance game={s} model={job.model} facility={f.facility} visit={() => open('center')} />
          <p>
            {tr('1 B = 10 亿。当前激活', 'Active parameters · ')}
            {e.active}
            {tr('B，每个激活参数对应', 'B with ')}
            {decimal(e.ratio)} {tr('个词元。', ' tokens per active parameter.')}
          </p>
          <hr />
          <Allocation {...props} />
          <details>
            <summary>{tr('技术与成本假设', 'How estimates work')}</summary>
            <p>
              {tr(
                '计算量从 6ND 起算，另计注意力与稀疏路由。单颗芯片需容纳权重、梯度、优化器状态、激活与工作区。模型分片分摊参数，ZeRO 可跨设备分摊状态。云按整季计费，电费按设备占用结算。所有能力分数均为模拟值。',
                'Compute starts at 6ND plus attention and sparse routing. VRAM must fit weights, gradients, optimizer states, activations and workspaces. Model parallelism splits parameters. ZeRO shards training states. Cloud rent covers full quarters. Owned hardware uses metered power. Scores are simulated.',
              )}
            </p>
          </details>
        </section>
        <aside className="summary stack">
          <h3>
            {tr('资源预检', 'Resource check')}
            <Link onClick={() => open('fleet')}>
              {s.fleet.count ? comma(s.fleet.count) + ' × ' + gpu.name : tr('配置芯片', 'Set up chips')}
            </Link>
          </h3>
          <div className="grid2">
            <KeyStat
              label={tr('完成时间', 'Duration')}
              sub={valid ? when(forecast) + tr(' 季末', ' close') : tr('等待有效配置', 'Check settings')}
            >
              {valid ? train.left + tr(' 季', ' q') : '—'}
            </KeyStat>
            <KeyStat
              label={tr('综合能力预估', 'Est. capability')}
              sub={tr('当前最高 ', 'Best so far ') + s.high.quality}
            >
              {valid ? predicted.quality : '—'} <small>/ 100</small>
            </KeyStat>
          </div>
          <div className="stack tight">
            <Line label={tr('单颗显存', 'Memory / chip')} tone={e.vram > gpu.vram ? 'warn' : ''}>
              {decimal(e.vram, 2)} / {gpu.vram} GB
            </Line>
            <Gauge value={e.vram} total={gpu.vram} warn={e.vram > gpu.vram} />
            <Line label={tr('每颗主机内存', 'Host RAM / chip')} tone={e.ram > lab.ram ? 'warn' : ''}>
              {e.ram} / {lab.ram} GB
            </Line>
            <Gauge value={e.ram} total={lab.ram} warn={e.ram > lab.ram} />
          </div>
          <div>
            <Line label={tr('训练量 · ', 'Compute · ') + e.precision}>{e.flops.toExponential(2)} FLOPs</Line>
            <Line label={tr('算力利用率 / 独占耗时', 'Utilization / full-load time')}>
              {valid ? pct(e.utilization, 1) + ' / ' + decimal(train.days, 1) + tr(' 天', ' days') : '—'}
            </Line>
            <Line label={tr('推理 / 代码 / 安全', 'Reasoning / code / safety')}>
              {valid ? [predicted.reasoning, predicted.coding, predicted.safety].join(' / ') : '—'}
            </Line>
            <Line label={tr('单序列 KV 预估', 'KV cache / sequence')}>
              {future ? decimal(future.kv, 3) + ' GB' : '—'}
            </Line>
            <Line
              label={
                tr('全程', 'Training ') +
                (s.fleet.cloud ? tr('云租', 'rent') : tr('满载电费', 'power')) +
                tr('估算', ' estimate')
              }
            >
              {valid ? yuan(power) : '—'}
            </Line>
            <Line label={tr('语料费 · 立即支付', 'Dataset · due now')} tone="total">
              {yuan(expense)}
            </Line>
          </div>
          {!valid ? (
            <Hint warn>
              {e.errors.map(x => (
                <div key={x}>{x}</div>
              ))}
            </Hint>
          ) : (
            warning && <Hint warn>{warning}</Hint>
          )}
          {e.warnings.length > 0 && (
            <details>
              <summary>
                {e.warnings.length} {tr('条工程提示', ' engineering notes')}
              </summary>
              {e.warnings.map(x => (
                <p key={x}>{x}</p>
              ))}
            </details>
          )}
          <div className="bottom stack tight">
            {!s.fleet.count ? (
              <NextLink onClick={() => open('fleet')}>{tr('前往算力中心', 'Go to compute')}</NextLink>
            ) : (
              <Command
                game={s}
                reason={lock}
                onClick={() => dispatch({ type: 'train', plan, name })}
                testid="start-training"
              >
                {tr('开始训练', 'Start training')}
              </Command>
            )}
            <div className="bar">
              <Link onClick={() => open('fleet')}>{tr('调整硬件', 'Edit hardware')}</Link>
              <Link onClick={() => open('product')}>
                {tr('现有模型 ·', 'Model library ·')}
                {s.models.length}
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
