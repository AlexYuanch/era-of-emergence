/** 走公开的游戏指令，任何资金、模型和科研点都必须在局内获得。 */
import { act, createGame } from '../src/game/engine'
import { TECHS, estimate, evaluate, type Plan } from '../src/lab'
import {
  dataPrice,
  exchange,
  finance,
  labOf,
  maxTeam,
  outlook,
  payTeam,
  recruitCost,
} from '../src/game/business'
import { projectLock, researchInfo } from '../src/game/ages'
import type { Action, Game, Path } from '../src/game/types'

export type Strategy = Path | 'value' | 'idle' | 'stale'
export function run(
  strategy: Strategy = 'value',
  seed = 20170612,
  expert = false,
  site: 0 | 1 = 0,
  historical = true,
) {
  let s: Game = createGame(undefined, seed, expert, historical)
  const actions: Action[] = []
  function move(a: Action) {
    const r = act(s, a)
    if (!r.ok) throw new Error(s.turn + ' ' + JSON.stringify(a) + ' ' + r.message)
    s = r.game
    actions.push(a)
  }
  function priorityTech() {
    const targets = [
      'causal',
      'bpe',
      'ddp',
      'mixed',
      'checkpoint',
      'filter',
      'finetune',
      'zero',
      'swiglu',
      'multilingual',
      'rope',
      'moe',
      'pipeline',
      'dedup',
      'sft',
      'code',
      'scale',
      'flash',
      'quant',
      'cot',
      'rlhf',
      'gqa',
      'paging',
      'verify',
      'fp8',
      'dpo',
      'retrieve',
      'grpo',
      'experts',
      'mla',
      'reasoning',
      'curriculum',
      'synthetic',
      'speculate',
      'sparse',
      'engram',
      'compress',
    ]
    for (const id of targets) {
      const tech = TECHS.find(x => x.id === id)!
      const r = researchInfo(s, tech)
      if (r.locked || s.points < r.cost || tech.turn > s.turn + (s.turn > 8 ? 4 : 5)) continue
      move({ type: 'research', id })
      return true
    }
    return false
  }
  const open = strategy === 'ecosystem'
  const commercial = strategy === 'commerce'
  const cycle = [0, 4, 8, 12, 16, 20, 23, 26, 29, 32, 35, 37]
  let i = 0
  while (s.status === 'playing') {
    const t = s.turn
    if (s.age.index && !s.age.charter) move({ type: 'charter', charter: t <= 11 ? 'academy' : 'community' })
    if (s.decision) {
      const c = s.decision.choices
        .map(
          (x, j) =>
            [
              j,
              (x.cost ?? 0) > s.cash * 0.25
                ? -1e6
                : (x.trust ?? 0) * 2 + (x.points ?? 0) * 0.3 + (x.demand ?? 0) * 10 - (x.effort ?? 0) * 8,
            ] as const,
        )
        .sort((a, b) => b[1] - a[1])[0]
      move({ type: 'choice', option: c[0] })
    }
    if (strategy === 'idle' || (strategy === 'stale' && t > 2)) {
      move({ type: 'next' })
      continue
    }
    if (t === 0) {
      move({ type: 'fleet', fleet: { gpu: '1080ti', count: 4, ram: 32, cloud: false } })
      priorityTech()
    }
    if (
      (t > 0 && t % 4 === 0) ||
      t === 2 ||
      s.cash < outlook(s).expenses * 1.1 ||
      (s.growth > 0.3 && t > 28 && !commercial)
    ) {
      const v = finance(s)
      const ipo = v.offers.find(o => o.id === 'ipo' && !o.reason)
      const option =
        ipo ??
        v.offers.find(
          o =>
            !o.reason &&
            (commercial
              ? o.id === 'lean' && s.capital.founder > 0.48
              : (s.capital.founder > 0.15 && o.id === 'scale') || o.id === 'follow'),
        )
      if (option && s.ap) move({ type: 'capital', order: { type: 'raise', id: option.id } })
    }
    const latest = s.models.at(-1)
    if (s.ap && latest && latest.id !== s.live) {
      move({
        type: 'deploy',
        id: latest.id,
        channel: open ? 'open' : commercial ? 'enterprise' : 'api',
        pricing: open ? 0.85 : 1,
      })
    }
    if (s.ap && strategy !== 'value' && strategy !== 'stale' && !projectLock(s, strategy)) {
      move({ type: 'project', path: strategy, site })
    }
    if (s.ap && t > 0 && (t % 3 === 0 || s.team === 1)) {
      const count = Math.min(maxTeam(s), Math.ceil(2 * 1.16 ** t))
      if (count > s.team && recruitCost(s, count) + payTeam(s, count) * 3 < s.cash * 0.46)
        move({ type: 'staff', team: count })
    }
    const hardware = (
      [
        [0, '1080ti', 4],
        [4, 'v100', 8],
        [8, 'v100', 16],
        [14, 'a100', 64],
        [18, 'a100', 256],
        [23, 'h100', 1024],
        [26, 'h100', 4096],
        [28, 'h200', 8192],
        [31, 'b200', 16384],
        [34, 'b300', 65536],
      ] as const
    )
      .filter(a => a[0] <= t)
      .at(-1)!
    if (s.ap && t >= 4 && hardware[2] > s.fleet.count) {
      const fleet = { gpu: hardware[1], count: hardware[2], ram: t < 14 ? 64 : 128, cloud: false }
      if (exchange(s, fleet).cost < s.cash * 0.4 && !s.job) move({ type: 'fleet', fleet })
    }
    while (s.ap > 1 && priorityTech()) {
      /* 研发留出一个行动点 */
    }
    if (s.ap && !s.job && i < cycle.length && t >= cycle[i]) {
      const scale = [0.16, 0.6, 1.2, 3, 7, 12, 20, 35, 72, 160, 300, 600][i]
      const moe = scale >= 72 && s.tech.includes('moe')
      let trained = false
      for (const ratio of [1, 0.65, 0.35, 0.15, 0.08]) {
        const params = Number((scale * ratio).toFixed(3))
        const plan: Plan = {
          route: moe ? 'moe' : 'dense',
          params,
          tokens: params * (moe ? 10 : 20),
          context: s.tech.includes('mla')
            ? 16384
            : s.tech.includes('flash')
              ? 4096
              : t >= 14
                ? 2048
                : t >= 4
                  ? 1024
                  : 512,
          data: t !== 0 || strategy === 'science' ? 'curated' : 'web',
          parallel: s.tech.includes('zero') ? 'zero' : t > 0 ? 'shard' : 'dp',
        }
        const e = estimate(labOf(s), plan)
        if (
          e.ok &&
          e.days < 95 &&
          dataPrice(s, e.dataCost) < s.cash * 0.18 &&
          evaluate(labOf(s), plan).quality > s.high.quality
        ) {
          move({ type: 'train', name: '', plan })
          trained = true
          break
        }
      }
      if (trained || (i + 1 < cycle.length && cycle[i + 1] <= t)) i++
    }
    if (s.ap && s.live && s.trust < 85 && s.cash > 100000) move({ type: 'audit' })
    if (t >= 18 && s.live && s.cash > 1e6 && s.ap) move({ type: 'campaign' })
    while (s.ap && priorityTech()) {
      /* 充分利用本季资源 */
    }
    move({
      type: 'focus',
      focus: t < 14 ? 'research' : s.job && outlook(s).training!.left > 1 ? 'systems' : 'sales',
    })
    move({ type: 'next' })
  }
  return { game: s, actions }
}
