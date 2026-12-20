import { labels, tr } from '../i18n'
import { TECHS, researchCost, type Tech } from '../lab'
import { benchmark, liveModel } from './world'
import { FINAL_TURN, when } from './format'
import type { Charter, Game, Path, Victory } from './types'

export const ages = [
  {
    start: 0,
    end: 10,
    numeral: 'I',
    get name() {
      return tr('注意力时代', 'Attention Age')
    },
    get motto() {
      return tr(
        '复现论文，找到第一批愿意付费的用户。',
        'Reproduce the paper’s results and find your first paying users.',
      )
    },
  },
  {
    start: 11,
    end: 21,
    numeral: 'II',
    get name() {
      return tr('规模时代', 'Scaling Age')
    },
    get motto() {
      return tr(
        '参数规模攀升，集群效率与语料质量决定你的上限。',
        'Models are growing. Cluster efficiency and data quality now determine how far you can scale.',
      )
    },
  },
  {
    start: 22,
    end: 29,
    numeral: 'III',
    get name() {
      return tr('对话时代', 'Chat Age')
    },
    get motto() {
      return tr(
        '模型开始直面大众。用户在乎回答质量，也在乎等待时间。',
        'Chat goes mainstream. Users care as much about wait times as they do about answer quality.',
      )
    },
  },
  {
    start: 30,
    end: 38,
    numeral: 'IV',
    get name() {
      return tr('推理时代', 'Reasoning Age')
    },
    get motto() {
      return tr(
        '竞争转向推理成本与可靠性。留出足够的季度完成决胜项目。',
        'Compete on inference cost and reliability. Allow enough time to finish your victory projects.',
      )
    },
  },
]
export const gradeTitles = labels(
  { founding: '创业起步', golden: '黄金时代', steady: '稳步发展', catchup: '技术追赶' },
  { founding: 'Founding', golden: 'Golden age', steady: 'Steady growth', catchup: 'Catch-up' },
)
export const gradeEffects = labels(
  {
    founding: '开局获得 15 科研点，每季有 3 个行动点。',
    golden: '上一时代目标全部完成。本时代每季多 1 个行动点。',
    steady: '上一时代完成 2–3 项目标。一次获得 20 科研点。',
    catchup: '上一时代完成不足 2 项。本时代已公开技术的研发费用减少 25%。',
  },
  {
    founding: 'Start with 15 RP and 3 AP per quarter.',
    golden: 'You met all four goals in the last age. Gain 1 extra AP per quarter this age.',
    steady: 'You met 2–3 goals in the last age and earned a one-time bonus of 20 RP.',
    catchup:
      'You met fewer than 2 goals in the last age. This age, save 25% on research into published technologies.',
  },
)
export const charters: Record<Charter, { name: string; desc: string }> = {
  academy: labels(
    { name: '产学联合', desc: '每季科研点增加 35%，新训练的数据成本降低 20%。' },
    {
      name: 'University partnership',
      desc: 'Earn 35% more RP each quarter. Pay 20% less for data on new training runs.',
    },
  ),
  infrastructure: labels(
    { name: '算力联盟', desc: '新购设备、云租金与电费降低 15%。' },
    { name: 'Compute alliance', desc: 'Save 15% on new hardware, cloud rentals and electricity.' },
  ),
  community: labels(
    { name: '开发者计划', desc: '新增需求提高 25%。有用户且需求满足率超过 95% 时，每季额外增加 1 信任。' },
    {
      name: 'Developer program',
      desc: 'New demand rises 25%. Gain 1 extra Trust per quarter with active users and over 95% of demand met.',
    },
  ),
}
export function ageAt(t: number) {
  return ages.findIndex(a => a.end >= t)
}
export function maxAP(s: Game) {
  return s.age.grade === 'golden' ? 4 : 3
}
export type GoalTab = 'fleet' | 'train' | 'product' | 'research' | 'staff' | 'capital' | 'race'
type Goal = [label: string, tab: GoalTab, achieved: boolean]
export function goals(s: Game, i = s.age.index) {
  const h = s.high
  const options: Goal[][] = [
    [
      [tr('配置首批芯片', 'Set up your first chips'), 'fleet', h.cards > 0],
      [tr('完成模型训练', 'Train a model'), 'train', !!s.models.length],
      [tr('发布首个模型', 'Launch a model'), 'product', s.live !== null],
      [tr('获得 1,000 名用户', 'Reach 1,000 users'), 'product', h.users >= 1000],
    ],
    [
      [tr('建成 8 芯片集群', 'Build an 8-chip cluster'), 'fleet', h.cards >= 8],
      [tr('掌握 10 项技术', 'Research 10 technologies'), 'research', s.tech.length >= 10],
      [tr('训练 1B 级模型', 'Train a 1B model'), 'train', h.params >= 1],
      [tr('单季营收达 500 万', 'Reach ¥5M in quarterly revenue'), 'product', h.revenue >= 5e6],
    ],
    [
      [tr('模型能力达到 70', 'Raise capability to 70'), 'train', h.quality >= 70],
      [tr('用户达到 500 万', 'Reach 5M users'), 'product', h.users >= 5e6],
      [tr('信任达到 80', 'Reach 80 Trust'), 'product', h.reputation >= 80],
      [tr('完成一项里程碑工程', 'Finish a project stage'), 'race', Object.values(s.stages).some(n => n > 0)],
    ],
    [
      [tr('研究 24 项技术', 'Research 24 technologies'), 'research', s.tech.length >= 24],
      [tr('模型能力达到 90', 'Raise capability to 90'), 'train', h.quality >= 90],
      [tr('季度营收达 100 亿', 'Reach ¥10B in quarterly revenue'), 'product', h.revenue >= 1e10],
      [tr('完成一条胜利路线', 'Finish a victory track'), 'race', Object.values(s.stages).includes(3)],
    ],
  ]
  return options[i].map(([label, tab, achieved], index) => ({ label, tab, achieved, index }))
}
export function syncGoals(s: Game) {
  s.age.goals = goals(s)
    .filter(x => x.achieved)
    .map(x => x.label)
}
export function advanceAge(s: Game) {
  const index = ageAt(s.turn)
  if (s.age.index === index) return
  const score = s.age.goals.length
  s.age = {
    index,
    scores: [...s.age.scores, score],
    goals: [],
    grade: score === 4 ? 'golden' : score >= 2 ? 'steady' : 'catchup',
  }
  if (s.age.grade === 'steady') s.points += 20
  syncGoals(s)
}

export function researchInfo(s: Game, tech: Tech) {
  const boosts: Record<string, [string, boolean]> = {
    ddp: [tr('用上 4 颗芯片', 'Set up 4 chips'), s.high.cards >= 4],
    mixed: [tr('累计完成两次训练', 'Complete 2 training runs'), s.models.length >= 2],
    finetune: [tr('发布首个模型', 'Launch a model'), s.live !== null],
    filter: [tr('积累千名用户', 'Reach 1,000 users'), s.high.users >= 1000],
    zero: [tr('训练 0.35B 级模型', 'Train a model with 350M+ parameters'), s.high.params >= 0.35],
    rope: [
      tr('完成 2K 上下文训练', 'Train a model with a 2K context'),
      s.models.some(m => m.context >= 2048),
    ],
    quant: [tr('获得一万用户', 'Reach 10K users'), s.high.users >= 1e4],
    sft: [tr('信任达到 70', 'Reach 70 Trust'), s.high.reputation >= 70],
    flash: [
      tr('训练 4K 上下文模型', 'Train a model with a 4K context'),
      s.models.some(m => m.context >= 4096),
    ],
    gqa: [tr('获得百万用户', 'Reach 1M users'), s.high.users >= 1e6],
    mla: [
      tr('发布 8K 以上的生成模型', 'Launch a generative model with at least 8K context'),
      s.models.some(m => m.route !== 'encoder' && m.context >= 8192 && s.released.includes(m.id)),
    ],
    grpo: [
      tr('训练出推理分数 72 的模型', 'Train a model with a reasoning score of 72+'),
      s.models.some(m => m.reasoning >= 72),
    ],
    paging: [tr('使用 32 颗芯片', 'Set up 32 chips'), s.high.cards >= 32],
    experts: [tr('完成 MoE 训练', 'Train an MoE model'), s.models.some(m => m.route === 'moe')],
    verify: [tr('开放两个版本权重', 'Release open weights for 2 models'), s.openModels.length >= 2],
    synthetic: [tr('代码能力达到 65', 'Reach a coding score of 65'), s.models.some(m => m.coding >= 65)],
  }
  const boost = boosts[tech.id]
  const known = s.tech.includes(tech.id)
  const missing = tech.requires
    .filter(id => !s.tech.includes(id))
    .map(id => TECHS.find(x => x.id === id)!.name)
  const base = researchCost(tech, s.turn)
  const catching = s.age.grade === 'catchup' && tech.turn <= s.turn
  const cost = Math.ceil(base * (boost?.[1] ? 0.6 : 1) * (catching ? 0.75 : 1))
  const locked = known
    ? tr('已掌握', 'Already researched')
    : s.historical && tech.turn > s.turn
      ? tr(when(tech.turn) + ' 起可研究', 'Research opens in ' + when(tech.turn))
      : tech.turn > s.turn + 8
        ? tr(when(tech.turn - 8) + ' 起可超前研究', 'Early research opens in ' + when(tech.turn - 8))
        : missing.length > 0
          ? tr('前置技术 · ', 'Requires ') + missing.join(tr('、', ', '))
          : ''
  return { boost, base, cost, catching, known, missing, locked }
}

export const paths: Path[] = ['science', 'ecosystem', 'commerce']
export const victoryNames: Record<Victory, string> = labels(
  { value: '估值胜利', science: '科技胜利', ecosystem: '生态胜利', commerce: '商业胜利' },
  {
    value: 'Valuation victory',
    science: 'Science victory',
    ecosystem: 'Ecosystem victory',
    commerce: 'Business victory',
  },
)
export const epilogues: Record<Victory | 'bankrupt' | 'survived', { title: string; body: string }> = {
  value: labels(
    {
      title: '世界第一的 AI 公司',
      body: '你用家里的五十万元换来了一张通向未来的门票。九年后，资本市场给出的答案超过了所有对手。',
    },
    {
      title: 'The world’s most valuable AI company',
      body: 'Your family gave you ¥500,000 to get started. Nine years later, investors value your company above every rival.',
    },
  ),
  science: labels(
    {
      title: '边界之外',
      body: '跨越多轮独立评测后，你们写下了新一代模型的技术标准。今天，一所大学的毕业生正在复现你的论文。',
    },
    {
      title: 'Beyond the frontier',
      body: 'After several rounds of independent testing, your team set the standard for a new generation of models. Somewhere today, a new graduate is trying to reproduce your results.',
    },
  ),
  ecosystem: labels(
    {
      title: '世界共同维护的模型',
      body: '你们开放的权重成为全球开发者的起点。陌生人在远方修复了一个错误，这次提交已经抵达亿万台设备。',
    },
    {
      title: 'A model the world maintains',
      body: 'Developers around the world build on the weights you released. A bug fix from someone you’ve never met now runs on hundreds of millions of devices.',
    },
  ),
  commerce: labels(
    {
      title: '智能基础设施',
      body: '从第一笔付费请求到遍布行业的生产系统，你们把实验室里的能力变成了日常服务。',
    },
    {
      title: 'AI in everyday use',
      body: 'It started with a single paid request. Today, companies across industries rely on what your team built in the lab to keep their systems running.',
    },
  ),
  bankrupt: labels(
    {
      title: '最后一张账单',
      body: '季度结算后公司失去支付能力，机房停止运转。看看最后几季的支出，下次为训练与获客留出更多周转余地。',
    },
    {
      title: 'The last bill',
      body: 'At quarter end, you couldn’t pay the bills. The servers fell silent. Review your recent expenses and leave more cash for training and customer acquisition next time.',
    },
  ),
  survived: labels(
    {
      title: '仍在场上',
      body: '公司走到了 2026 年底，仍有对手在前方。回看营收和能力的拐点，找找哪些投资可以提前一季。',
    },
    {
      title: 'Still in the race',
      body: 'You made it to the end of 2026 with rivals still ahead. Look back at the biggest shifts in revenue and model capability. Which investments could you have made a quarter earlier?',
    },
  ),
}
export interface Stage {
  title: string
  cost: number
  duration: number
  turn: number
  gates: [name: string, met: boolean][]
}
export function stages(s: Game): Record<Path, Stage[]> {
  const m = liveModel(s)
  const a = s.models
  return {
    science: [
      {
        title: tr('分布式训练验证', 'Distributed training validation'),
        cost: 5e6,
        duration: 2,
        turn: 11,
        gates: [
          [tr('模型能力 ≥ 48', 'Model capability ≥ 48'), s.high.quality >= 48],
          [tr('集群 ≥ 8 颗芯片', 'Cluster size ≥ 8 chips'), s.fleet.count >= 8],
          [tr('掌握 10 项技术', 'Research 10 technologies'), s.tech.length >= 10],
        ],
      },
      {
        title: tr('推理基准实验室', 'Reasoning benchmark lab'),
        cost: 2e8,
        duration: 2,
        turn: 22,
        gates: [
          [
            tr('同一模型能力 ≥ 72、推理 ≥ 68', 'One model with capability ≥ 72 and reasoning ≥ 68'),
            a.some(x => x.quality >= 72 && x.reasoning >= 68),
          ],
          [tr('掌握过程验证器', 'Unlock the process verifier'), s.tech.includes('verify')],
        ],
      },
      {
        title: tr('通用能力联合评测', 'Joint capability evaluation'),
        cost: 3e9,
        duration: 3,
        turn: 30,
        gates: [
          [
            tr(
              '同一模型能力 ≥ 92、推理 ≥ 92、安全 ≥ 76',
              'One model with capability ≥ 92, reasoning ≥ 92 and safety ≥ 76',
            ),
            a.some(x => x.quality >= 92 && x.reasoning >= 92 && x.safety >= 76),
          ],
          [tr('团队 ≥ 80 人', 'Team size ≥ 80'), s.team >= 80],
        ],
      },
    ],
    ecosystem: [
      {
        title: tr('开放模型仓库', 'Open model repository'),
        cost: 1e6,
        duration: 1,
        turn: 11,
        gates: [
          [tr('已开放 2 个不同模型', 'Release open weights for 2 distinct models'), s.openModels.length >= 2],
          [tr('信任 ≥ 60', 'Trust ≥ 60'), s.trust >= 60],
        ],
      },
      {
        title: tr('社区开发者大会', 'Developer conference'),
        cost: 6e7,
        duration: 2,
        turn: 22,
        gates: [
          [tr('累计开放服务 ≥ 1,000 万人季', 'Open usage ≥ 10M user-quarters'), s.openUsers >= 1e7],
          [
            tr('开放中且能力 ≥ 65', 'Live open model with capability ≥ 65'),
            s.channel === 'open' && (m?.quality ?? 0) >= 65,
          ],
        ],
      },
      {
        title: tr('全球开放模型联盟', 'Global open model alliance'),
        cost: 1e9,
        duration: 3,
        turn: 30,
        gates: [
          [tr('累计开放服务 ≥ 5 亿人季', 'Open usage ≥ 500M user-quarters'), s.openUsers >= 5e8],
          [tr('已开放 5 个不同模型', 'Release open weights for 5 distinct models'), s.openModels.length >= 5],
          [tr('信任 ≥ 88', 'Trust ≥ 88'), s.trust >= 88],
          [
            tr('开放中且能力 ≥ 84', 'Live open model with capability ≥ 84'),
            s.channel === 'open' && (m?.quality ?? 0) >= 84,
          ],
        ],
      },
    ],
    commerce: [
      {
        title: tr('企业交付网络', 'Enterprise delivery network'),
        cost: 8e6,
        duration: 2,
        turn: 11,
        gates: [
          [tr('上季营收 ≥ 800 万', 'Last quarter’s revenue ≥ ¥8M'), s.income >= 8e6],
          [tr('累计盈利 ≥ 3 季', 'Profitable quarters ≥ 3'), s.profitable >= 3],
        ],
      },
      {
        title: tr('全球结算体系', 'Global payments network'),
        cost: 3e8,
        duration: 2,
        turn: 22,
        gates: [
          [tr('完成 IPO', 'Complete an IPO'), s.capital.listed],
          [tr('上季营收 ≥ 10 亿', 'Last quarter’s revenue ≥ ¥1B'), s.income >= 1e9],
          [tr('上季毛利率 ≥ 50%', 'Last quarter’s gross margin ≥ 50%'), s.margin >= 0.5],
        ],
      },
      {
        title: tr('行业基础设施', 'Industry infrastructure'),
        cost: 6e9,
        duration: 2,
        turn: 30,
        gates: [
          [tr('上季营收 ≥ 210 亿', 'Last quarter’s revenue ≥ ¥21B'), s.income >= 21e9],
          [tr('累计盈利 ≥ 12 季', 'Profitable quarters ≥ 12'), s.profitable >= 12],
          [tr('创始人持股 ≥ 25%', 'Founder stake ≥ 25%'), s.capital.founder >= 0.25],
          [tr('信任 ≥ 80', 'Trust ≥ 80'), s.trust >= 80],
        ],
      },
    ],
  }
}
/** Work is paid for on kickoff and continues during that same quarter.
 * This calendar is a lower bound. The player must still meet every gate. */
export function projectSchedule(s: Game, path: Path) {
  const active = s.project?.path === path
  const todo = stages(s)[path].slice(s.stages[path] + Number(active))
  const buildTime = todo.reduce((total, stage) => total + stage.duration, 0)
  const cost = todo.reduce((total, stage) => total + stage.cost, 0)
  const work = buildTime + (active ? s.project!.remaining : 0)
  const latestStart = todo.length ? FINAL_TURN + 1 - buildTime : null
  // An AP shortage delays a new start. An existing construction job already blocks the slot.
  const firstFree = s.turn + (s.project?.remaining ?? Number(s.ap === 0))
  const finish = todo.reduce((turn, stage) => Math.max(turn, stage.turn) + stage.duration, firstFree) - 1
  return {
    work,
    cost,
    latestStart,
    finish: work ? finish : null,
    tooLate: work > 0 && (s.status !== 'playing' || finish > FINAL_TURN),
  }
}

export function projectLock(s: Game, path: Path) {
  const stage = stages(s)[path][s.stages[path]]
  if (!stage) return tr('路线已完成', 'Track complete')
  if (s.project) return tr('已有项目在建', 'A project is already underway')
  if (s.turn < stage.turn) return tr(when(stage.turn) + ' 开放', 'Opens in ' + when(stage.turn))
  if (s.turn + stage.duration > FINAL_TURN + 1) return tr('剩余季度不足', 'Not enough quarters left')
  if (stage.gates.some(([, ok]) => !ok)) return tr('尚未达成启动条件', 'Meet all requirements to start')
  if (s.cash < stage.cost) return tr('现金不足', 'Not enough cash')
  if (s.ap < 1) return tr('本季行动点不足', 'Not enough AP this quarter')
  return ''
}
export function victories(s: Game, value: number) {
  const routes: Victory[] = []
  if (s.cash < 0) return routes
  if (value > benchmark(FINAL_TURN, s.expert)) routes.push('value')
  return routes.concat(paths.filter(k => s.stages[k] === 3))
}
