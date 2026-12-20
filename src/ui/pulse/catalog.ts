import {
  Activity,
  Award,
  BadgeAlert,
  Cpu,
  FlaskConical,
  Gauge,
  Landmark,
  Lightbulb,
  MessageCircle,
  Network,
  PackageCheck,
  Rocket,
  ShieldCheck,
  TrendingUp,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { researchInfo } from '../../game/ages'
import { exchange, type outlook } from '../../game/business'
import { comma, exactYuan, pct, short, when, yuan } from '../../game/format'
import { currentMedal, missionGoals, missionWindow } from '../../game/missions'
import { canSprint, pilotFee, pilotLoad } from '../../game/opening'
import type { Action, Game } from '../../game/types'
import { activeEvents, actorName, alias, effectText, impactNames } from '../../game/world'
import { tr } from '../../i18n'
import { TECHS } from '../../lab'
import type { PanelName, Section } from '../contracts'

export type Site = 'staff' | 'capital' | 'research' | 'fleet' | 'train' | 'product' | 'news'
export type Signal = {
  site: Site
  icon: LucideIcon
  label: string
  title: string
  detail: string
  target: PanelName
  section?: Section
  link: string
  warning?: boolean
  shortcut?: { action: Action; confirm: string }
  strength?: number
  progress?: number
}

// Only effects that the simulation actually applies. One district may receive several different effects.
export function marketSignals(s: Game): Signal[] {
  const routes = {
    quality: ['train', Gauge],
    efficiency: ['research', Activity],
    supply: ['fleet', Cpu],
    capital: ['capital', Landmark],
    open: ['product', Network],
    demand: ['product', TrendingUp],
    regulation: ['staff', ShieldCheck],
    talent: ['staff', UsersRound],
  } as const
  return activeEvents(s.turn).map(event => {
    const [site, icon] = routes[event.impact]
    return {
      site,
      icon,
      label: impactNames[event.impact],
      title: effectText(event, s),
      detail: actorName(event.actor, s.turn) + ' · ' + alias(event.title),
      target: 'news',
      section: `story:${event.id}`,
      strength: event.strength,
      link: tr('查看事件与应对', 'Event & response'),
    }
  })
}

// Put risks first. The markers are optional shortcuts, not a replacement for the district controls.
export function actionSignals(s: Game, f: ReturnType<typeof outlook>): Signal[] {
  if (s.status !== 'playing') return []
  const result: Signal[] = []
  const add = (signal: Signal) => {
    if (result.length < 3 && !result.some(x => x.site === signal.site)) result.push(signal)
  }
  if (f.cashEnd < 0)
    add({
      site: 'capital',
      icon: BadgeAlert,
      warning: true,
      label: tr('破产预警', 'Cash warning'),
      title: tr('季末缺口 ', 'Shortfall ') + exactYuan(-f.cashEnd),
      detail: tr(
        '结算时现金为负会破产。可先融资或出售持仓。',
        'Negative closing cash ends the game. Raise funds or sell holdings first.',
      ),
      target: 'capital',
      link: tr('筹措资金', 'Raise funds'),
    })
  const policy = s.age.index > 0 && !s.age.charter
  if (policy || s.decision)
    add({
      site: 'staff',
      icon: MessageCircle,
      label: tr('待决事项', 'Decision due'),
      title: policy ? tr('选择时代方针', 'Choose an age policy') : s.decision!.title,
      detail: policy
        ? tr('本次选择将持续整个时代。', 'Your choice lasts for this age.')
        : s.decision!.choices.map(c => c.name).join(' · '),
      target: 'decision',
      link: tr('查看选项', 'Review options'),
    })
  if (f.m && (!f.serving?.ok || f.sla < 0.9))
    add({
      site: 'fleet',
      icon: Gauge,
      warning: true,
      label: tr('推理拥塞', 'Capacity alert'),
      title: tr('需求满足率 ', 'Demand served ') + pct(f.sla, 1),
      detail:
        tr('预计服务 ', 'Serving ') + short(f.users) + ' / ' + short(f.demand) + tr(' 名用户', ' users'),
      target: s.job && f.serving?.ok ? 'train' : 'fleet',
      link:
        s.job && f.serving?.ok ? tr('调整训练配额', 'Adjust training cap') : tr('检查集群', 'Check cluster'),
      progress: f.sla,
    })
  if (s.ap && !s.fleet.count && !s.flags.includes('fleet')) {
    const fleet = { gpu: '1080ti', count: 4, ram: 32, cloud: false }
    const cost = exchange(s, fleet).cost
    const starter = !s.turn && s.cash >= cost
    add({
      site: 'fleet',
      icon: Cpu,
      label: tr('配置算力', 'Set up compute'),
      title: starter ? '4 × GTX 1080 Ti' : tr('集群尚未配置', 'No chips installed'),
      detail: starter
        ? tr('每卡配 32 GB 主机内存。采购后剩余 ', '32 GB host RAM per GPU. Cash after purchase ') +
          exactYuan(s.cash - cost)
        : tr('配置集群后才能开始训练。', 'Set up a cluster to start training.'),
      target: 'fleet',
      link: starter ? tr('自选配置', 'Customize') : tr('配置集群', 'Set up cluster'),
      shortcut: starter
        ? {
            action: { type: 'fleet', fleet },
            confirm: tr('采购 ', 'Buy ') + exactYuan(cost) + tr(' · 1 行动', ' · 1 AP'),
          }
        : undefined,
    })
  }
  if (canSprint(s) || (s.cash >= pilotFee && pilotLoad(s))) {
    const fresh = canSprint(s)
    add({
      site: fresh ? 'staff' : 'product',
      icon: Rocket,
      label: fresh ? tr('极速开局', 'Quick start') : tr('本季试发', 'Pilot launch'),
      title: tr('首季就能上线', 'Launch this quarter'),
      detail: fresh
        ? tr(
            '花 3 个行动点完成配置、研发和短训。对比三种发布渠道的预期收入。',
            'Spend 3 AP on setup, research and a short run. Compare revenue across three launch channels.',
          )
        : tr('本次短训符合试发条件，可提前服务首批用户。', 'This short run qualifies for an early release.'),
      target: 'launch',
      link: tr('比较首发方案', 'Compare launches'),
    })
  }
  const latest = s.models.at(-1)
  if (s.ap && latest && !s.released.includes(latest.id))
    add({
      site: 'product',
      icon: PackageCheck,
      label: tr('新版本入库', 'Model ready'),
      title: latest.name,
      detail:
        tr('综合能力 ', 'Capability ') + latest.quality + ' · ' + tr('安全 ', 'Safety ') + latest.safety,
      target: 'product',
      link: tr('选择发布方式', 'Review launch'),
    })
  const period = missionWindow(s.turn)
  if (period && !currentMedal(s)) {
    const goal = s.mission && missionGoals(s, f, s.mission.route)
    add({
      site: 'news',
      icon: Award,
      label: tr('限时委托', 'Contract'),
      title: goal?.title ?? tr('本期委托可接取', 'Contracts available'),
      detail:
        (goal ? goal.count + '/' + goal.checks.length + ' · ' : '') + tr('截止 ', 'Due ') + when(period.end),
      progress: goal ? goal.count / goal.checks.length : undefined,
      target: 'missions',
      link: tr('查看委托', 'View contract'),
    })
  }
  if (s.job && f.training)
    add({
      site: 'train',
      icon: Activity,
      label: tr('训练进度', 'Training'),
      title: s.job.model.name,
      detail:
        pct(s.job.progress, 1) +
        ' → ' +
        pct(Math.min(1, s.job.progress + f.training.delta), 1) +
        tr(' · 季末预计', ' · Forecast'),
      progress: s.job.progress + f.training.delta,
      target: 'train',
      link: tr('调整训练配额', 'Adjust training cap'),
    })
  if (s.ap && s.fleet.count && !s.job && !latest)
    add({
      site: 'train',
      icon: FlaskConical,
      label: tr('首个模型', 'First model'),
      title: tr('选择训练配方', 'Pick a recipe'),
      detail: tr(
        '训练启动时会锁定模型架构，先检查已掌握的技术。',
        'Architecture locks in at launch. Check your research before training.',
      ),
      target: 'train',
      link: tr('配置训练', 'Configure training'),
    })
  if (s.ap && result.length < 3) {
    const ready = TECHS.map(tech => ({ tech, ...researchInfo(s, tech) })).filter(
      r => !r.locked && r.cost <= s.points,
    )
    const pick = ready.find(r => r.boost?.[1]) ?? ready.find(r => r.tech.id === 'bpe') ?? ready[0]
    if (pick)
      add({
        site: 'research',
        icon: Lightbulb,
        label: tr(ready.length + ' 项可研究', ready.length + ' available'),
        title: alias(pick.tech.name),
        detail: alias(pick.tech.summary),
        target: 'research',
        section: `tech:${pick.tech.id}`,
        link: tr('科技树', 'Tech tree'),
        shortcut: {
          action: { type: 'research', id: pick.tech.id },
          confirm: tr('研究 · ' + pick.cost + ' 科研点 · 1 行动', 'Research · ' + pick.cost + ' RP · 1 AP'),
        },
      })
  }
  if (f.m)
    add({
      site: 'product',
      icon: UsersRound,
      label: tr('用户反馈', 'User feedback'),
      title: tr('预计用户 ', 'Est. users ') + comma(f.users),
      detail: f.feedback,
      target: 'product',
      link: tr('查看产品', 'Products'),
    })
  if (!s.ap || !result.length)
    add({
      site: 'staff',
      icon: Wallet,
      label: tr('季末预测', 'Forecast'),
      title: tr('现金 ', 'Cash ') + yuan(f.cashEnd),
      detail: tr('营收 ', 'Revenue ') + yuan(f.income) + ' · ' + tr('支出 ', 'Costs ') + yuan(f.expenses),
      target: 'next',
      link: tr('预览结算', 'Preview settlement'),
    })
  return result
}
