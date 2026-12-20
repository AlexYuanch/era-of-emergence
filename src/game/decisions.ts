import { responsibilityPrompt, safeguards } from './responsibility'
import { tr } from '../i18n'
import type { Game, Decision } from './types'
import { liveModel } from './world'
import { pct, yuan } from './format'

export function promptFor(s: Game): Decision | undefined {
  if (s.turn >= s.expansionAt) {
    const historical = responsibilityPrompt(s)
    if (historical) return historical
  }
  const m = liveModel(s)
  const turn = s.turn
  const budget = Math.round(15000 + 0.08 * s.income)
  if (turn === 1)
    return {
      id: 'grad',
      title: tr('实验室的电话', 'A call from the lab'),
      body: tr(
        '导师发来一批已获授权的语料。你们出人，还是出钱？',
        'Your adviser has licensed a dataset. Contribute staff time or buy the labels?',
      ),
      choices: [
        { name: tr('联合标注', 'Label the data together'), effort: 1, points: 16 },
        { name: tr('购买标注成果', 'Buy the labeled data'), cost: 36000, points: 11 },
        { name: tr('暂不参与', 'Pass for now') },
      ],
    }
  if (turn === 4)
    return {
      id: 'pitch',
      title: tr('第一场路演', 'Your first pitch'),
      body: tr(
        '园区邀请初创团队做现场演示。投资人想看增长，工程师想把训练曲线的异常先解释清楚。',
        'It’s demo day on campus. Investors want to see growth. Your engineers want to explain a spike in the training curve first.',
      ),
      choices: [
        { name: tr('做一场现场演示', 'Give a live demo'), cost: budget, demand: 0.4, trust: 2 },
        { name: tr('留在机房复盘', 'Review the training run'), points: 8 },
        { name: tr('承接短期外包', 'Take a short contract'), cash: 60000, effort: 1 },
      ],
    }
  if (turn === 8)
    return {
      id: 'source',
      title: tr('语料来源质疑', 'A question of data rights'),
      body: tr(
        '合作方抽查一批早期文本的来源与授权记录。',
        'A partner wants to check the licenses for an early batch of text.',
      ),
      // 存档按序号重放。保留前三项，避免玩家在事件出现后用完资源而无法结算。
      choices: [
        { name: tr('补齐来源审查', 'Trace the licenses'), effort: 1, trust: 6 },
        { name: tr('委托第三方审计', 'Hire an independent auditor'), cost: budget, trust: 5 },
        { name: tr('下线争议样本', 'Remove the disputed samples'), points: -5, trust: 1 },
        { name: tr('不作回应', 'Decline to comment') },
      ],
    }
  if (turn === 12)
    return {
      id: 'grant',
      title: tr('联合算力计划', 'A shared cluster'),
      body: tr(
        '研究机构要组建跨校算力平台。参与的公司要为复现实验提供工程支持。',
        'Several universities are pooling their compute. They need industry partners to help researchers reproduce experiments.',
      ),
      choices: [
        { name: tr('派驻工程师', 'Assign an engineer'), effort: 1, points: 25 },
        { name: tr('贡献经费', 'Help fund the cluster'), cost: budget, points: 13, trust: 3 },
        { name: tr('继续自主研发', 'Keep research in-house') },
      ],
    }
  if (turn === 22)
    return {
      id: 'viral',
      title: tr('凌晨三点的流量峰值', 'A 3 a.m. traffic spike'),
      body: tr(
        '一夜之间，聊天机器人从技术圈走入了大众视野。客户希望明天就能嵌入对话界面。',
        'Chatbots went mainstream overnight. Customers want to add chat to their apps by tomorrow.',
      ),
      choices: [
        { name: tr('启动公测', 'Open a public beta'), cost: budget, demand: 0.7 },
        { name: tr('限制邀请名额', 'Limit invitations'), trust: 5, demand: -0.08 },
        { name: tr('分析对话样本', 'Analyze sample chats'), points: 14, effort: 1 },
      ],
    }
  if (turn === 28)
    return {
      id: 'cache',
      title: tr('长文本报价被压低', 'Long-context prices fall'),
      body:
        m?.tech.includes('mla') && m.route !== 'encoder'
          ? tr(
              '你们的潜在注意力已经减少了 KV 开销。客户希望把省下的预算用于更长的上下文。',
              'Your live model already uses MLA to cut KV cache costs. Customers want to spend the savings on longer contexts.',
            )
          : tr(
              '竞品用低维潜变量压缩 KV 缓存。推理团队和销售团队都在争取下一笔预算。',
              'A rival compresses the KV cache with low-dimensional latent vectors. Your inference and sales teams both want a bigger budget.',
            ),
      choices: [
        { name: tr('资助内核优化', 'Fund kernel optimization'), cost: budget, points: 26 },
        { name: tr('补贴迁移客户', 'Cover switching costs'), cost: budget, demand: 0.55 },
        { name: tr('保住现金流', 'Conserve cash'), trust: -2 },
      ],
    }
  if (turn === 34)
    return {
      id: 'agent',
      title: tr('智能体误操作', 'An agent misstep'),
      body: tr(
        '试点团队反馈，模型给出了正确计划，却对工具的执行结果判断失误。你准备如何扩展试点？',
        'In a pilot, the agent made the right plan but misread a tool’s output. How will you expand the trial?',
      ),
      choices: [
        { name: tr('增加人工复核', 'Add human review'), cost: budget, trust: 7 },
        {
          name: tr('暂停扩张，编写验证器', 'Pause expansion and build a verifier'),
          effort: 1,
          points: 24,
          demand: -0.08,
        },
        { name: tr('保留原有流程', 'Keep the current process'), trust: -4 },
      ],
    }
  if (![6, 15, 18, 20, 24, 26, 31, 36].includes(turn)) return
  // 每个随机池按季度轮换，事件和报价进入存档，避免读档刷新。
  const cases: Decision[] = [
    {
      id: 'talent',
      title: tr('核心人才邀约', 'A new adviser?'),
      body: tr(
        '一位熟悉分布式训练的工程师愿意做技术顾问。她希望团队允许公开部分实验结果。',
        'An engineer who specializes in distributed training offers to advise you. She’d like to publish some of the results.',
      ),
      choices: [
        { name: tr('联合署名', 'Publish together'), effort: 1, points: 19, trust: 3 },
        { name: tr('签订顾问合约', 'Hire her as a consultant'), cost: budget, points: 12 },
        { name: tr('暂时婉拒', 'Decline for now') },
      ],
    },
    {
      id: 'plugin',
      title: tr('平台分发机会', 'A featured spot'),
      body: tr(
        '一家开发者平台愿意推介你的工具。你可以支付渠道费，也可以开放现有的测评资料。',
        'A developer platform offers to feature your tool. You can pay a fee or share your evaluation results.',
      ),
      choices: [
        { name: tr('购买推荐位', 'Pay for placement'), cost: budget, demand: 0.62 },
        { name: tr('公开测评', 'Publish the results'), effort: 1, trust: 4, demand: 0.15 },
        { name: tr('保留现有渠道', 'Keep your current channels') },
      ],
    },
    {
      id: 'drift',
      title: tr('评测集污染', 'Benchmark contamination'),
      body: tr(
        '复现实验发现公开测试题与网页语料出现重叠。评测报告需要重新处理。',
        'While reproducing a result, the team finds public test questions in the web training data. The scores are now in doubt.',
      ),
      choices: [
        { name: tr('委托独立复核', 'Commission an independent review'), cost: budget, trust: 5 },
        { name: tr('重建评测集', 'Rebuild the test set'), effort: 1, points: 12 },
        { name: tr('撤回这次成绩', 'Withdraw the scores'), trust: -3 },
      ],
    },
    {
      id: 'price',
      title: tr('推理价格战', 'An inference price war'),
      body: tr(
        '同类接口突然降价，采购方要求重新报价。技术团队建议优先提升批处理效率。',
        'A rival just cut API prices. Buyers want a new quote. Your engineers want to improve batching first.',
      ),
      choices: [
        { name: tr('定向返还预算', 'Offer targeted rebates'), cost: budget, demand: 0.58 },
        { name: tr('投入性能测试', 'Run performance tests'), effort: 1, points: 18 },
        { name: tr('维持价格', 'Hold prices steady'), demand: -0.1 },
      ],
    },
    {
      id: 'latency',
      title: tr('客户的延迟报告', 'A latency complaint'),
      body: tr(
        '客户反映批量请求的尾延迟过高。单次请求的平均耗时看起来很正常。',
        'A customer reports high tail latency on batched requests. Average response times for individual requests look normal.',
      ),
      choices: [
        { name: tr('重做排队策略', 'Redesign the queue'), effort: 1, points: 9, trust: 4 },
        { name: tr('补发服务额度', 'Issue service credits'), cost: budget, trust: 5 },
        { name: tr('记录问题，下季处理', 'Log it for next quarter'), trust: -3 },
      ],
    },
    {
      id: 'college',
      title: tr('校企开源周', 'Open source week'),
      body: tr(
        '母校邀请你为学生提供训练环境。台下坐着一群即将毕业的学生，和当年的你一样。',
        'Your university asks you to set up a training environment for students. They’re weeks from graduation, just as you once were.',
      ),
      choices: [
        { name: tr('捐赠算力', 'Donate compute'), cost: budget, trust: 8 },
        { name: tr('亲自带工作坊', 'Lead a workshop'), effort: 1, points: 12, trust: 2 },
        { name: tr('寄去学习资料', 'Send study materials'), trust: 1 },
      ],
    },
    {
      id: 'contract',
      title: tr('定制合同', 'A custom contract'),
      body: tr(
        '客户愿意预付一笔服务费，但需要专门人手维护分支，近期产品迭代会受到影响。',
        'A customer will pay up front for a custom version. Maintaining a separate branch will slow your next release.',
      ),
      choices: [
        { name: tr('接受定制', 'Take the contract'), effort: 1, cash: budget * 2, demand: -0.12 },
        { name: tr('共建标准组件', 'Build a shared component'), points: 10 },
        { name: tr('改做公开演示', 'Give a public demo'), cost: budget, demand: 0.45 },
      ],
    },
    {
      id: 'data',
      title: tr('小语种的请求', 'A low-resource language'),
      body: tr(
        '一群远方的开发者提供了社区自建的低资源语料，但缺少用于验收质量的测试集。',
        'A developer community offers a corpus for a language with little training data. They have no test set to check its quality.',
      ),
      choices: [
        {
          name: tr('共建多语评测', 'Build a multilingual benchmark together'),
          effort: 1,
          trust: 3,
          points: 15,
        },
        { name: tr('赞助外部评测', 'Sponsor an external evaluation'), cost: budget, trust: 5, demand: 0.22 },
        { name: tr('等待社区更新', 'Wait for a community update') },
      ],
    },
  ]
  const offset = [6, 15, 18, 20, 24, 26, 31, 36].indexOf(turn)
  return cases[(offset * 3 + (s.seed >>> 0)) % cases.length]
}

export function rewards(c: Decision['choices'][number]) {
  const parts = []
  if (c.safeguard) parts.push('＋' + safeguards()[c.safeguard].title)
  if (c.audit) parts.push(tr('存量审计', 'Backlist audit'))
  if (c.dispute === 'pending') parts.push(tr('下季听证', 'Hearing next quarter'))
  if (c.effort) parts.push(tr('行动点 −', 'AP −') + c.effort)
  if (c.cost) parts.push('−' + yuan(c.cost))
  if (c.cash) parts.push('+' + yuan(c.cash))
  if (c.trust) parts.push(tr('信任 ', 'Trust ') + (c.trust > 0 ? '+' : '') + c.trust)
  if (c.points) parts.push(tr('科研点 ', 'RP ') + (c.points > 0 ? '+' : '') + c.points)
  if (c.demand) parts.push(tr('需求 ', 'Demand ') + (c.demand > 0 ? '+' : '') + pct(c.demand))
  return parts.join(' · ') || tr('不消耗资源', 'No cost')
}
