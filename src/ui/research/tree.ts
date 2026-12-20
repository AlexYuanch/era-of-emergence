import { TECHS, type Branch, type Tech } from '../../lab'
import { ageAt, ages, researchInfo } from '../../game/ages'
import type { Game } from '../../game/types'
import { tr } from '../../i18n'

// 每两列构成一个完整子图，手机一次展示一组。时代内的纵向位置为分叉留白。
export const columns: Branch[] = ['architecture', 'systems', 'data', 'alignment']
const step = 80
export const lane = 172
export const nodeWidth = 132
export const nodeHeight = 56
const heights = [5, 4, 4, 2]
const rows: Record<string, number> = {
  causal: 0.7,
  masked: 3,
  checkpoint: 0,
  mixed: 1,
  ddp: 2,
  pipeline: 3,
  zero: 4,
  bpe: 0,
  filter: 2,
  multilingual: 4,
  finetune: 1,
  swiglu: 0,
  moe: 1.15,
  rope: 3,
  flash: 1,
  fp8: 2,
  quant: 3,
  dedup: 0.5,
  code: 1.75,
  scale: 3,
  retrieve: 0,
  sft: 1,
  cot: 2,
  rlhf: 3,
  experts: 0,
  gqa: 1,
  mla: 2.5,
  speculate: 0,
  paging: 1.5,
  synthetic: 0,
  curriculum: 2.5,
  dpo: 0,
  verify: 1,
  grpo: 2,
  reasoning: 3,
  sparse: 0,
  compress: 1,
  engram: 0.5,
}
export const ageTops = ages.map((_, i) => heights.slice(0, i).reduce((sum, h) => sum + h * step + 34, 0))
export const treeHeight = ageTops[ages.length - 1] + heights[ages.length - 1] * step + 12
function position(tech: Tech) {
  const column = columns.indexOf(tech.branch)
  const age = ageAt(tech.turn)
  const x = ((column % 2) + 0.5) * lane
  const y = ageTops[age] + (rows[tech.id] + 0.5) * step + 6
  const previous = tech.requires.map(id => TECHS.find(t => t.id === id)!)
  const next = TECHS.filter(t => t.requires.includes(tech.id))
  return { tech, age, column, x, y, previous, next }
}

export const nodes = TECHS.map(position).sort((a, b) => a.y - b.y || a.column - b.column)
const positions = new Map(nodes.map(n => [n.tech.id, n]))

// 仅指定跨越中间节点时绕行的纵线。所有连接关系与方向都取自 requires。
// 同一来源的扇出分支共用干线，跨列依赖走两列间的独立通道。
const rails: Record<string, number> = {
  causal: 9,
  swiglu: 158,
  moe: 9,
  rope: 166,
  checkpoint: 186,
  mixed: 335,
  ddp: 176,
  flash: 176,
  bpe: 6,
  filter: 14,
  dedup: 158,
  scale: 14,
  code: 167,
  finetune: 335,
  sft: 335,
  cot: 186,
  verify: 335,
}

function wire(from: string, to: string) {
  const a = positions.get(from)!
  const b = positions.get(to)!
  const cross = a.column !== b.column
  const vertical = !cross && !nodes.some(n => n.column === a.column && n.y > a.y && n.y < b.y)
  if (vertical) {
    const end = b.y - nodeHeight / 2
    return `M${a.x} ${a.y + nodeHeight / 2} V${end - 4} M${b.x - 3} ${end - 6} l3 4 3 -4`
  }

  const rail = cross && from === 'sft' ? 176 : rails[from]
  const out = Math.sign(rail - a.x)
  const into = Math.sign(b.x - rail)
  const x1 = a.x + (out * nodeWidth) / 2
  const x2 = b.x - (into * nodeWidth) / 2
  // 不同前置从不同端口接入，避免把两个箭头叠在一起。
  const y1 = a.y + 12
  const y2 = b.y + (cross || from === 'ddp' ? -12 : 0)
  const r = 5
  return `M${x1} ${y1} H${rail - r * out} q${r * out} 0 ${r * out} ${r} V${y2 - r}
    q0 ${r} ${r * into} ${r} H${x2 - 3 * into} m${-3 * into} -3 l${4 * into} 3 ${-4 * into} 3`
}

export const edges = nodes.flatMap(({ tech, column }) =>
  tech.requires.map(from => ({
    from,
    to: tech.id,
    column,
    path: wire(from, tech.id),
    cross: positions.get(from)!.column !== column,
  })),
)

export function routeTo(id: string, visited = new Set<string>()) {
  if (!visited.has(id)) {
    visited.add(id)
    for (const parent of positions.get(id)!.tech.requires) routeTo(parent, visited)
  }
  return visited
}

// data-status 是原有样式与测试的固定键，仅翻译可见状态。
const statusEn = { 已学: 'Researched', 锁定: 'Locked', 待研: 'Pending', 可研: 'Ready' }

export function describe(game: Game, node: (typeof nodes)[number]) {
  const info = researchInfo(game, node.tech)
  const shortage = info.cost - game.points
  const reason = info.known
    ? info.locked
    : game.status !== 'playing'
      ? tr('本局已结束', 'This game has ended')
      : info.locked ||
        (game.ap < 1
          ? tr('本季行动点不足', 'Not enough AP this quarter')
          : shortage > 0
            ? tr(`还差 ${shortage} 科研点`, `Need ${shortage} more RP`)
            : '')
  const statusKey = info.known ? '已学' : info.locked ? '锁定' : reason ? '待研' : '可研'
  const status = tr(statusKey, statusEn[statusKey])
  return { ...node, ...info, statusKey, status, reason }
}

export type Entry = ReturnType<typeof describe>
