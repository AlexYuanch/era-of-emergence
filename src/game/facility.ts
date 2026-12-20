import { tr } from '../i18n'
import { ACCELERATORS, type Plan } from '../lab'
import { cap, when } from './format'
import type { Fleet, Game } from './types'

export type Facility = { storage: number; center: number }
export function storageTiers() {
  return [
    { label: tr('本地磁盘', 'Local disks'), turn: 0, gb: 2000, feed: 1, price: 0 },
    { label: tr('NVMe 缓存', 'NVMe cache'), turn: 0, gb: 16000, feed: 1.08, price: 24000 },
    { label: tr('并行文件系统', 'Parallel file system'), turn: 6, gb: 256000, feed: 1.18, price: 540000 },
    { label: tr('分层存储池', 'Tiered storage'), turn: 28, gb: 8000000, feed: 1.27, price: 18000000 },
  ]
}
export function centerTiers() {
  return [
    { label: tr('工作室', 'Studio'), turn: 0, kw: 8, pue: 1.35, price: 0 },
    { label: tr('托管机柜', 'Colocation'), turn: 0, kw: 180, pue: 1.26, price: 72000 },
    { label: tr('互联机房', 'Cluster hall'), turn: 12, kw: 6000, pue: 1.17, price: 3600000 },
    { label: tr('液冷园区', 'Liquid cooling'), turn: 23, kw: 150000, pue: 1.09, price: 128000000 },
  ]
}
export function facilityQuote(s: Game, next: Facility) {
  const previous = s.facility
  const stores = storageTiers(),
    halls = centerTiers()
  const store = stores[next.storage],
    hall = halls[next.center]
  if (!Number.isInteger(next.storage) || !Number.isInteger(next.center) || !store || !hall)
    return { cost: 0, error: tr('无效配置', 'Invalid configuration') }
  const cost =
    store.price + halls[next.center].price - stores[previous.storage].price - halls[previous.center].price
  const ready = Math.max(store.turn, hall.turn)
  const error =
    next.storage < previous.storage || next.center < previous.center
      ? tr('已建成的设施不能降级', 'Facilities cannot be downgraded')
      : !cost
        ? tr('选择要升级的设施', 'Select an upgrade')
        : ready > s.turn
          ? tr('开放于 ', 'Available in ') + when(ready)
          : s.flags.includes('facility')
            ? tr('本季已升级', 'Already upgraded this quarter')
            : cost > s.cash
              ? tr('现金不足', 'Not enough cash')
              : ''
  return { cost, error }
}

export function storageGB(gb: number) {
  const [scale, unit] =
    gb >= 1e6 ? ([1e6, ' PB'] as const) : gb >= 1000 ? ([1000, ' TB'] as const) : ([1, ' GB'] as const)
  return Number((gb / scale).toFixed(2)) + unit
}
export function powerKW(kw: number) {
  return kw >= 1000 ? Number((kw / 1000).toFixed(2)) + ' MW' : Number(kw.toFixed(2)) + ' kW'
}
export function workingSet(plan: Plan) {
  // 4 B/token for token IDs plus one resumable training checkpoint (16 B/parameter).
  const total = plan.tokens * 4 + plan.params * 16
  return Number.isFinite(total) && total > 0 ? Math.ceil(total) : 0
}
export function facilityStats(s: Game, fleet: Fleet = s.fleet, workload?: Plan) {
  const hall = centerTiers()[s.facility.center],
    store = storageTiers()[s.facility.storage]
  const device = ACCELERATORS.find(g => g.id === fleet.gpu)
  const count = Number.isSafeInteger(fleet.count) && fleet.count > 0 ? fleet.count : 0
  const kw = fleet.cloud || !device ? 0 : (count * (device.watts * 1.35 + 40 + fleet.ram * 0.18)) / 1000
  const archived = Math.ceil(s.models.reduce((used, model) => used + 2 * model.params, 0))
  const plan =
    workload ?? (s.job ? { ...s.job.model, tokens: s.job.workTokens ?? s.job.model.tokens } : undefined)
  const gb = archived + (plan ? workingSet(plan) : 0)
  const active = s.turn >= s.expansionAt || s.facility.center > 0 || s.facility.storage > 0
  const spill = active ? Math.max(0, kw - hall.kw) : 0
  const remote = active ? Math.max(0, gb - store.gb) : 0
  const pressure = kw ? spill / kw : 0
  const saturation = gb ? remote / gb : 0
  const network = 1 - 0.15 * pressure
  const io = store.feed * (1 - 0.28 * saturation)
  const powerFactor = (hall.pue / 1.35) * (1 - pressure) + 1.23 * pressure
  const rent = Math.ceil(remote * 1.8)
  const dispatch = s.routing ? 1.12 : 1
  return {
    hall,
    store,
    kw,
    gb,
    archived,
    spill,
    remote,
    rent,
    network,
    io,
    powerFactor,
    dispatch,
    powerUsed: cap(kw / hall.kw, 0, 1),
    diskUsed: cap(gb / store.gb, 0, 1),
  }
}
