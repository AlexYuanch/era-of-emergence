import { Provenance } from '../Provenance'
import { useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { tr } from '../../i18n'
import { TECHS, type Parallel } from '../../lab'
import { FINAL_TURN, comma, decimal, modes, pct, tokenCount, when, yuan } from '../../game/format'
import { quoteTune } from '../../game/post'
import { outlook } from '../../game/business'
import type { Recipe } from '../../game/types'
import { Command, Hint, KeyStat, Line, Link, Pick, Segmented } from '../Elements'
import type { PanelProps } from '../contracts'

export function Tune({ game: s, dispatch, open, children }: PanelProps & { children: ReactNode }) {
  const [id, setId] = useState(s.live ?? s.models.at(-1)!.id)
  const [name, setName] = useState('')
  const [recipe, setRecipe] = useState<Recipe>('align')
  const parent = s.models.find(x => x.id === id) ?? s.models.at(-1)!
  const [parallel, setParallel] = useState<Parallel>(parent.parallel)
  const { job, status, error, added, samples, multiplier } = quoteTune(s, parent, recipe, parallel, name)
  const updated = job.model
  const f = outlook({ ...s, job, cash: s.cash - job.cost })
  const valid =
    added.length > 0 &&
    status.e.ok &&
    (recipe === 'align' || (parent.route !== 'encoder' && parent.tech.includes('sft')))
  const scores = [
    ['quality', tr('综合能力', 'Capability')],
    ['reasoning', tr('推理', 'Reasoning')],
    ['coding', tr('代码', 'Coding')],
    ['safety', tr('安全', 'Safety')],
  ] as const
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack">
          <h3>
            {tr('复用已有权重', 'Reuse a checkpoint')}
            <Link onClick={() => open('research')}>{tr('研究新方法', 'Research methods')}</Link>
          </h3>
          <Pick
            label={tr('基座', 'Base model')}
            value={parent.id}
            onChange={value => {
              setId(value)
              setParallel(s.models.find(x => x.id === value)!.parallel)
            }}
            options={[...s.models]
              .reverse()
              .map(m => [m.id, m.name + ' · ' + m.params + 'B · ' + comma(m.context)])}
          />
          <Provenance game={s} model={updated} facility={f.facility} visit={() => open('center')} />
          <label className="field">
            <span>{tr('新版本代号', 'New version name')}</span>
            <input
              value={name}
              maxLength={22}
              onChange={e => setName(e.target.value)}
              placeholder={'FC-' + String(s.models.length + 1).padStart(2, '0')}
            />
          </label>
          <div className="stack tight">
            <Segmented
              label={tr('后训练方向', 'Post-training objective')}
              value={recipe}
              onChange={setRecipe}
              options={[
                ['align', tr('任务与偏好', 'Task & preference')],
                ['reason', tr('推理强化', 'Reasoning')],
              ]}
            />
            <p>
              {recipe === 'align'
                ? tr(
                    '增量应用下游微调、检索增强、SFT、RLHF 或 DPO，提升任务适配和安全表现。',
                    'Apply newly researched fine-tuning, retrieval, SFT, RLHF or DPO to improve task fit and safety.',
                  )
                : tr(
                    '基座须具备 SFT。加入思维链、过程验证、GRPO 或推理时扩展。额外采样会占用训练算力。',
                    'Requires an SFT checkpoint. Add reasoning demonstrations, verification, GRPO or test-time scaling. Rollouts use extra compute.',
                  )}
            </p>
          </div>
          <div className="stack tight">
            <h4>{tr('新增方法', 'New methods')}</h4>
            <div className="row-left">
              {added.length ? (
                added.map(k => (
                  <span className="tag mark" key={k}>
                    {TECHS.find(x => x.id === k)!.name}
                  </span>
                ))
              ) : (
                <p>{tr('没有可加入此版本的新方法。', 'No new methods available for this checkpoint.')}</p>
              )}
            </div>
          </div>
          <Pick
            label={tr('并行策略', 'Parallelism')}
            value={parallel}
            options={(['dp', 'shard', 'zero'] as const).map(k => [k, modes[k]])}
            onChange={setParallel}
          />
          {children}
          <Hint>
            {tr(
              '保留原参数、架构、预训练语料和上下文。可使用新系统优化，无法给旧权重直接补装 MLA 等新结构。新版本完成后须单独上线。',
              'Weights keep their architecture, pretraining data and context length. New kernels can help, but changes like MLA require a new base. Launch the upgraded version separately.',
            )}
          </Hint>
        </section>
        <aside className="summary stack">
          <h3>
            {tr('能力对照', 'Projected scores')}
            <small>
              {parent.name} <ArrowRight size={12} /> {updated.name}
            </small>
          </h3>
          <div>
            {scores.map(([k, label]) => (
              <Line key={k} label={label}>
                {parent[k]}　→　{valid ? updated[k] : '—'}
              </Line>
            ))}
          </div>
          <div className="grid2">
            <KeyStat label={tr('所需季度', 'Quarters needed')}>{valid ? status.left : '—'}</KeyStat>
            <KeyStat label={tr('单颗显存', 'Memory / chip')}>{decimal(status.e.vram, 2)} GB</KeyStat>
          </div>
          <div>
            <Line label={tr('标注与筛选词元', 'Curated tokens')}>
              {valid ? tokenCount(samples * 1e9) : '—'}
            </Line>
            <Line label={tr('采样计算倍率', 'Rollout multiplier')}>{valid ? multiplier + '×' : '—'}</Line>
            <Line label={tr('预估训练量', 'Training compute')}>
              {valid ? status.e.flops.toExponential(2) + ' FLOPs' : '—'}
            </Line>
            {s.live && (
              <Line label={tr('线上服务满足率', 'Live demand served')}>{valid ? pct(f.sla, 1) : '—'}</Line>
            )}
            <Line label={tr('完工时间', 'Ready at close')}>
              {valid ? when(s.turn + status.left - 1) : '—'}
            </Line>
            <Line label={tr('标注评测费 · 即付', 'Data & evaluation · due now')} tone="total">
              {valid ? yuan(job.cost) : '—'}
            </Line>
          </div>
          {valid && (f.cashEnd < 0 || s.turn + status.left > FINAL_TURN + 1) && (
            <Hint warn>
              {f.cashEnd < 0
                ? tr('季末可能破产。', 'Cash may run out this quarter.')
                : tr('预计无法在终局前完工。', 'This job will miss the deadline.')}
            </Hint>
          )}
          <div className="bottom stack tight">
            <Command
              game={s}
              reason={error}
              testid="start-tune"
              onClick={() => dispatch({ type: 'tune', parent: parent.id, recipe, parallel, name })}
            >
              {tr('启动后训练', 'Start post-training')}
            </Command>
            <Link onClick={() => open('fleet')}>{tr('调整硬件', 'Edit hardware')}</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
