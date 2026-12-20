import { history } from '../history'
import { tr } from '../i18n'
import { ACCELERATORS, familyOf, TECHS } from '../lab'
import { FINAL_TURN, pct, short, yuan } from './format'
import { reviewBacklog } from './responsibility'
import type { Game, Release, MissionRoute } from './types'
import { marketSize } from './world'

export const assignments = [
  'tensor2tensor',
  'glue',
  'xlm',
  'distilbert',
  'mmlu',
  'prompt-tuning',
  'cot-paper',
  'helm',
  'flash2',
  'graphrag',
  's1-scaling',
  'ocr-compression',
  'bartz-final',
].map(id => history.find(item => item.id === id)!)

export function missionWindow(turn: number) {
  const index = assignments.findLastIndex(m => m.turn <= turn)
  if (index === -1) return
  const event = assignments[index]
  return { index, event, start: event.turn, end: (assignments[index + 1]?.turn ?? FINAL_TURN + 1) - 1 }
}
type Target = 'research' | 'train' | 'product' | 'staff' | 'fleet' | 'center'
type Check = { title: string; met: boolean; target: Target }
type Forecast = { users: number; sla: number; income: number; training?: { left: number } }
export function currentMedal(s: Game) {
  const id = missionWindow(s.turn)?.event.id
  return id ? s.ledger.find(l => l.medal?.source === id)?.medal : undefined
}
export function missionLock(s: Game) {
  if (s.status !== 'playing') return tr('本局已结束', 'Game over')
  if (!missionWindow(s.turn)) return tr('下季开放', 'Opens next quarter')
  if (s.mission) return tr('本期已接单', 'Already accepted a contract')
  if (currentMedal(s)) return tr('本期已结案', 'This contract is closed')
  return ''
}

/** Each condition is evaluated at settlement, including models about to finish this turn. */
export function missionGoals(s: Game, f: Forecast, route: MissionRoute) {
  const window = missionWindow(s.turn)
  if (!window) return
  const { start, end, index, event } = window
  const m = s.models.find(x => x.id === s.live)
  const pool = f.training?.left === 1 && s.job ? [...s.models, { ...s.job.model, turn: s.turn }] : s.models
  const recent = pool.filter(x => x.turn >= start)
  const chip = ACCELERATORS.find(x => x.id === s.fleet.gpu)!
  const check = (title: string, met: boolean, target: Target): Check => ({ title, met, target })
  const tech = (id: string) => check(TECHS.find(t => t.id === id)!.name, s.tech.includes(id), 'research')
  const newRun = (label: string, match: (m: Release) => boolean) => check(label, recent.some(match), 'train')
  const publish = (label: string, match: (m: Release) => boolean) => check(label, !!m && match(m), 'product')
  const audience = (n: number) => check(tr('活跃用户 ', 'Active users ') + short(n), f.users >= n, 'product')
  const capacity = (n = 0.95) => check(tr('满足率 ', 'Served ') + pct(n), f.users > 0 && f.sla >= n, 'fleet')
  const storage = (tier: number) =>
    check(
      tr('存储 ≥ ', 'Storage ≥ ') + ['2 TB', '16 TB', '256 TB', '8 PB'][tier],
      s.facility.storage >= tier,
      'center',
    )
  const routing = () => check(tr('接通本季链路', 'Connect the data path'), !!s.routing, 'center')
  const lab = route === 'lab'
  const points = lab ? 12 + index * 2 : 0
  const cash = lab ? 0 : Math.round((20000 + index * 7500 + marketSize(start) * 0.55) / 1000) * 1000
  const trust = lab ? 3 : 2
  const brief = (title: string, ...checks: Check[]) => {
    const count = checks.filter(c => c.met).length
    return {
      title,
      route,
      source: event.id,
      start,
      end,
      checks,
      count,
      complete: count === checks.length,
      points,
      cash,
      trust,
    }
  }
  switch (event.id) {
    case 'tensor2tensor':
      return lab
        ? brief(
            tr('小样复现', 'Pilot replication'),
            tech('bpe'),
            check(tr('完成两个模型', 'Finish two models'), pool.length >= 2, 'train'),
          )
        : brief(tr('首批开发者', 'First developers'), audience(600), capacity(0.9))
    case 'glue':
      return lab
        ? brief(
            tr('多任务基线', 'Multitask baseline'),
            tech('finetune'),
            newRun(tr('新训 Encoder', 'New encoder'), x => x.route === 'encoder'),
          )
        : brief(
            tr('云端测评', 'Cloud evaluation'),
            check(tr('租用 TPU', 'Rent TPUs'), !!s.fleet.count && familyOf(chip) === 'TPU', 'fleet'),
            capacity(),
          )
    case 'xlm':
      return lab
        ? brief(
            tr('跨语种筛选', 'Cross-language filtering'),
            tech('filter'),
            newRun(tr('新训精选语料模型', 'New curated run'), x => x.data === 'curated'),
          )
        : brief(
            tr('开放词库', 'Open lexicon'),
            check(tr('开放两个版本', 'Open two releases'), s.openModels.length >= 2, 'product'),
            audience(2500),
          )
    case 'distilbert':
      return lab
        ? brief(
            tr('小模型挑战', 'Small model sprint'),
            tech('mixed'),
            newRun(tr('新训 ≤ 350M', 'New model ≤ 350M'), x => x.params <= 0.35 && !x.parent),
          )
        : brief(
            tr('边缘试点', 'Local pilot'),
            check(tr('使用 NPU', 'Use NPUs'), !!s.fleet.count && familyOf(chip) === 'NPU', 'fleet'),
            capacity(),
          )
    case 'mmlu':
      return lab
        ? brief(
            tr('多科测评', 'Broad evaluation'),
            tech('multilingual'),
            newRun(tr('新模型能力 ≥ 42', 'New score ≥ 42'), x => x.quality >= 42),
          )
        : brief(
            tr('并行语料仓', 'Parallel archive'),
            storage(2),
            check(tr('团队 ≥ 8 人', 'Team of 8+'), s.team >= 8, 'staff'),
          )
    case 'prompt-tuning':
      return lab
        ? brief(
            tr('轻量对齐', 'Lightweight alignment'),
            tech('sft'),
            newRun(tr('新训指令版本', 'New SFT version'), x => x.tech.includes('sft')),
          )
        : brief(
            tr('企业内测', 'Enterprise pilot'),
            publish(tr('上线企业订阅', 'Offer subscriptions'), () => s.channel === 'enterprise'),
            capacity(0.98),
          )
    case 'cot-paper':
      return lab
        ? brief(
            tr('推理轨迹', 'Reasoning traces'),
            tech('cot'),
            newRun(
              tr('新推理分 ≥ 48', 'New reasoning ≥ 48'),
              m => m.reasoning >= 48 && m.route !== 'encoder',
            ),
          )
        : brief(tr('推理流水线', 'Inference pipeline'), routing(), audience(50000))
    case 'helm':
      return lab
        ? brief(
            tr('安全评测', 'Safety benchmark'),
            tech('rlhf'),
            newRun(tr('新安全分 ≥ 65', 'New safety ≥ 65'), x => x.safety >= 65),
          )
        : brief(
            tr('可信上线', 'Verified launch'),
            publish(tr('审计覆盖在线模型', 'Audit the live model'), x => s.governance.audited >= x.id),
            capacity(),
          )
    case 'flash2':
      return lab
        ? brief(
            tr('长序列内核', 'Long-sequence kernel'),
            tech('flash'),
            newRun(tr('新训 4K 上下文', 'New 4K+ context'), x => x.context >= 4096),
          )
        : brief(
            tr('吞吐验收', 'Throughput test'),
            routing(),
            check(tr('机房 ≥ 6 MW', 'Facility ≥ 6 MW'), s.facility.center >= 2, 'center'),
            capacity(),
          )
    case 'graphrag':
      return lab
        ? brief(
            tr('检索增强', 'Retrieval lab'),
            tech('retrieve'),
            newRun(tr('新训检索模型', 'New retrieval model'), x => x.tech.includes('retrieve')),
          )
        : brief(
            tr('知识库托管', 'Knowledge hosting'),
            storage(2),
            publish(tr('在线上下文 ≥ 8K', 'Live context ≥ 8K'), x => x.context >= 8192),
            capacity(),
          )
    case 's1-scaling':
      return lab
        ? brief(
            tr('推理预算', 'Reasoning budget'),
            tech('reasoning'),
            newRun(tr('新做推理后训练', 'New reasoning tune'), x => x.recipe === 'reason'),
          )
        : brief(
            tr('推理即服务', 'Reasoning service'),
            publish(tr('上线推理分 ≥ 76', 'Live reasoning ≥ 76'), x => x.reasoning >= 76),
            audience(1000000),
          )
    case 'ocr-compression':
      return lab
        ? brief(
            tr('超长上下文', 'Extended context'),
            tech('compress'),
            newRun(tr('新训上下文 ≥ 32K', 'New 32K+ context'), x => x.context >= 32768),
          )
        : brief(
            tr('文档数据中心', 'Document campus'),
            storage(3),
            check(tr('液冷园区', 'Liquid cooling'), s.facility.center === 3, 'center'),
            routing(),
          )
    case 'bartz-final':
      return lab
        ? brief(
            tr('开放许可复现', 'Open-license run'),
            tech('dedup'),
            newRun(
              tr('新训 Common Pile', 'New Common Pile run'),
              x => x.source === 'common-pile' && !x.parent,
            ),
          )
        : brief(
            tr('版权验收', 'Rights review'),
            check(
              tr('已发布核查量 ≤ 35', 'Review load ≤ 35'),
              s.released.length > 0 && reviewBacklog(s) <= 35,
              'product',
            ),
            check(tr('服务营收 ≥ ', 'Revenue ≥ ') + yuan(1000000), f.income >= 1e6, 'product'),
          )
  }
}
export function missionOutcome(s: Game, f: Forecast) {
  const goal = s.mission && missionGoals(s, f, s.mission.route)
  if (!goal || (!goal.complete && s.turn < goal.end)) return
  const success = goal.complete
  return {
    source: goal.source,
    route: goal.route,
    title: goal.title,
    success,
    cash: success ? goal.cash : 0,
    points: success ? goal.points : 0,
    trust: success ? goal.trust : -3,
  }
}
