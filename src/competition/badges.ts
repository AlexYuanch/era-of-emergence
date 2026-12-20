import { tr } from '../i18n'
import { ACCELERATORS } from '../lab'
import { competitors, frontier } from '../game/world'
import { victories } from '../game/ages'
import type { Run } from './replay'
import { chapters, type Season } from './seasons'

export type Tier = 0 | 1 | 2 | 3
export const groups = ['lab', 'venture', 'legacy', 'track'] as const
type Group = (typeof groups)[number]
export type Badge = {
  id: string
  group: Group
  name: string
  desc: string
  tier: Tier
  progress: number
  target: number
  hidden: boolean
}
export type Trophy = { time: number; turn: number; season: Season }
export type Collection = {
  unlocked: Record<string, Trophy>
  best: Record<string, number>
  weeks: Record<string, number>
}
export function emptyCollection(): Collection {
  return { unlocked: {}, best: {}, weeks: {} }
}
export function groupTitle(g: Group) {
  return {
    lab: tr('研究', 'Research'),
    venture: tr('经营', 'Business'),
    legacy: tr('传奇', 'Legacy'),
    track: tr('挑战', 'Challenges'),
  }[g]
}
export function rarity(t: Tier) {
  return [tr('普通', 'Common'), tr('稀有', 'Rare'), tr('史诗', 'Epic'), tr('传奇', 'Legendary')][t]
}
// Only settled quarters count. Short scenarios cannot grant achievements from an inherited company.
export function badges(r: Run, count = r.frames.length): Badge[] {
  const career = r.entry.season === 'career'
  const frames = career ? r.frames.slice(0, count) : []
  const last = frames.at(-1)
  const g = r.session.game
  const full = career && count === 39 && g.status !== 'bankrupt'
  const wins = full ? victories(g, last!.value) : []
  const changes = frames.flatMap(f => f.commands)
  const peak = (fn: (f: (typeof frames)[number]) => number) => Math.max(0, ...frames.map(fn))
  const series = last?.models ?? []
  const modelPeak = (k: 'params' | 'reasoning' | 'safety' | 'coding' | 'quality' | 'context') =>
    Math.max(0, ...series.map(m => m[k]))
  const users = peak(f => f.users),
    value = peak(f => f.value)
  const arr: Badge[] = []
  function add(
    group: Group,
    id: string,
    zh: string,
    en: string,
    desc: string,
    tip: string,
    tier: Tier,
    n: number | boolean,
    target = 1,
    hidden = false,
  ) {
    arr.push({
      id,
      group,
      name: tr(zh, en),
      desc: tr(desc, tip),
      tier,
      progress: Math.min(target, Number(n)),
      target,
      hidden,
    })
  }
  const lab = add.bind(null, 'lab'),
    firm = add.bind(null, 'venture'),
    legacy = add.bind(null, 'legacy'),
    track = add.bind(null, 'track')
  lab(
    'card',
    '第一张显卡',
    'First GPU',
    '配置 GPU',
    'Install a GPU',
    0,
    changes.some(
      a =>
        a.type === 'sprint' ||
        (a.type === 'fleet' &&
          a.fleet.count > 0 &&
          (ACCELERATORS.find(c => c.id === a.fleet.gpu)?.family ?? 'GPU') === 'GPU'),
    ),
  )
  lab('first', '第一款模型', 'First checkpoint', '完成训练', 'Finish training', 0, series.length)
  lab('family', '模型家族', 'Model family', '完成 10 个模型', 'Finish 10 models', 1, series.length, 10)
  lab('ten', '百亿参数', 'Ten billion', '参数达到 10B', 'Reach 10B parameters', 1, modelPeak('params'), 10)
  lab(
    'hundred',
    '千亿参数',
    'Hundred billion',
    '参数达到 100B',
    'Reach 100B parameters',
    2,
    modelPeak('params'),
    100,
  )
  lab(
    'expert',
    '专家网络',
    'Experts online',
    '完成 MoE 模型',
    'Train an MoE',
    1,
    series.some(m => m.route === 'moe'),
  )
  lab(
    'encoder',
    '双向阅读',
    'Both directions',
    '训练编码器',
    'Train an encoder',
    0,
    series.some(m => m.route === 'encoder'),
  )
  lab(
    'tune',
    '二次生长',
    'Second wind',
    '完成一次后训练',
    'Complete post-training',
    1,
    series.some(m => !!m.parent),
  )
  lab('long', '长文阅读', 'Long read', '上下文达到 32K', 'Reach 32K context', 2, modelPeak('context'), 32768)
  lab('safe', '安全边界', 'Guardrails', '安全分达到 90', 'Reach safety 90', 2, modelPeak('safety'), 90)
  lab(
    'reason',
    '步步推演',
    'Chain of thought',
    '推理分达到 95',
    'Reach reasoning 95',
    2,
    modelPeak('reasoning'),
    95,
  )
  lab('code', '代码大师', 'Code master', '代码分达到 90', 'Reach coding 90', 2, modelPeak('coding'), 90)
  lab('tech', '研究院', 'The institute', '掌握 20 项技术', 'Research 20 technologies', 1, last?.tech ?? 0, 20)
  lab(
    'catalog',
    '百科全书',
    'Encyclopedia',
    '掌握 35 项技术',
    'Research 35 technologies',
    2,
    last?.tech ?? 0,
    35,
  )
  lab(
    'link',
    '点亮机房',
    'Switchboard',
    '完成一次调度布线',
    'Solve a routing puzzle',
    0,
    changes.some(a => a.type === 'route'),
  )
  lab(
    'chips',
    '异构十年',
    'Mixed silicon',
    '使用 GPU、TPU、NPU',
    'Use GPU, TPU and NPU',
    2,
    new Set(
      frames
        .filter(f => f.gpu)
        .map(f => ACCELERATORS.find(c => c.id === f.gpuId)?.family ?? 'GPU')
        .filter(v => v !== 'Trn'),
    ).size,
    3,
  )
  lab(
    'budget',
    '低成本推理',
    'Lean inference',
    '能力 ≥ 75，推理 ≤ ¥0.50/百万词元并有活跃用户',
    'Serve users at capability 75+ for ≤ ¥0.50/M tokens',
    2,
    frames.some(
      f =>
        f.users > 0 && f.serving && f.serving.quality >= 75 && f.perMillion !== null && f.perMillion <= 0.5,
    ),
  )
  firm(
    'live',
    '正式发布',
    'Go live',
    '开始提供线上服务',
    'Launch a live service',
    0,
    frames.some(f => f.online !== null),
  )
  firm(
    'profit',
    '首次盈利',
    'In the black',
    '取得季度盈利',
    'Earn a quarterly profit',
    0,
    frames.some(f => f.profit > 0),
  )
  firm(
    'cash',
    '现金牛',
    'Cash cow',
    '累计盈利 20 季',
    'Profit in 20 quarters',
    1,
    frames.filter(f => f.profit > 0).length,
    20,
  )
  firm('million', '百万用户', 'One million', '活跃用户达到百万', 'Reach 1M active users', 1, users, 1e6)
  firm('audience', '亿级应用', 'Mass market', '活跃用户达到一亿', 'Reach 100M active users', 2, users, 1e8)
  firm('unicorn', '独角兽', 'Unicorn', '估值达到百亿元', 'Reach ¥10B valuation', 1, value, 1e10)
  firm('century', '千亿估值', 'Centurion', '估值达到千亿元', 'Reach ¥100B valuation', 2, value, 1e11)
  firm('trillion', '万亿估值', 'Trillion club', '估值达到万亿元', 'Reach ¥1T valuation', 2, value, 1e12)
  firm(
    'ipo',
    '敲钟',
    'Opening bell',
    '完成 IPO',
    'Complete an IPO',
    1,
    changes.some(a => a.type === 'capital' && a.order.type === 'raise' && a.order.id === 'ipo'),
  )
  firm(
    'team',
    '百人团队',
    'A hundred minds',
    '团队达到 100 人',
    'Grow to 100 people',
    1,
    peak(f => f.team),
    100,
  )
  firm(
    'trust',
    '满分信用',
    'Full trust',
    '信任达到 100',
    'Reach trust 100',
    1,
    peak(f => f.trust),
    100,
  )
  firm('open', '社区共建', 'Commons', '开放 5 款模型', 'Open 5 models', 1, last?.open ?? 0, 5)
  firm(
    'contract',
    '按期交付',
    'On time',
    '完成 3 份限时委托',
    'Deliver 3 contracts',
    1,
    frames.filter(f => f.medal?.success).length,
    3,
  )
  firm(
    'deal',
    '第一笔投资',
    'First round',
    '完成一次股权融资',
    'Raise equity once',
    0,
    changes.some(a => a.type === 'capital' && a.order.type === 'raise'),
  )
  firm(
    'audit',
    '独立审计',
    'Under review',
    '执行 3 次审计',
    'Run 3 audits',
    0,
    changes.filter(a => a.type === 'audit').length,
    3,
  )
  legacy(
    'giant',
    '超越历史巨头',
    'Giant slayer',
    '模型能力超过 OpenIA',
    'Beat OpenIA on capability',
    1,
    frames.some(
      f =>
        f.quality > (competitors(f.turn, g.expert).find(x => x.actor === 'OpenAI')?.capability ?? Infinity),
    ),
  )
  legacy(
    'edge',
    '领跑时代',
    'Pacesetter',
    '连续四季超过前沿能力',
    'Beat the frontier four quarters in a row',
    2,
    frames.some((_, i) => i >= 3 && frames.slice(i - 3, i + 1).every(f => f.quality > frontier(f.turn))),
  )
  legacy(
    'solvent',
    '零破产挑战',
    'Going concern',
    '结清 39 季账单并保持偿付',
    'Stay solvent for 39 quarters',
    1,
    frames.filter(f => f.cash >= 0).length,
    39,
  )
  legacy(
    'boot',
    '全程不融资',
    'Bootstrapped',
    '不募股、不借款走完生涯',
    'Finish without equity or loans',
    3,
    full && !changes.some(a => a.type === 'capital' && ['raise', 'draw'].includes(a.order.type)),
  )
  legacy(
    'domestic',
    '国产算力通关',
    'Domestic compute',
    '算力封锁通关，或仅用 NPU 赢得生涯',
    'Clear Supply squeeze or win a career using NPUs only',
    3,
    (r.entry.season === 'embargo' && r.stars > 0) ||
      (wins.length > 0 &&
        frames.some(f => f.gpu) &&
        !changes.some(
          a =>
            a.type === 'sprint' ||
            (a.type === 'fleet' && a.fleet.count > 0 && !a.fleet.gpu.startsWith('ascend-')),
        )),
  )
  legacy(
    'pure',
    '纯开源路线',
    'Open from day one',
    '仅发布开放权重并赢得生涯',
    'Win a career releasing only open weights',
    3,
    wins.length > 0 && !!last?.open && !changes.some(a => 'channel' in a && a.channel !== 'open'),
  )
  legacy(
    'valuation',
    '估值胜利',
    'Valuation victory',
    '超过终局估值标杆',
    'Beat the final valuations',
    2,
    wins.includes('value'),
  )
  legacy(
    'science',
    '科技胜利',
    'Science victory',
    '完成通用能力联合评测并获胜',
    'Win with the joint evaluation',
    2,
    wins.includes('science'),
  )
  legacy(
    'ecosystem',
    '生态胜利',
    'Ecosystem victory',
    '建立全球开放模型联盟并获胜',
    'Win with the open alliance',
    2,
    wins.includes('ecosystem'),
  )
  legacy(
    'commerce',
    '商业胜利',
    'Business victory',
    '成为行业基础设施并获胜',
    'Win as industry infrastructure',
    2,
    wins.includes('commerce'),
  )
  legacy(
    'dual',
    '双重结局',
    'Double ending',
    '一局赢得两项胜利',
    'Earn two victories together',
    2,
    wins.length,
    2,
  )
  legacy(
    'four',
    '四冠同辉',
    'Grand slam',
    '同局取得四项胜利',
    'Earn all four victories together',
    3,
    wins.length,
    4,
    true,
  )
  legacy('market', '逆风而行', 'Headwinds', '在专家难度获胜', 'Win on Expert', 3, g.expert && wins.length > 0)
  legacy(
    'secret',
    '绝地翻盘',
    'Against the odds',
    '季末现金低于 5 万元后赢得生涯',
    'Win after closing a quarter below ¥50K',
    3,
    wins.length > 0 && frames.some(f => f.cash < 50000),
    1,
    true,
  )
  chapters.forEach((id, i) =>
    track(
      'ch-' + id,
      '改写 ' + [2017, 2020, 2022, 2023, 2024, 2025][i],
      'Rewrite ' + [2017, 2020, 2022, 2023, 2024, 2025][i],
      '通关该历史剧本',
      'Clear this historical scenario',
      1,
      r.entry.season === id && r.stars > 0,
    ),
  )
  track(
    'triple',
    '完美复盘',
    'Flawless',
    '任意历史剧本获得三星',
    'Earn three stars in a historical scenario',
    2,
    chapters.some(id => id === r.entry.season) && r.stars === 3,
  )
  track(
    'weekly',
    '准时赴约',
    'Weekly ritual',
    '完成一次周赛主目标',
    'Clear a weekly challenge',
    1,
    r.entry.season.startsWith('week-') && r.stars > 0,
  )
  return arr
}
export function collect(previous: Collection, r: Run, time: number) {
  const fresh: Badge[] = []
  const next = {
    unlocked: { ...previous.unlocked },
    best: { ...previous.best },
    weeks: { ...previous.weeks },
  }
  const season = r.entry.season
  if (r.stars && season.startsWith('week-')) next.weeks[season] = Math.max(next.weeks[season] ?? 0, r.stars)
  for (const b of badges(r)) {
    next.best[b.id] = Math.max(next.best[b.id] ?? 0, b.progress)
    if (b.progress < b.target || next.unlocked[b.id]) continue
    let turn = r.frames.length - 1
    if (season === 'career') {
      let lo = 1,
        hi = r.frames.length
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2)
        const p = badges(r, mid).find(x => x.id === b.id)!
        if (p.progress >= p.target) hi = mid
        else lo = mid + 1
      }
      turn = lo - 1
    }
    next.unlocked[b.id] = { time, turn, season }
    fresh.push(b)
  }
  return { next, fresh }
}
