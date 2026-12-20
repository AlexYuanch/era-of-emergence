import { history, type Milestone } from '../history'
import { rivalValue } from '../finance'
import { labels, tr } from '../i18n'
import { localizeEvent } from '../i18n/history'
import type { Game, Release } from './types'
import { cap, decimal, pct } from './format'

/** 游戏界面使用化名。仅引文和底层数据保存实际发布者。 */
const substitutions: [RegExp, string, string?][] = [
  [/DeepSeek/gi, 'DeekSeep'],
  [/深度求索/g, '深度索求', 'DeekSeep'],
  [/GPT/gi, 'GTP'],
  [/OpenAI/gi, 'OpenIA'],
  [/Claude/gi, 'Cdelau'],
  [/Anthropic/gi, 'Anthorpic'],
  [/GLM/gi, 'GML'],
  [/Zhipu( AI)?|智谱(华章)?/gi, '谱智', 'Zhupi'],
  [/Kimi/gi, 'Miki'],
  [/Moonshot( AI)?|月之暗面/gi, '月之背面', 'Moonhsot'],
  [/Google/g, 'Goolge'],
  [/谷歌/g, '歌谷', 'Goolge'],
  [/DeepMind/gi, 'DepeMind'],
  [/Gemini/gi, 'Gemni'],
  [/Meta\b/g, 'Mtea'],
  [/Llama/gi, 'Lamma'],
  [/BERT/g, 'BRET'],
  [/T5\b/g, 'T-5'],
  [/Mistral/gi, 'Misrtal'],
  [/Mixtral/gi, 'Mixrtal'],
  [/Qwen/gi, 'Qewn'],
  [/通义千问/g, '通义万问', 'Qewn'],
  [/Alibaba|阿里巴巴|阿里/g, '阿厘', 'Alibbaa'],
  [/Microsoft/g, 'Microsfot'],
  [/微软/g, '软微', 'Microsfot'],
  [/Codex/g, 'Cdoex'],
  [/Bard\b/g, 'Brad'],
  [/Haiku/g, 'Hakiu'],
  [/Sonnet/g, 'Sonnte'],
  [/Opus/g, 'Oups'],
  [/Mythos/gi, 'Myhtos'],
  [/Fable/gi, 'Falbe'],
  [/Astra/g, 'Asrta'],
  [/Luna/g, 'Luan'],
  [/Terra/g, 'Tera'],
  [/\bSol\b/g, 'Slo'],
  [/Whisper/g, 'Whispre'],
  [/Ministral/g, 'Minisrtal'],
  [/Muse Spark/g, 'Mues Spark'],
  [/CLIP/g, 'CILP'],
  [/\bo([134])\b/g, 'ø$1'],
  [/\bANT\b/g, 'ATN'],
  [/Facebook/g, 'Faceblok'],
  [/Antigravity/g, 'Antigravtiy'],
  [/Chinchilla/g, 'Chinchila'],
  [/Gopher/g, 'Gohper'],
  [/BLOOM/g, 'BLOMO'],
  [/\bOPT\b/g, 'OTP'],
  [/XLNet/g, 'LXNet'],
  [/ELMo/g, 'EMLo'],
  [/\bFLAN\b/g, 'FALN'],
  [/Scout/g, 'Scuot'],
  [/Maverick/g, 'Mavreick'],
  [/Speciale/g, 'Specaile'],
  [/Huawei/g, 'Hwauei'],
  [/New York Times/g, 'New York Ledger'],
  [/纽约时报/g, '纽约纪事报'],
  [/Azure/g, 'Azrue'],
]
export function alias(text: string) {
  return substitutions.reduce((x, [pattern, name, en]) => x.replace(pattern, en ? tr(name, en) : name), text)
}
/** 旧新闻里保留发布当时的名称。2021 Q4 起榜单才使用新名称。 */
export function actorName(actor: string, turn: number) {
  return alias(actor === 'Meta' && turn < 18 ? 'Facebook AI' : actor)
}
function normalize(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s._–—-]/g, '')
}
export function archiveMatch(item: Milestone, query: string) {
  if (!query.trim()) return true
  const local = localizeEvent(item)
  const original = [item.actor, item.title, item.body, item.date, local.actor, local.title, local.body].join(
    ' ',
  )
  const displayed = actorName(local.actor, item.turn) + ' ' + alias(original)
  const q = normalize(query)
  return normalize(displayed).includes(q) || normalize(original).includes(q)
}
export function events(turn: number) {
  return history
    .filter(e => e.turn === turn)
    .sort(
      (a, b) =>
        Number(!!a.topic) - Number(!!b.topic) || b.strength - a.strength || a.date.localeCompare(b.date),
    )
    .map(localizeEvent)
}
export const topicNames = labels(
  {
    compute: '算力迭代',
    storage: '数据中心',
    data: '训练数据',
    ethics: '伦理与隐私',
    court: '法律案件',
    experiment: '研究前沿',
    platform: '行业应用',
  },
  {
    compute: 'Hardware',
    storage: 'Data centers',
    data: 'Training data',
    ethics: 'Ethics & privacy',
    court: 'Legal cases',
    experiment: 'Research',
    platform: 'Industry applications',
  },
)
export const impactNames = labels(
  {
    quality: '能力竞赛',
    efficiency: '降价压力',
    open: '开放生态',
    demand: '市场扩张',
    supply: '供货紧张',
    regulation: '合规要求',
    capital: '投资热潮',
    talent: '人才争夺',
  },
  {
    quality: 'Capability race',
    efficiency: 'Price pressure',
    open: 'Open weights',
    demand: 'Market growth',
    supply: 'Supply squeeze',
    regulation: 'Compliance',
    capital: 'Investment',
    talent: 'Hiring',
  },
)

const responses: Record<string, string[]> = {
  chatglm2: ['gqa', 'mla'],
  mooncake: ['paging', 'pipeline'],
  moba: ['sparse'],
  'deepseek-disk-cache': ['paging'],
  'glm-5': ['sparse'],
  'glm-53-flash': ['sparse'],
  mqa: ['gqa', 'mla'],
  flashattention: ['flash'],
  gqa: ['gqa', 'mla'],
  zero: ['zero'],
  'mixed-precision': ['mixed'],
  chinchilla: ['scale'],
  megatron: ['pipeline', 'ddp'],
  'deepseek-v2': ['mla'],
  'deepseek-v3': ['fp8', 'experts'],
  'deepseek-v32-exp': ['sparse'],
  'deepseek-v4': ['compress', 'sparse'],
  'gpt-6-cache': ['paging'],
  switch: ['moe'],
  pagedattention: ['paging'],
  'deepseek-r1': ['grpo', 'reasoning'],
}
const builtIn = new Set(['gqa', 'mla', 'moe', 'sparse', 'scale', 'compress', 'experts', 'grpo', 'reasoning'])
export function defenses(event: Milestone) {
  return responses[event.id] ?? (event.impact === 'efficiency' ? ['quant', 'paging', 'speculate'] : [])
}
function applies(s: Game, k: string, m: Release | undefined) {
  if (
    ['mla', 'gqa', 'compress', 'speculate', 'paging', 'grpo', 'reasoning'].includes(k) &&
    m?.route === 'encoder'
  )
    return false
  if (['moe', 'experts'].includes(k) && m?.route !== 'moe') return false
  return (builtIn.has(k) ? m?.tech : s.tech)?.includes(k)
}
export function protectedBy(s: Game, event: Milestone) {
  const m = liveModel(s)
  return defenses(event).find(k => applies(s, k, m))
}
/** 复用结算判定。训练中的模型和已完成但未上线的模型都不能给本季提前减免。 */
export function defenseStage(s: Game, k: string) {
  if (applies(s, k, liveModel(s))) return 'active'
  if (!s.tech.includes(k)) return 'research'
  if (s.models.some(m => applies(s, k, m))) return 'deploy'
  if (s.job && applies(s, k, s.job.model)) return 'training'
  return 'train'
}
export function effectText(event: Milestone, s: Game) {
  if (event.topic) return topicNames[event.topic]
  const k = event.strength
  const blocked = protectedBy(s, event)
  switch (event.impact) {
    case 'quality':
      return tr('市场能力门槛 +', 'Market bar +') + decimal(k * 0.8)
    case 'efficiency':
      return (
        (blocked ? tr('已缓解 · ', 'Reduced · ') : '') +
        tr('服务单价 −', 'Service rate −') +
        pct(k * (blocked ? 0.01 : 0.04))
      )
    case 'open':
      return (
        tr('开放需求 +', 'Open demand +') +
        pct(k * 0.06) +
        tr('，其余需求 −', ', other demand −') +
        pct(k * 0.035, 1)
      )
    case 'demand':
      return tr('新增需求 +', 'New demand +') + pct(k * 0.09)
    case 'supply':
      return tr('新购与云租报价 +', 'GPU purchases and rentals +') + pct(k * 0.09)
    case 'regulation':
      return (
        tr('合规支出占营收 +', 'Compliance costs +') +
        pct(k * (s.flags.includes('audit') ? 0.005 : 0.02), 1) +
        tr('', ' of revenue')
      )
    case 'capital':
      return tr('资本市场系数 +', 'Market sentiment +') + pct(k * 0.04)
    case 'talent':
      return tr('新员工招聘成本 +', 'Recruiting costs +') + pct(k * 0.12)
  }
}
/** 同领域只结算最强的一条，同级按最早公开时间排序。 */
export function activeEvents(t: number) {
  const all = events(t).filter(e => !e.topic)
  return all.filter((e, i) => all.findIndex(x => x.impact === e.impact) === i)
}
export function effects(s: Game) {
  const x = {
    bar: 0,
    price: 1,
    open: 1,
    closed: 1,
    demand: 1,
    tariff: 1,
    compliance: 0,
    sentiment: 1,
    hiring: 1,
  }
  for (const e of activeEvents(s.turn)) {
    const k = e.strength
    switch (e.impact) {
      case 'quality':
        x.bar += k * 0.8
        break
      case 'efficiency':
        x.price *= 1 - k * (protectedBy(s, e) ? 0.01 : 0.04)
        break
      case 'open':
        x.open *= 1 + k * 0.06
        x.closed *= 1 - k * 0.035
        break
      case 'demand':
        x.demand *= 1 + k * 0.09
        break
      case 'supply':
        x.tariff += k * 0.09
        break
      case 'regulation':
        x.compliance += k * (s.flags.includes('audit') ? 0.005 : 0.02)
        break
      case 'capital':
        x.sentiment += k * 0.04
        break
      case 'talent':
        x.hiring += k * 0.12
        break
    }
  }
  return x
}
export function liveModel(s: Pick<Game, 'models' | 'live'>) {
  return s.models.find(x => x.id === s.live)
}
export function bestModel(s: Pick<Game, 'models'>): Release | undefined {
  return s.models.reduce<Release | undefined>(
    (best, x) => (!best || x.quality >= best.quality ? x : best),
    undefined,
  )
}
export function curve(turn: number, keys: [number, number][], log = false) {
  for (let i = 1; i < keys.length; i++) {
    const [b, y] = keys[i]
    if (turn > b) continue
    const [a, x] = keys[i - 1]
    const f = cap((turn - a) / (b - a), 0, 1)
    return log ? x * (y / x) ** f : x + f * (y - x)
  }
  return keys[keys.length - 1][1]
}
export function frontier(t: number) {
  return curve(t, [
    [0, 13],
    [4, 21],
    [7, 29],
    [11, 36],
    [12, 43],
    [17, 52],
    [22, 63],
    [24, 72],
    [28, 80],
    [31, 86],
    [35, 91],
    [38, 94],
  ])
}
export function marketSize(t: number) {
  return Math.round(
    curve(
      t,
      [
        [0, 12000],
        [4, 65000],
        [10, 660000],
        [15, 3e6],
        [21, 16e6],
        [22, 50e6],
        [26, 180e6],
        [30, 500e6],
        [35, 1.25e9],
        [38, 1.95e9],
      ],
      true,
    ),
  )
}
// 第四列是模拟能力爬坡的起点。是否进入竞争榜另看已公开的署名记录。
export const actors = [
  ['Google', 'Transformer', '自注意力', 0, 0.55, 1],
  ['OpenAI', 'AI', '非营利研究', 0, 1, 1],
  ['Meta', 'RoBERTa', '预训练配方', 9, 0.17, 0.9],
  ['Anthropic', 'AI', '可靠性与可控性', 16, 1, 1],
  ['Zhipu', 'GLM-130B', '中英双向建模', 15, 0.052, 0.87],
  ['Alibaba', 'Qwen-7B', '开放权重', 24, 0.13, 0.94],
  ['Moonshot', 'Kimi Chat', '长文阅读', 25, 0.055, 0.9],
  ['Mistral', 'Mistral 7B', '分组查询与滑窗', 24, 0.05, 0.87],
  ['DeepSeek', 'DeepSeek 67B', '通用语言模型', 24, 0.12, 0.99],
] as const
type Actor = (typeof actors)[number][0]
const firstFocus: Record<Actor, string> = {
  Google: 'Self-attention',
  OpenAI: 'Nonprofit research',
  Meta: 'Pretraining recipes',
  Anthropic: 'Reliability and control',
  Zhipu: 'Bilingual pretraining',
  Alibaba: 'Open weights',
  Moonshot: 'Long documents',
  Mistral: 'GQA and sliding windows',
  DeepSeek: 'General language modeling',
}

// 按公开事件更新季度主线。完整的并行项目、同季多个版本及出处仍保留在 records 中。
const tracks: Record<string, [series: string, zh: string, en: string]> = {
  sentencepiece: ['Transformer', '子词切分', 'Subword tokenization'],
  bert: ['BERT', '双向编码', 'Bidirectional encoding'],
  'transformer-xl': ['Transformer-XL', '跨段记忆', 'Segment memory'],
  xlnet: ['XLNet', '排列语言建模', 'Permutation modeling'],
  mqa: ['T5', '文本到文本 · MQA 研究', 'Text-to-text · MQA research'],
  switch: ['Switch Transformer', '单专家路由', 'Top-1 routing'],
  flan: ['FLAN', '指令微调', 'Instruction tuning'],
  gopher: ['Gopher', '2800 亿参数', '280B parameters'],
  chinchilla: ['Chinchilla', '计算最优配比', 'Compute-optimal scaling'],
  gqa: ['GQA', '分组共享 KV', 'Grouped KV heads'],
  gemini: ['Gemini', '分档多模态', 'Multimodal model tiers'],
  'gemini-15': ['Gemini 1.5 Pro', '百万上下文测试', '1M context tests'],
  'gemini-25': ['Gemini 2.5 Pro', '推理模型实验', 'Reasoning preview'],
  'gemini-3': ['Gemini 3', '智能体开发', 'Agent development'],
  gpt: ['GPT', '生成式预训练', 'Generative pretraining'],
  'gpt-2': ['GPT-2', '分阶段发布', 'Staged rollout'],
  'sparse-transformer': ['GPT-2', '稀疏注意力研究', 'Sparse attention research'],
  'scaling-laws': ['GPT-2', '规模定律', 'Scaling laws'],
  'gpt-3': ['GPT-3', '上下文学习', 'In-context learning'],
  'human-feedback': ['GPT-3', '人类偏好建模', 'Preference modeling'],
  clip: ['GPT-3 / CLIP', '图文对比学习', 'Image-text contrastive learning'],
  codex: ['GPT-3 / Codex', '代码生成', 'Code generation'],
  instructgpt: ['InstructGPT', '指令对齐', 'Instruction following'],
  whisper: ['InstructGPT / Whisper', '语音识别', 'Speech recognition'],
  chatgpt: ['ChatGPT', '对话预览', 'Chat preview'],
  'gpt-4': ['GPT-4', '图文输入', 'Image and text input'],
  'gpt-4-turbo': ['GPT-4 Turbo', '128K 上下文', '128K context'],
  'gpt-4o': ['GPT-4o', '实时多模态', 'Real-time multimodality'],
  o1: ['o1-preview', '推理时扩展', 'Inference-time scaling'],
  'o1-pro': ['o1 pro', '推理订阅', 'Premium reasoning'],
  'gpt-45': ['GPT-4.5 / o3-mini', '推理强度分档', 'Reasoning effort levels'],
  'o3-o4': ['GPT-4.1 / o3', '自主工具调用', 'Tool selection'],
  'gpt-5': ['GPT-5', '模型路由', 'Model routing'],
  'gpt-52': ['GPT-5.2', '专业知识工作', 'Professional tasks'],
  'gpt-54': ['GPT-5.4', '按需搜索工具', 'Tool search'],
  'gpt-56': ['GPT-5.6', '分档预览', 'Tiered preview'],
  'gpt-61': ['GPT-6.1 Sol', '缓存读取降价', 'Cheaper cache reads'],
  'gpt-63': ['GPT-6.3 Astra', '持续工作模式', 'Extended tasks'],
  rag: ['RoBERTa / RAG', '检索增强生成', 'Retrieval-augmented generation'],
  opt: ['OPT', '公开训练过程', 'Training logs'],
  llama: ['LLaMA', '研究者访问', 'Research access'],
  'llama-2': ['Llama 2', '商业授权', 'Commercial license'],
  'llama-31': ['Llama 3.1', '405B 开放权重', '405B open weights'],
  'llama-4': ['Llama 4', '多模态 MoE', 'Multimodal MoE'],
  'muse-spark': ['Muse Spark', '并行推理', 'Parallel reasoning'],
  'constitutional-ai': ['Constitutional AI', '原则反馈', 'Principle-based feedback'],
  claude: ['Claude', '对话助手', 'Chat assistant'],
  'claude-2': ['Claude 2', '100K 提示', '100K prompts'],
  'claude-21': ['Claude 2.1', '200K 上下文', '200K context'],
  'claude-3': ['Claude 3', '三档模型', 'Three model tiers'],
  'claude-35': ['Claude 3.5 Sonnet', '云端部署', 'Cloud rollout'],
  mcp: ['Claude 3.5 Sonnet', '电脑操作与 MCP', 'Computer use and MCP'],
  'claude-37': ['Claude 3.7', '编程助手', 'Coding assistant'],
  'claude-4': ['Claude 4', '编程与工具', 'Coding and tools'],
  'sonnet-45': ['Claude Sonnet 4.5', '长程任务', 'Long tasks'],
  'opus-45': ['Claude Opus 4.5', '多智能体协作', 'Agent coordination'],
  'sonnet-46': ['Claude Sonnet 4.6', '百万上下文测试', '1M context tests'],
  'sonnet-5': ['Claude Sonnet 5', '规模化部署', 'Deployment at scale'],
  'sonnet-55': ['Claude Sonnet 5.5', '任务加速', 'Faster tasks'],
  'fable-52': ['Claude Fable 5.2', '推理效率', 'Reasoning efficiency'],
  chatglm: ['ChatGLM-6B', '本地对话', 'Local chat'],
  chatglm2: ['ChatGLM2-6B', '共享 KV', 'Shared KV'],
  chatglm3: ['ChatGLM3-6B', '工具调用', 'Tool use'],
  'glm-4': ['GLM-4', '浏览与代码执行', 'Browsing and code execution'],
  'glm-4-9b': ['GLM-4-9B', '开放权重', 'Open weights'],
  'glm-46': ['GLM-4.6', '200K 上下文', '200K context'],
  'glm-47': ['GLM-4.7', '前端与长代码', 'Frontend coding'],
  'glm-5': ['GLM-5', 'DSA 稀疏注意力', 'DSA sparse attention'],
  'glm-52': ['GLM-5.2', '百万上下文', '1M context'],
  'glm-53-flash': ['GLM-5.3-Flash', '混合注意力', 'Hybrid attention'],
  'glm-54': ['GLM-5.4', '循环复用网络层', 'Recurrent layers'],
  'qwen25-coder': ['Qwen2.5-Coder', '代码模型分档', 'Coding model tiers'],
  qwen3: ['Qwen3', '可切换思考', 'Optional reasoning'],
  qwen35: ['Qwen3.5', '线性注意力与 MoE', 'Linear attention and MoE'],
  mixtral: ['Mixtral 8×7B', '稀疏专家', 'Sparse experts'],
  'mistral-3': ['Mistral 3', '边缘与云端', 'Edge and cloud'],
  'kimi-2m': ['Kimi', '200 万字内测', '2M Chinese characters'],
  mooncake: ['Kimi', '预填充与解码分离', 'Split prefill and decode'],
  moba: ['Kimi K1.5', 'MoBA 分块注意力', 'MoBA block attention'],
  'kimi-k2': ['Kimi K2', 'MuonClip 稳定训练', 'MuonClip training'],
  'kimi-k2-thinking': ['Kimi K2 Thinking', '工具调用', 'Tool use'],
  'kimi-k25': ['Kimi K2.5', '视觉与智能体协作', 'Vision and agents'],
  'kimi-k26': ['Kimi K2.6', '长程编程', 'Long coding tasks'],
  'kimi-k3': ['Kimi K3', 'Delta 注意力', 'Delta attention'],
  'kimi-k31': ['Kimi K3.1 Pro', '高速服务档', 'High-speed serving'],
  'deepseek-llm': ['DeepSeek LLM', '复核规模定律', 'Scaling laws'],
  'deepseek-v2': ['DeepSeek-V2', 'MLA 压缩 KV', 'MLA for KV compression'],
  'deepseek-v25': ['DeepSeek-V2.5', '对话与代码', 'Chat and code'],
  'deepseek-v3': ['DeepSeek-V3', '671B 稀疏专家', '671B sparse MoE'],
  'deepseek-r1': ['DeepSeek-R1', '推理与蒸馏', 'Reasoning and distillation'],
  'deepseek-r1-0528': ['DeepSeek-R1-0528', '复杂推理', 'Complex reasoning'],
  'deepseek-v32-exp': ['DeepSeek-V3.2-Exp', 'DSA 稀疏注意力', 'DSA sparse attention'],
  'deepseek-v32': ['DeepSeek-V3.2', '工具链推理', 'Reasoning with tools'],
  'deepseek-v4': ['DeepSeek-V4', '长上下文预览', 'Long-context preview'],
  'deepseek-v41': ['DeepSeek-V4.1-Flash', '视觉输入', 'Vision input'],
  'deepseek-v41-1214': ['DeepSeek-V4.1-Flash', '并行工具调用', 'Parallel tools'],
}
export function competitors(turn: number, expert = false) {
  const leader = Math.max(rivalValue('OpenAI', turn, expert), rivalValue('Anthropic', turn, expert))
  return actors
    .filter(a => turn >= a[3])
    .flatMap(([actor, initial, focus, start, coeff, skill]) => {
      const records = history.filter(
        x => (x.actor === actor || (actor === 'Zhipu' && x.id === 'glm')) && x.turn <= turn,
      )
      // 早期 GLM 论文可供追溯，但署名清华与智源，不能据此提前把公司列为对手。
      if (actor !== 'OpenAI' && !records.some(x => x.actor === actor)) return []
      const update = records.findLast(x => tracks[x.id])
      const [family, zh, en] = update ? tracks[update.id] : [initial, focus, firstFocus[actor]]
      const recent = records
        .filter(x => !x.topic && x.turn >= turn - 2)
        .reduce((acc, x) => acc + x.strength, 0)
      const capability = decimal(
        cap(
          frontier(turn) * skill -
            2 +
            Math.min(4, recent * 0.56) -
            (start > 0 ? Math.max(0, 4 - (turn - start)) * 2.5 : 0),
        ),
      )
      const valued = actor === 'OpenAI' || actor === 'Anthropic'
      const value = valued
        ? rivalValue(actor, turn, expert)
        : Math.round(
            leader *
              coeff *
              (0.65 + 0.35 * Math.min(1, (turn - start + 1) / 5)) *
              (0.85 + Math.min(0.35, recent * 0.04)),
          )
      return [
        {
          actor,
          name: actorName(actor, turn),
          family: alias(family),
          style: tr(zh, en),
          capability,
          value,
          records,
          valued,
        },
      ]
    })
    .sort((a, b) => b.value - a.value)
}
export function benchmark(t: number, expert = false) {
  return competitors(t, expert)[0].value
}
