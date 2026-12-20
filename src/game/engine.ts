import { experimentLock, experimentRP } from './experiments'
import { distillQuote, fractions } from './distillation'
import { reviewLock, grade } from './evaluation'
import { trialLock, trialName, trialRule } from './trials'
import { missionLock, missionGoals } from './missions'
import { applyDecision } from './responsibility'
import { routingBoard, traceRoute } from './routing'
import { facilityQuote, storageTiers, centerTiers } from './facility'
import { tr } from '../i18n'
import { createCapital, financeAction, settleCapital } from '../finance'
import { deviceLock, estimate, evaluate, ACCELERATORS, serve, TECHS } from '../lab'
import { canSprint, openingSteps, pilotFee, pilotLoad, starts } from './opening'
import { quoteTune } from './post'
import { sites } from './sites'
import { alias, events } from './world'
import { advanceAge, charters, maxAP, projectLock, researchInfo, stages, syncGoals, victories } from './ages'
import { promptFor, rewards } from './decisions'
import {
  allocationOptions,
  auditCost,
  campaignCost,
  contexts,
  dataPrice,
  exchange,
  finance,
  financialInput,
  labOf,
  maxCards,
  maxTeam,
  outlook,
  plans,
  priceOptions,
  ramOptions,
  recruitCost,
  trainingStatus,
} from './business'
import {
  cap,
  channels,
  comma,
  decimal,
  FINAL_TURN,
  focuses,
  moneyRound,
  pct,
  safeTitle,
  when,
  yuan,
} from './format'
import type { Action, Game, Result } from './types'

export const defaultCompany = () => tr('初弦智能', 'FirstChord')
export function createGame(
  name = defaultCompany(),
  seed = 20170612,
  expert = false,
  historical = true,
  expansionAt = 0,
): Game {
  return {
    version: 1,
    expansionAt,
    facility: { storage: 0, center: 0 },
    assessments: [],
    experiments: [],
    governance: { audited: 0, safeguards: [], dispute: 'clear', history: [] },
    name: safeTitle(name, 10) || defaultCompany(),
    seed: seed >>> 0,
    expert,
    historical,
    turn: 0,
    status: 'playing',
    cash: 500000,
    cashStart: 500000,
    investment: 0,
    otherIncome: 0,
    settledChannel: null,
    settledPrice: 1,
    ap: 3,
    fleet: { gpu: '1080ti', count: 0, ram: 32, cloud: false },
    team: 1,
    focus: 'research',
    trust: 50,
    tech: [],
    points: 15,
    users: 0,
    income: 0,
    growth: 0,
    margin: 0,
    allocation: 0.75,
    pilotLoad: 0,
    models: [],
    live: null,
    pricing: 1,
    channel: 'api',
    capital: createCapital(),
    sites: {},
    stages: { science: 0, ecosystem: 0, commerce: 0 },
    age: { index: 0, goals: [], grade: 'founding', scores: [] },
    high: { cards: 0, users: 0, quality: 0, reputation: 50, revenue: 0, params: 0 },
    openUsers: 0,
    released: [],
    openModels: [],
    profitable: 0,
    demandBonus: 1,
    flags: [],
    log: [],
    ledger: [],
  }
}
export function effort(a: Action): number {
  if (a.type === 'sprint') return 3
  if (a.type === 'trial') return a.id === 'standard' ? 0 : 1
  if (a.type === 'capital') return a.order.type === 'raise' ? 1 : 0
  return [
    'fleet',
    'facility',
    'research',
    'train',
    'tune',
    'distill',
    'deploy',
    'staff',
    'project',
    'campaign',
    'audit',
  ].includes(a.type)
    ? 1
    : 0
}
function settle(s: Game) {
  const t = s.turn
  const f = outlook(s)
  const c = settleCapital(s.capital, financialInput(s))
  const notes: string[] = []
  if (f.medal) {
    s.cash += f.medal.cash
    s.otherIncome += f.medal.cash
    s.mission = undefined
    notes.push(
      f.medal.title +
        ' · ' +
        (f.medal.success
          ? (f.medal.points ? '+' + f.medal.points + ' RP' : '+' + yuan(f.medal.cash)) +
            tr(' · 信任 +', ' · Trust +') +
            f.medal.trust
          : tr('逾期 · 信任 −3', 'Expired · Trust −3')),
    )
  }
  s.capital = c.capital
  // 预览已计提利息。结算绝不重复计算融资净流入或当季一次性投入。
  s.cash = moneyRound(s.cash + f.income - f.wages - f.compute - f.delivery - f.office + c.cashDelta)
  s.growth = s.income > 0 ? decimal((f.income - s.income) / s.income, 4) : f.income > 0 ? 0.6 : 0
  s.income = f.income
  s.margin = f.margin
  s.users = f.users
  if (s.channel === 'open' && s.live !== null) s.openUsers += s.users
  s.settledChannel = s.live === null ? null : s.channel
  s.settledPrice = s.pricing
  const profit = f.net - s.investment + s.otherIncome
  if (profit > 0) s.profitable++
  s.trust = cap(s.trust + f.trustChange)
  s.points += f.pointGain
  if (s.job && f.training) {
    s.job.progress += f.training.delta
    if (s.job.progress >= 1 - 1e-9) {
      const model = { ...s.job.model, turn: t }
      s.models = [...s.models, model]
      s.high.quality = Math.max(s.high.quality, model.quality)
      s.high.params = Math.max(s.high.params, model.params)
      notes.push(
        model.name +
          tr(' 训练完成，综合能力 ', ' training complete. Capability ') +
          model.quality +
          tr('。可在产品中心发布。', '. Launch it in Products.'),
      )
      s.job = undefined
    } else notes.push(s.job.model.name + tr(' 训练进度 ', ' training progress ') + pct(s.job.progress, 1))
  }
  if (s.project) {
    const k = s.project.path
    const name = stages(s)[k][s.stages[k]].title
    s.project.remaining--
    if (s.project.remaining <= 0) {
      s.stages[k]++
      notes.push(name + tr(' 已完工', ' completed'))
      s.project = undefined
    } else notes.push(name + tr(' 还需 ', ' needs ') + s.project.remaining + tr(' 季', ' q'))
  }
  s.high.users = Math.max(s.high.users, s.users)
  s.high.revenue = Math.max(s.high.revenue, s.income)
  s.high.reputation = Math.max(s.high.reputation, s.trust)
  syncGoals(s)
  const value = finance(s).value
  s.ledger = [
    ...s.ledger,
    {
      turn: t,
      ...(f.medal ? { medal: f.medal } : {}),
      cash: s.cash,
      income: s.income,
      otherIncome: s.otherIncome,
      channel: s.channel,
      pricing: s.pricing,
      focus: s.focus,
      allocation: s.allocation,
      online: f.m?.name ?? null,
      expenses: f.expenses + s.investment,
      profit,
      operating: f.net,
      capitalFlow: moneyRound(s.cash - s.cashStart - profit),
      value,
      users: s.users,
      quality: s.high.quality,
      trust: s.trust,
      founder: s.capital.founder,
      tech: s.tech.length,
      team: s.team,
      gpu: s.fleet.count,
      device: s.fleet.gpu,
      facility: { ...s.facility },
      ...(f.m ? { corpus: f.m.source ?? f.m.data } : {}),
      ...(f.trial.active ? { trial: s.trial } : {}),
      routing: !!s.routing,
      news: events(t).map(e => alias(e.title)),
      actions: s.log,
      feedback: f.feedback,
      notes,
    },
  ]
  if (s.cash < 0) s.status = 'bankrupt'
  else if (t === FINAL_TURN) s.status = victories(s, value).length ? 'won' : 'survived'
  else {
    s.turn++
    s.pilotLoad = 0
    s.routing = undefined
    s.flags = []
    s.log = []
    s.investment = 0
    s.otherIncome = 0
    s.cashStart = s.cash
    s.demandBonus = 1
    advanceAge(s)
    s.ap = maxAP(s)
    s.decision = promptFor(s)
  }
}

/** 纯状态转换，所有入口（地图、键盘、测试及回放）共用同一套校验。 */
export function act(game: Game, a: Action): Result {
  const reject = (message: string): Result => ({ ok: false, game, message })
  if (game.status !== 'playing') return reject(tr('本局已结束', 'This game has ended'))
  const cost = effort(a)
  if (game.ap < cost) return reject(tr('本季行动点不足', 'Not enough AP this quarter'))
  const s: Game = {
    ...game,
    high: { ...game.high },
    age: { ...game.age },
    stages: { ...game.stages },
    job: game.job ? { ...game.job } : undefined,
    project: game.project ? { ...game.project } : undefined,
  }
  const done = (message: string, record = true): Result => {
    // Releasing another model or auditing existing records changes evidence due this quarter.
    if (s.decision?.source && (a.type === 'deploy' || a.type === 'audit')) s.decision = promptFor(s)
    if (record) s.log = [...s.log.slice(-49), message]
    s.cash = moneyRound(s.cash)
    s.ap -= cost
    s.high.reputation = Math.max(s.high.reputation, s.trust)
    syncGoals(s)
    return { ok: true, game: s, message }
  }
  const spend = (amount: number) => {
    s.cash = moneyRound(s.cash - amount)
    s.investment += amount
  }
  switch (a.type) {
    case 'sprint': {
      if (!canSprint(game) || !starts.includes(a.channel))
        return reject(tr('仅在首季开局可用', 'Only available at the start'))
      let staged = game
      for (const action of openingSteps(a.channel, s.historical)) {
        const step = act(staged, action)
        if (!step.ok) return reject(step.message)
        staged = step.game
      }
      return { ok: true, game: staged, message: staged.log.at(-1)! }
    }
    case 'pilot': {
      const load = pilotLoad(s)
      if (!s.job || !load || !starts.includes(a.channel))
        return reject(
          tr(
            '首季试发仅限 160M 以内、占用不超过 25% 的首个模型',
            'Pilot requires a first-turn model up to 160M using at most 25% of compute',
          ),
        )
      if (s.cash < pilotFee) return reject(tr('试发预算不足', 'Not enough cash for a pilot'))
      const m = s.job.model
      const check = serve(labOf(s), m)
      if (!check.ok) return reject(check.errors[0])
      spend(pilotFee)
      s.models = [m]
      s.job = undefined
      s.pilotLoad = load
      s.high.quality = m.quality
      s.high.params = m.params
      s.live = m.id
      s.released = [m.id]
      s.channel = a.channel
      if (a.channel === 'open') s.openModels = [m.id]
      return done(m.name + ' · ' + channels[a.channel] + tr(' 已试发 · ', ' pilot live · ') + yuan(pilotFee))
    }
    case 'rename': {
      const n = safeTitle(a.name, 10)
      if (!n) return reject(tr('请输入公司名称', 'Enter a company name'))
      s.name = n
      return done(tr('公司更名为 ', 'Company renamed to ') + n)
    }
    case 'experiment': {
      const lock = experimentLock(s, a.id, a.answer)
      if (lock) return reject(lock)
      s.experiments = [...s.experiments, { id: a.id, turn: s.turn, answer: a.answer }]
      s.points += experimentRP
      return done(tr('实验通过 · 科研点 +', 'Experiment passed · RP +') + experimentRP)
    }
    case 'assess': {
      const lock = reviewLock(s, a.model)
      if (lock) return reject(lock)
      if (typeof a.answers !== 'string' || !/^[01]{3}$/.test(a.answers))
        return reject(tr('请完成三道题', 'Complete all three questions'))
      const score = grade(s.seed, a.model, a.answers)
      const trust = score === 3 ? 2 : 0
      s.assessments = [...s.assessments, { turn: s.turn, model: a.model, answers: a.answers, score }]
      s.points += score
      s.trust = cap(s.trust + trust)
      return done(
        tr('盲评 ', 'Review ') +
          score +
          '/3 · +' +
          score +
          tr(' 科研点', ' RP') +
          (trust ? tr(' · 信任 +2', ' · Trust +2') : ''),
      )
    }
    case 'trial': {
      const lock = trialLock(s, a.id)
      if (lock) return reject(lock)
      s.trial = a.id === 'standard' ? undefined : a.id
      const price = s.trial ? trialRule(s.trial).cost : 0
      s.points -= price
      s.flags = [...s.flags, 'trial']
      return done(trialName(s.trial) + (price ? ' · −' + price + tr(' 科研点', ' RP') : ''))
    }
    case 'mission': {
      const lock = missionLock(s)
      if (lock) return reject(lock)
      if (a.route !== 'lab' && a.route !== 'market') return reject(tr('未知委托', 'Unknown contract'))
      const goal = missionGoals(s, outlook(s), a.route)!
      s.mission = { route: a.route }
      return done(tr('已接单 · ', 'Accepted · ') + goal.title + ' · ' + when(goal.end))
    }
    case 'route': {
      if (
        !s.fleet.count ||
        s.routing ||
        typeof a.turns !== 'string' ||
        !traceRoute(routingBoard(s.seed, s.turn), a.turns)?.solved
      )
        return reject(tr('检查本季调度线路与集群', 'Check this quarter’s network and cluster'))
      s.routing = a.turns
      return done(
        tr('链路接通 · 本季训练与推理吞吐 +12%', 'Link online · Training and serving +12% this quarter'),
      )
    }
    case 'facility': {
      const { cost, error } = facilityQuote(s, a.facility)
      if (error) return reject(error)
      spend(cost)
      s.facility = { ...a.facility }
      s.flags = [...s.flags, 'facility']
      return done(
        centerTiers()[s.facility.center].label +
          ' · ' +
          storageTiers()[s.facility.storage].label +
          ' · ' +
          yuan(cost),
      )
    }
    case 'fleet': {
      const n = a.fleet
      const gpu = ACCELERATORS.find(x => x.id === n.gpu)
      if (!gpu || gpu.turn > s.turn) return reject(tr('型号尚未上市', 'Chip not available yet'))
      if (
        !Number.isSafeInteger(n.count) ||
        n.count < 0 ||
        n.count > maxCards ||
        !ramOptions.includes(n.ram) ||
        typeof n.cloud !== 'boolean'
      )
        return reject(tr('无效的集群规格', 'Invalid cluster configuration'))
      if (
        (n.count === 0 && !s.fleet.count) ||
        (s.fleet.count === n.count &&
          s.fleet.gpu === n.gpu &&
          s.fleet.ram === n.ram &&
          s.fleet.cloud === n.cloud)
      )
        return reject(tr('集群配置没有变化', 'Cluster unchanged'))
      const lock = deviceLock(gpu, n.count, n.cloud)
      if (lock) return reject(lock)
      if (s.flags.includes('fleet'))
        return reject(tr('本季已完成一次集群调整', 'You already changed the cluster this quarter'))
      if (s.job && !trainingStatus(s, n)?.e.ok)
        return reject(
          tr(
            '新配置无法继续当前训练，先调整规格或终止训练',
            'This cluster cannot run the current job. Adjust the hardware or cancel training first.',
          ),
        )
      const x = exchange(s, n)
      if (x.cost > s.cash)
        return reject(
          tr(
            '现金不足，请减少卡数、改用云租或先融资',
            'Not enough cash. Try fewer chips, rent or raise funds.',
          ),
        )
      if (s.cash - x.cost < x.rental)
        return reject(tr('需备足整季云租金', 'Reserve one full quarter of rent first'))
      s.cash -= x.cost
      s.fleet = n.count
        ? { ...n }
        : { ...s.fleet, count: 0, cloud: !!ACCELERATORS.find(g => g.id === s.fleet.gpu)?.cloudOnly }
      s.high.cards = Math.max(s.high.cards, n.count)
      s.flags = [...s.flags, 'fleet']
      return done(
        n.count === 0
          ? tr('已清空集群', 'Cluster released')
          : (n.cloud ? tr('租用 ', 'Rented ') : tr('配置 ', 'Installed ')) +
              comma(n.count) +
              ' × ' +
              gpu.name +
              tr(' · 每颗主机内存 ', ' · RAM per chip ') +
              n.ram +
              ' GB',
      )
    }
    case 'research': {
      const tech = TECHS.find(t => t.id === a.id)
      if (!tech) return reject(tr('未知研究课题', 'Unknown technology'))
      const r = researchInfo(s, tech)
      if (r.locked) return reject(r.locked)
      if (s.points < r.cost)
        return reject(tr('还差 ', 'Short by ') + (r.cost - s.points) + tr(' 科研点', ' RP'))
      s.points -= r.cost
      s.tech = [...s.tech, tech.id]
      return done(
        tr('掌握 ', 'Researched ') + tech.name + tr(' · 消耗 ', ' · ') + r.cost + tr(' 科研点', ' RP'),
      )
    }
    case 'train': {
      if (s.job) return reject(tr('已有训练任务', 'A training job is already running'))
      if (!contexts.includes(a.plan.context))
        return reject(tr('请选择有效上下文', 'Choose a valid context length'))
      const lab = labOf(s)
      const e = estimate(lab, a.plan)
      if (!e.ok) return reject(e.errors[0])
      const price = dataPrice(s, e.dataCost)
      if (s.cash < price) return reject(tr('余额不足以支付语料费用', 'Not enough cash for the dataset'))
      const id = s.models.length + 1
      const name = safeTitle(a.name, 22) || 'FC-' + String(id).padStart(2, '0')
      if (s.models.some(m => m.name === name))
        return reject(tr('模型名称重复，请换一个版本号', 'Model name already taken. Choose a new version.'))
      spend(price)
      s.job = { model: { ...evaluate(lab, a.plan), name, id, turn: s.turn }, progress: 0, cost: price }
      return done(tr('启动训练 ', 'Training started · ') + name + tr(' · 语料 ', ' · Data ') + yuan(price))
    }
    case 'distill': {
      if (s.job) return reject(tr('已有训练任务', 'A training job is already running'))
      const teacher = s.models.find(m => m.id === a.parent)
      if (!teacher || !fractions.includes(a.ratio))
        return reject(tr('蒸馏方案无效', 'Invalid distillation plan'))
      const proposal = distillQuote(s, teacher, a.ratio, a.parallel, a.name)
      if (proposal.error) return reject(proposal.error)
      s.job = proposal.job
      spend(s.job.cost)
      return done(
        tr('启动蒸馏 ', 'Distilling ') + teacher.name + ' → ' + s.job.model.name + ' · ' + yuan(s.job.cost),
      )
    }
    case 'tune': {
      if (s.job) return reject(tr('已有训练任务', 'A training job is already running'))
      const parent = s.models.find(x => x.id === a.parent)
      if (!parent || !['align', 'reason'].includes(a.recipe))
        return reject(tr('无效的后训练方案', 'Invalid post-training plan'))
      const proposal = quoteTune(s, parent, a.recipe, a.parallel, a.name)
      if (proposal.error) return reject(proposal.error)
      s.job = proposal.job
      spend(s.job.cost)
      return done(
        tr('启动后训练 ', 'Post-training ') +
          parent.name +
          ' → ' +
          s.job.model.name +
          ' · ' +
          yuan(s.job.cost),
      )
    }
    case 'allocation':
      if (!allocationOptions.includes(a.value))
        return reject(tr('无效的训练配额', 'Invalid compute allocation'))
      s.allocation = a.value
      return done(tr('训练上限调整至 ', 'Training cap set to ') + pct(a.value), false)
    case 'cancel':
      if (!s.job) return reject(tr('没有在训模型', 'No active training job'))
      s.job = undefined
      return done(tr('训练已终止，语料费不退还', 'Training canceled. Dataset fees are nonrefundable.'))
    case 'deploy': {
      const m = s.models.find(x => x.id === a.id)
      if (!m || !Object.hasOwn(plans, a.channel) || !priceOptions.includes(a.pricing))
        return reject(tr('发布配置无效', 'Invalid release settings'))
      if (s.live === a.id && s.channel === a.channel && s.pricing === a.pricing)
        return reject(tr('服务配置没有变化', 'Deployment unchanged'))
      const check = serve(labOf(s), m)
      if (!check.ok) return reject(check.errors[0])
      s.live = m.id
      s.channel = a.channel
      s.pricing = a.pricing
      if (!s.released.includes(m.id)) s.released = [...s.released, m.id]
      if (s.channel === 'open' && !s.openModels.includes(m.id)) s.openModels = [...s.openModels, m.id]
      return done(
        tr('上线 ', 'Launched ') +
          m.name +
          ' · ' +
          channels[a.channel] +
          ' · ' +
          pct(a.pricing) +
          tr(' 定价', ' pricing'),
      )
    }
    case 'staff': {
      if (!Number.isSafeInteger(a.team) || a.team < 1 || a.team > maxTeam(s) || a.team === s.team)
        return reject(tr('请输入有效的团队总人数', 'Enter a valid team size'))
      if (s.flags.includes('staff'))
        return reject(tr('本季已调整团队规模', 'Team size already changed this quarter'))
      const price = recruitCost(s, a.team)
      if (price > s.cash)
        return reject(tr('资金不足以支付人员调整费用', 'Not enough cash for staffing changes'))
      spend(price)
      if (a.team < s.team) s.trust = cap(s.trust - 3)
      s.team = a.team
      s.flags = [...s.flags, 'staff']
      return done(
        tr('团队调整为 ', 'Team size set to ') + comma(s.team) + tr(' 人 · 支出 ', ' · Cost ') + yuan(price),
      )
    }
    case 'focus':
      if (!Object.hasOwn(focuses, a.focus)) return reject(tr('未知的工作重心', 'Unknown team focus'))
      s.focus = a.focus
      return done(tr('工作重心 · ', 'Team focus · ') + focuses[s.focus], false)
    case 'capital': {
      const r = financeAction(s.capital, financialInput(s), a.order)
      if (!r.ok) return reject(r.message)
      s.capital = r.capital
      s.cash += r.cashDelta
      return done(r.message)
    }
    case 'project': {
      if (!Object.hasOwn(s.stages, a.path)) return reject(tr('未知工程', 'Unknown project'))
      const reason = projectLock(s, a.path)
      if (reason) return reject(reason)
      const item = stages(s)[a.path][s.stages[a.path]]
      const existing = s.sites[a.path]
      const site = a.site ?? existing ?? 0
      if ((site !== 0 && site !== 1) || (existing !== undefined && existing !== site))
        return reject(tr('选址无效或已锁定', 'Invalid or locked project site'))
      s.sites = { ...s.sites, [a.path]: site }
      spend(item.cost)
      s.project = { path: a.path, remaining: item.duration }
      return done(
        tr('启动 ', 'Started ') +
          item.title +
          ' · ' +
          sites()[a.path][site].label +
          tr(' · 工期 ', ' · Duration ') +
          item.duration +
          tr(' 季', ' q'),
      )
    }
    case 'charter':
      if (s.age.charter || s.age.index === 0 || !Object.hasOwn(charters, a.charter))
        return reject(tr('本时代无法再选方针', 'You cannot choose another policy this age'))
      s.age.charter = a.charter
      return done(tr('签署时代方针 · ', 'Adopted policy · ') + charters[a.charter].name)
    case 'choice': {
      const c = s.decision?.choices[a.option]
      if (!c || !s.decision || !Number.isInteger(a.option))
        return reject(tr('事件已处理', 'Decision already made'))
      if ((c.cost ?? 0) > s.cash) return reject(tr('现金不足', 'Not enough cash'))
      if ((c.effort ?? 0) > s.ap) return reject(tr('行动点不足', 'Not enough AP'))
      if ((c.points ?? 0) + s.points < 0) return reject(tr('科研点不足', 'Not enough RP'))
      s.ap -= c.effort ?? 0
      s.trust = cap(s.trust + (c.trust ?? 0))
      s.points += c.points ?? 0
      s.demandBonus += c.demand ?? 0
      spend(c.cost ?? 0)
      s.cash += c.cash ?? 0
      s.otherIncome += c.cash ?? 0
      applyDecision(s, s.decision, a.option)
      const label = s.decision.title
      s.decision = undefined
      return done(label + ' · ' + c.name + ' · ' + rewards(c))
    }
    case 'campaign':
    case 'audit': {
      if (s.flags.includes(a.type)) return reject(tr('本季已执行', 'Already done this quarter'))
      const risk = a.type === 'audit'
      if (!risk && s.live === null) return reject(tr('请先发布模型', 'Launch a model first'))
      const price = risk ? auditCost(s) : campaignCost(s)
      if (s.cash < price) return reject(tr('现金不足', 'Not enough cash'))
      spend(price)
      if (risk) {
        s.trust = cap(s.trust + 5)
        s.governance = { ...s.governance, audited: s.models.length }
      }
      s.flags = [...s.flags, a.type]
      return done(
        (risk
          ? tr('独立审计 · 信任 +5', 'Independent audit · Trust +5')
          : tr('渠道推广 · 新增需求 +48%', 'Campaign · New demand +48%')) +
          ' · ' +
          yuan(price),
      )
    }
    case 'next':
      if (s.decision) return reject(tr('请先处理当季事件', 'Resolve this quarter’s event first'))
      if (s.age.index !== 0 && !s.age.charter)
        return reject(tr('请先选择本时代方针', 'Choose an age policy first'))
      settle(s)
      return { ok: true, game: s, message: when(game.turn) + tr(' 已结算', ' settled') }
    default:
      return reject(tr('未知操作', 'Unknown action'))
  }
}
