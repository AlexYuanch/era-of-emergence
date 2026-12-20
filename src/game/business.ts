import { trialEffects } from './trials'
import { missionOutcome } from './missions'
import { facilityStats } from './facility'
import { tr } from '../i18n'
import { financeView, type FinanceInput } from '../finance'
import { estimate, quote, serve, ACCELERATORS, type Lab } from '../lab'
import { siteLevel } from './sites'
import { cap, decimal, moneyRound } from './format'
import { effects, frontier, liveModel, marketSize } from './world'
import type { Channel, Fleet, Game } from './types'

export const maxCards = 1_048_576
export const ramOptions = [16, 32, 64, 128, 256, 512, 1024]
export const contexts = [512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072]
export const priceOptions = [0.65, 0.85, 1, 1.25, 1.6]
export const allocationOptions = [0.25, 0.5, 0.75, 1]

export function labOf(s: Game, fleet = s.fleet): Lab {
  return { ...fleet, team: s.team, tech: s.tech, turn: s.turn }
}
export function unitPrice(s: Game, fleet = s.fleet) {
  const q = quote(labOf(s, fleet))
  const alliance = s.age.charter === 'infrastructure' ? 0.85 : 1
  const family = ACCELERATORS.find(g => g.id === fleet.gpu)?.family
  const tariff = (family === 'NPU' ? 1 : effects(s).tariff) * alliance
  const power = facilityStats(s, fleet).powerFactor
  return {
    purchase: Math.round(q.purchase * tariff),
    rental: Math.round(q.rental * tariff),
    fullPower: Math.round(q.fullPower * alliance * power),
    idlePower: Math.round(q.idlePower * alliance * power),
  }
}
export function fleetBook(s: Game) {
  // 统一按当期目录净价打折，回购价永远低于最低可能购入价。
  return s.fleet.cloud ? 0 : Math.floor(quote(labOf(s)).purchase * 0.58)
}
export function exchange(s: Game, next: Fleet) {
  const old = s.fleet
  const partial = !old.cloud && !next.cloud && old.gpu === next.gpu && old.ram === next.ram
  const reuse = partial ? Math.min(old.count, next.count) : 0
  const pay = next.cloud ? 0 : unitPrice(s, { ...next, count: next.count - reuse }).purchase
  const refund = old.count ? Math.floor((fleetBook(s) * (old.count - reuse)) / old.count) : 0
  const rental = next.cloud ? unitPrice(s, next).rental : 0
  const family = (f: Fleet) => ACCELERATORS.find(g => g.id === f.gpu)?.family ?? 'GPU'
  const migration =
    next.count > 0 && old.count > 0 && family(old) !== family(next)
      ? Math.round(8000 + Math.min(next.count, 4096) * 750)
      : 0
  return { pay, refund, reuse, migration, cost: pay + migration - refund, rental }
}
export function financialInput(s: Game): FinanceInput {
  return {
    turn: s.turn,
    seed: s.seed,
    cash: s.cash,
    arr: 4 * s.income,
    growth: s.growth,
    margin: s.margin,
    users: s.users,
    quality: s.high.quality,
    trust: s.trust,
    assets: fleetBook(s),
    tech: s.tech.length,
    team: s.team,
    openSource: s.settledChannel === 'open' && s.users > 0,
    sentiment: effects(s).sentiment * (s.expert ? 0.93 : 1),
  }
}
export function finance(s: Game) {
  return financeView(s.capital, financialInput(s))
}
export function maxTeam(s: Game) {
  return Math.min(100000, Math.max(6, Math.ceil(s.team * 2.5)))
}
export function wage(s: Game) {
  return Math.round(54_000 * 1.033 ** s.turn * (s.expert ? 1.12 : 1))
}
export function payTeam(s: Game, team = s.team) {
  return Math.round(12000 + (team - 1) * wage(s))
}
export function recruitCost(s: Game, team: number) {
  return Math.round(
    Math.abs(team - s.team) *
      wage(s) *
      (team > s.team ? effects(s).hiring * 0.35 * (1 - 0.1 * siteLevel(s, 'commerce', 1)) : 0.75),
  )
}
export function overhead(s: Game) {
  return 9000 + Math.round(2000 * s.team ** 0.92) + (s.capital.listed ? 2e6 : 0)
}
export function researchGain(s: Game) {
  return (
    Math.round(
      (8 + Math.min(35, Math.log2(s.team) * 4.3)) *
        (s.focus === 'research' ? 1.25 : 1) *
        (s.age.charter === 'academy' ? 1.35 : 1) *
        (s.expert ? 0.9 : 1),
    ) +
    2 * siteLevel(s, 'science', 0)
  )
}
export function dataPrice(s: Game, dataCost: number) {
  return Math.round(dataCost * (s.age.charter === 'academy' ? 0.8 : 1))
}
export function auditCost(s: Game) {
  return Math.round(16000 + s.income * 0.036)
}
export function campaignCost(s: Game) {
  return Math.round(22000 + s.income * 0.09)
}
export function trainingStatus(s: Game, fleet = s.fleet) {
  const job = s.job
  if (!job) return undefined
  const workload =
    job.workTokens === undefined
      ? job.model
      : { ...job.model, tokens: job.workTokens, data: 'curated' as const, source: undefined }
  const e = estimate({ ...labOf(s, fleet), tech: job.model.tech }, workload)
  const site = facilityStats(s, fleet, workload)
  const speed =
    e.progress *
    trialEffects(s, fleet).training *
    site.network *
    site.io *
    site.dispatch *
    (s.focus === 'systems' ? 1.3 : 1) *
    (1 + 0.06 * siteLevel(s, 'science', 1))
  const remaining = 1 - job.progress
  const load = speed > 0 ? Math.min(s.allocation, 1 - s.pilotLoad, remaining / speed) : 0
  const delta = Math.min(remaining, speed * load)
  // Routing boosts and a pilot reservation expire at settlement. Forecast the rest
  // with today's allocation, team and facilities, without assuming another solve.
  const laterSpeed = speed / site.dispatch
  const after = Math.max(0, remaining - delta)
  const laterLoad = laterSpeed > 0 ? after / laterSpeed : Infinity
  const left = delta > 0 ? 1 + Math.ceil(laterLoad / s.allocation - 1e-9) : Infinity
  const days = 90 * (load + laterLoad)
  return { e, speed, load, delta, left, days }
}

export const plans: Record<
  Channel,
  { title: string; details: string; rate: number; audience: number; tokens: number }
> = {
  api: {
    get title() {
      return tr('按量 API', 'Metered API')
    },
    get details() {
      return tr(
        '按请求量收费。开发者优先考虑代码与推理能力，负载由你承担。',
        'Bill by usage. Developers value coding and reasoning. Your servers handle all requests.',
      )
    },
    rate: 138,
    audience: 1,
    tokens: 135000,
  },
  open: {
    get title() {
      return tr('开放权重', 'Open weights')
    },
    get details() {
      return tr(
        '以托管和技术支持变现。多数用户自行部署，增长快，单客收入低。开放过的版本会保留记录。',
        'Earn from hosting and support. Most users self-host, so growth is fast but revenue per user is low. Released weights stay public.',
      )
    },
    rate: 26,
    audience: 1.74,
    tokens: 28000,
  },
  enterprise: {
    get title() {
      return tr('企业订阅', 'Enterprise')
    },
    get details() {
      return tr(
        '按活跃席位计费，安全与可靠性优先。客群较小，单席收入高，交付成本也更高。',
        'Bill per active seat. Clients expect safety and reliability. Fewer buyers, higher revenue per seat and higher delivery costs.',
      )
    },
    rate: 590,
    audience: 0.32,
    tokens: 235000,
  },
}
/** 每季采用同一套预测与结算逻辑，先训练再用余量推理。 */
export function outlook(s: Game) {
  const trial = trialEffects(s)
  const fx = effects(s)
  const m = liveModel(s)
  const training = trainingStatus(s)
  const serving = m ? serve(labOf(s), m) : undefined
  const product = plans[s.channel]
  const enterprise = s.channel === 'enterprise'
  const open = s.channel === 'open'
  const market = marketSize(s.turn)
  const bar = frontier(s.turn) + fx.bar + (s.expert ? 4 : 0)
  // 能力适配、组织交付上限与传播速度均约束活跃规模。
  const relevant = m
    ? enterprise
      ? 0.74 * m.quality + 0.26 * m.safety + (m.route === 'encoder' ? 4 : 0)
      : open
        ? m.quality
        : 0.76 * m.quality +
          0.12 * m.reasoning +
          0.12 * m.coding -
          (m.route === 'encoder' ? Math.min(13, s.turn * 0.58) : 0)
    : 0
  const gap = relevant - bar
  const fit = 1 / (1 + Math.exp(-(0.022 + gap * 0.142)))
  const trustEffect = (0.34 + s.trust * 0.0073) * (enterprise ? 0.7 + s.trust * 0.003 : 1)
  const willingness = s.pricing ** (-(enterprise ? 1.12 : 1.44) - 0.25 * (1 - fit))
  const org = Math.min(1, 0.18 + 0.82 * (s.team / (5 * 1.18 ** s.turn)) ** 0.36)
  const pool = market * 0.44 * fit * org * trustEffect * product.audience * willingness
  const promo =
    (s.focus === 'sales' ? 1.32 : 1) *
    (s.flags.includes('campaign') ? 1.48 : 1) *
    (s.age.charter === 'community' ? 1.25 : 1) *
    s.demandBonus *
    (open ? 1 + 0.04 * siteLevel(s, 'ecosystem', 0) : 1)
  const reach = m ? Math.round(pool * trial.demand * fx.demand * (open ? fx.open : fx.closed) * promo) : 0
  // 迁移从上一季度真实付费的群体起算，不能在季中反复切换并复制客户。
  const moved = s.settledChannel !== null && s.settledChannel !== s.channel
  const migration = !moved
    ? 1
    : s.settledChannel === 'open'
      ? enterprise
        ? 0.04
        : 0.2
      : open
        ? 0.84
        : enterprise
          ? 0.28
          : 0.62
  const retention = 0.59 * migration * Math.min(1, (s.settledPrice / s.pricing) ** 1.15)
  const returning = Math.round(s.users * retention)
  const demand = m ? Math.min(market, Math.round(Math.max(0, returning + reach * (open ? 0.51 : 0.39)))) : 0
  const perUser = Math.round(product.tokens * (0.35 + (0.65 * s.turn) / 38))
  const free = Math.max(0, 1 - s.pilotLoad - (training?.load ?? 0))
  const facility = facilityStats(s)
  const servingFactor =
    trial.serving *
    facility.network *
    facility.dispatch *
    (s.focus === 'systems' ? 1.2 : 1) *
    (1 + 0.06 * siteLevel(s, 'ecosystem', 1))
  const servingTPS = (serving?.tps ?? 0) * servingFactor
  const fullCapacity = (serving?.capacity ?? 0) * servingFactor
  const limit = Math.floor((fullCapacity * free) / perUser)
  const users = Math.min(demand, limit)
  const sla = demand ? users / demand : 1
  const load = fullCapacity > 0 ? (users * perUser) / fullCapacity : 0
  const utilization = cap(load + 1 - free, 0, 1)
  const rate = decimal(
    product.rate * trial.price * s.pricing * fx.price * (0.54 + (0.46 * (m?.quality ?? 0)) / 100),
    2,
  )
  const income = Math.round(users * rate)
  const q = unitPrice(s)
  const perMillion = fullCapacity ? ((s.fleet.cloud ? q.rental : q.fullPower) * 1e6) / fullCapacity : 0
  const compute =
    facility.rent +
    (s.fleet.cloud ? q.rental : Math.round(q.idlePower + (q.fullPower - q.idlePower) * utilization))
  const wages = payTeam(s)
  const office = overhead(s)
  const interest = finance(s).interest
  const delivery = Math.round(
    income * ((enterprise ? 0.24 - 0.02 * siteLevel(s, 'commerce', 0) : open ? 0.14 : 0.11) + fx.compliance),
  )
  const expenses = wages + office + compute + interest + delivery
  const net = income - expenses
  const medal = missionOutcome(s, { users, sla, income, training })
  const settlement = net + (medal?.cash ?? 0)
  const cashEnd = moneyRound(s.cash + settlement)
  const pointGain = researchGain(s) + (medal?.points ?? 0)
  const margin = income > 0 ? cap((income - compute - delivery) / income, -1, 1) : 0
  const adequate = m && m.safety >= 30 + s.turn * 1.07
  const serviceTrust = !m
    ? 0
    : Math.round(
        (sla > 0.95 && users > 0 ? 2 : sla < 0.85 ? -5 : 0) +
          (adequate ? 1 : -2) +
          (gap < -10 ? -2 : 0) +
          (s.pricing >= 1.6 ? -1 : 0) +
          (s.age.charter === 'community' && sla > 0.95 && users > 0 ? 1 : 0) +
          (open && users > 0 ? 1 : 0) -
          (fx.compliance > 0.02 && !adequate ? 3 : 0),
      )
  const trustChange = serviceTrust + (medal?.trust ?? 0)
  const feedback = !m
    ? tr(
        '还没有对外服务。完成训练后，到产品中心选择发布方式。',
        'No live service yet. When training finishes, launch a model in Products.',
      )
    : !serving?.ok
      ? tr(
          '线上模型无法装载，客户请求全部失败。请重新配置集群。',
          'The live model no longer fits. All requests failed. Reconfigure the cluster.',
        )
      : sla < 0.85
        ? tr(
            '“尖峰时段一直排队。” 推理资源不足，扩容或减少训练占用可挽回流失。',
            '“We’re stuck in a queue at peak hours.” Add inference capacity or lower the training cap.',
          )
        : gap < -10
          ? tr(
              '“我们换到了更强的模型。” 当前能力落后，优先升级模型或转向擅长的场景。',
              '“We switched to a stronger model.” Train a better model or focus on a market that suits its strengths.',
            )
          : !adequate
            ? tr(
                '“答案偶尔会编造事实。” 尝试语料过滤、偏好对齐或检索增强。',
                '“It still makes things up.” Try data filtering, preference alignment or retrieval.',
              )
            : s.pricing >= 1.6
              ? tr(
                  '“好用，但预算不太够。” 高定价保护客单价，却压低了用户增长。',
                  '“We like it, but it’s over budget.” Premium pricing protects revenue per user and slows adoption.',
                )
              : gap > 5
                ? tr(
                    '“这次的效果让人惊喜，已经推荐给同事。” 新用户正在进入。',
                    '“It worked so well I recommended it to my team.” Referrals are bringing in new users.',
                  )
                : open
                  ? tr(
                      '“部署文档帮我们省下了时间。” 社区正将模型接入更多项目。',
                      '“The deployment guide saved us hours.” More community projects are integrating your model.',
                    )
                  : enterprise
                    ? tr(
                        '“稳定交付比演示更重要。” 续费决策取决于可靠性和安全。',
                        '“Reliability matters more than a demo.” Renewals depend on uptime and safety.',
                      )
                    : tr(
                        '“接口稳定，可以放到生产里了。” 保持可用性，关注下一波竞争。',
                        '“The API is stable enough for production.” Maintain uptime and watch the next wave of releases.',
                      )
  return {
    m,
    training,
    serving,
    market,
    bar,
    fit,
    gap,
    reach,
    moved,
    retention,
    returning,
    servingTPS,
    trial,
    perMillion,
    demand,
    users,
    perUser,
    limit,
    sla,
    load,
    utilization,
    rate,
    income,
    wages,
    compute,
    facility,
    delivery,
    office,
    interest,
    expenses,
    net,
    settlement,
    medal,
    pointGain,
    cashEnd,
    margin,
    trustChange,
    feedback,
  }
}
