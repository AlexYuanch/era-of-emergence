import { researchInfo } from '../../game/ages'
import { auditCost } from '../../game/business'
import { pct, yuan } from '../../game/format'
import { alias, defenseStage, defenses } from '../../game/world'
import type { Milestone } from '../../history'
import { tr } from '../../i18n'
import { TECHS } from '../../lab'
import type { PanelProps } from '../contracts'
import { Link } from '../Elements'

type Props = PanelProps & { item: Milestone }

// 同类方法可直接进入我方研发，不改变非价格事件的结算。
const related: Record<string, string> = {
  gpt: 'causal',
  bert: 'masked',
  rag: 'retrieve',
  flan: 'sft',
  instructgpt: 'rlhf',
  'glm-130b': 'multilingual',
  chatgpt: 'rlhf',
  chatglm: 'quant',
  o1: 'reasoning',
  'deepseek-r1': 'grpo',
  'llama-4': 'moe',
}
function ResearchAction({ game: s, dispatch, id }: Pick<PanelProps, 'game' | 'dispatch'> & { id: string }) {
  const tech = TECHS.find(t => t.id === id)
  if (!tech || s.ap < 1 || s.status !== 'playing') return null
  const r = researchInfo(s, tech)
  if (r.locked || r.cost > s.points) return null
  const name = alias(tech.name)
  return (
    <button className="btn minor" onClick={() => dispatch({ type: 'research', id: tech.id })}>
      {tr(
        '研究' + name + ' · ' + r.cost + ' 科研点 · 1 行动',
        'Research ' + name + ' · ' + r.cost + ' RP · 1 AP',
      )}
    </button>
  )
}

function Efficiency({ game: s, item, open, dispatch }: Props) {
  // 已超前自研的技术可见。分页论文早于游戏中的常规研发季一个季度。
  const ids = defenses(item)
  const options = TECHS.filter(
    t => ids.includes(t.id) && (t.turn <= s.turn || s.tech.includes(t.id) || item.id === 'pagedattention'),
  ).map(t => ({ tech: t, stage: defenseStage(s, t.id) }))
  if (!options.length)
    return <Link onClick={() => open('product')}>{tr('检查定价与毛利', 'Review prices and margins')}</Link>
  const { tech, stage } =
    options.find(o => o.stage === 'active') ??
    options.find(o => o.stage === 'deploy') ??
    options.find(o => o.stage !== 'research') ??
    options[0]
  const name = alias(tech.name)
  const from = pct(item.strength * 0.04)
  const to = pct(item.strength * 0.01)
  if (stage === 'active')
    return (
      <p>
        {tr(
          name + ' 已生效，降幅从 ' + from + ' 缩至 ' + to + '。',
          name + ' cuts the price drop from ' + from + ' to ' + to + '.',
        )}
      </p>
    )
  if (stage === 'deploy')
    return (
      <>
        <p>
          {tr(
            '已有兼容版本。切换上线可将本季降幅从 ' + from + ' 缩至 ' + to + '。',
            'A compatible model is ready. Switch to it to cut the price drop from ' +
              from +
              ' to ' +
              to +
              '.',
          )}
        </p>
        <Link onClick={() => open('product')}>{tr('切换线上版本', 'Switch live model')}</Link>
      </>
    )
  if (stage === 'training' || stage === 'train')
    return (
      <>
        <p>
          {stage === 'training'
            ? tr(
                name + ' 已用于在训版本，完成并上线后才生效。',
                name + ' is in training. It takes effect after deployment.',
              )
            : tr(
                '已掌握' + name + '，仍需训练并上线兼容模型。本季新训练赶不上本季结算。',
                name +
                  ' is researched. Train and deploy a compatible model. New runs finish too late for this quarter.',
              )}
        </p>
        <Link onClick={() => open('train')}>{tr('查看训练', 'View training')}</Link>
      </>
    )
  const r = researchInfo(s, tech)
  const names = options.map(o => alias(o.tech.name)).join(' / ')
  return (
    <>
      <p>
        {tr('应对技术 · ', 'Countermeasures · ')}
        {names}
        {options.length === 1 &&
          r.missing.length > 0 &&
          tr('。前置技术 · ', '. Requires ') + alias(r.missing.join(' / '))}
        {tech.id === 'mla' &&
          tr(
            '。需训练并上线采用 MLA 的生成模型才能缓解冲击。',
            '. Train and deploy a generative model with MLA to reduce the impact.',
          )}
      </p>
      <div className="row-left">
        {options.length === 1 && <ResearchAction game={s} dispatch={dispatch} id={tech.id} />}
        <Link onClick={() => open('research')}>{tr('查看科技树', 'View tech tree')}</Link>
      </div>
    </>
  )
}

export function Response(props: Props) {
  const { game: s, item, open, dispatch } = props
  const shortcut = related[item.id] && <ResearchAction {...props} id={related[item.id]} />
  switch (item.impact) {
    case 'efficiency':
      return <Efficiency {...props} />
    case 'quality':
      return (
        <div className="row-left">
          {shortcut}
          <Link onClick={() => open('train')}>{tr('比较训练方案', 'Compare training plans')}</Link>
        </div>
      )
    case 'open':
      return (
        <div className="row-left">
          {shortcut}
          <Link onClick={() => open('product')}>
            {tr('比较开放权重与订阅', 'Compare open weights and subscriptions')}
          </Link>
        </div>
      )
    case 'demand':
      return (
        <div className="row-left">
          {shortcut}
          <Link onClick={() => open(s.live === null ? 'product' : 'fleet')}>
            {s.live === null
              ? tr('查看产品发布', 'Review product launch')
              : tr('核对推理容量', 'Check serving capacity')}
          </Link>
        </div>
      )
    case 'supply':
      return (
        <Link onClick={() => open('fleet')}>
          {tr('重算租赁与采购成本', 'Compare rental and purchase costs')}
        </Link>
      )
    case 'capital':
      return (
        <Link onClick={() => open('capital')}>{tr('评估融资与稀释', 'Review funding and dilution')}</Link>
      )
    case 'talent':
      return <Link onClick={() => open('staff')}>{tr('核对招聘预算', 'Review hiring budget')}</Link>
    case 'regulation': {
      if (s.flags.includes('audit'))
        return (
          <p>
            {tr(
              '本季已审计，额外合规支出降低 75%。',
              'An audit cut extra compliance costs by 75% this quarter.',
            )}
          </p>
        )
      const cost = auditCost(s)
      return (
        <div className="row-left">
          {s.cash >= cost && s.ap > 0 && s.status === 'playing' && (
            <button className="btn minor" onClick={() => dispatch({ type: 'audit' })}>
              {tr('独立审计 · ' + yuan(cost) + ' · 1 行动', 'Audit · ' + yuan(cost) + ' · 1 AP')}
            </button>
          )}
          <Link onClick={() => open('product')}>{tr('查看合规与信任', 'Review compliance and trust')}</Link>
        </div>
      )
    }
  }
}
