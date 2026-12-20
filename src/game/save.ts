import { experimentIds } from './experiments'
import { trialIds } from './trials'
import { corpusIds } from '../lab/data'
import { tr } from '../i18n'
import { z } from 'zod'
import type { Action, Game } from './types'
import { act, createGame, defaultCompany } from './engine'
import { safeTitle } from './format'

const integer = z.number().int().nonnegative()
const word = z.string().max(64)
const plan = z.object({
  route: z.enum(['dense', 'encoder', 'moe']),
  params: z.number().positive().max(10000),
  tokens: z.number().positive().max(1e6),
  context: integer,
  data: z.enum(['web', 'curated', 'synthetic']),
  source: z.enum(corpusIds).optional(),
  parallel: z.enum(['dp', 'shard', 'zero']),
})
const order = z.discriminatedUnion('type', [
  z.object({ type: z.literal('raise'), id: z.enum(['lean', 'scale', 'ipo', 'follow']) }),
  z.object({ type: z.enum(['buy', 'sell']), id: z.enum(['CORE', 'CLOUD', 'CHIP']), shares: integer }),
  z.object({ type: z.enum(['draw', 'repay']), amount: integer }),
])
const command = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('distill'),
    parent: integer,
    ratio: z.union([z.literal(0.5), z.literal(0.25)]),
    parallel: z.enum(['dp', 'shard', 'zero']),
    name: word,
  }),
  z.object({ type: z.literal('experiment'), id: z.enum(experimentIds), answer: integer.max(65535) }),
  z.object({ type: z.literal('assess'), model: integer, answers: z.string().regex(/^[01]{3}$/) }),
  z.object({ type: z.literal('trial'), id: z.enum(['standard', ...trialIds]) }),
  z.object({ type: z.literal('mission'), route: z.enum(['lab', 'market']) }),
  z.object({ type: z.literal('route'), turns: z.string().regex(/^[0-3]{9}$|^[0-3]{16}$/) }),
  z.object({
    type: z.literal('facility'),
    facility: z.object({ storage: integer.max(3), center: integer.max(3) }),
  }),
  z.object({ type: z.literal('sprint'), channel: z.enum(['open', 'api', 'enterprise']) }),
  z.object({ type: z.literal('pilot'), channel: z.enum(['open', 'api', 'enterprise']) }),
  z.object({ type: z.literal('rename'), name: word }),
  z.object({
    type: z.literal('fleet'),
    fleet: z.object({ gpu: word, ram: integer, count: integer, cloud: z.boolean() }),
  }),
  z.object({ type: z.literal('research'), id: word }),
  z.object({ type: z.literal('train'), plan, name: word }),
  z.object({
    type: z.literal('tune'),
    parent: integer,
    recipe: z.enum(['align', 'reason']),
    parallel: z.enum(['dp', 'shard', 'zero']),
    name: word,
  }),
  z.object({ type: z.literal('allocation'), value: z.number() }),
  z.object({
    type: z.literal('deploy'),
    id: integer,
    channel: z.enum(['open', 'api', 'enterprise']),
    pricing: z.number(),
  }),
  z.object({ type: z.literal('staff'), team: integer }),
  z.object({ type: z.literal('focus'), focus: z.enum(['research', 'systems', 'sales']) }),
  z.object({ type: z.literal('capital'), order }),
  z.object({
    type: z.literal('project'),
    path: z.enum(['science', 'ecosystem', 'commerce']),
    site: z.union([z.literal(0), z.literal(1)]).optional(),
  }),
  z.object({ type: z.literal('charter'), charter: z.enum(['academy', 'infrastructure', 'community']) }),
  z.object({ type: z.literal('choice'), option: integer }),
  ...(['campaign', 'audit', 'cancel', 'next'] as const).map(type => z.object({ type: z.literal(type) })),
])
export const MAX_ACTIONS = 4096
const schema = z.object({
  format: z.literal('eoe-1'),
  expansionAt: integer.max(39).optional(),
  historical: z.boolean().optional(),
  seed: integer.max(4294967295),
  expert: z.boolean(),
  company: word,
  actions: z.array(command).max(MAX_ACTIONS),
})
export interface Trace {
  format: 'eoe-1'
  expansionAt?: number
  historical?: boolean
  seed: number
  expert: boolean
  company: string
  actions: Action[]
}
export interface Session {
  game: Game
  trace: Trace
}

export function newSession(
  name = defaultCompany(),
  seed = 20170612,
  expert = false,
  historical = true,
): Session {
  const game = createGame(name, seed, expert, historical)
  return {
    game,
    trace: {
      format: 'eoe-1',
      expansionAt: 0,
      historical,
      seed: game.seed,
      expert,
      company: game.name,
      actions: [],
    },
  }
}
// 预留每季必须处理的事件、方针、行动与结算，极端重复操作也不会写出无法读回的存档。
export function atLimit(game: Game, length: number, a: Action) {
  const optional =
    ['rename', 'focus', 'allocation'].includes(a.type) || (a.type === 'capital' && a.order.type !== 'raise')
  return optional && length >= MAX_ACTIONS - 12 * (39 - game.turn)
}
export function runTrace(trace: Trace): Session {
  // A v1.0 trace has no marker. Never insert a decision into a recorded quarter.
  const expansionAt =
    trace.expansionAt ??
    (trace.actions.length ? Math.min(39, trace.actions.filter(a => a.type === 'next').length + 1) : 0)
  let game = createGame(trace.company, trace.seed, trace.expert, trace.historical ?? false, expansionAt)
  for (const [index, a] of trace.actions.entries()) {
    if (atLimit(game, index, a)) throw new Error(tr('可选操作过多', 'Too many optional commands'))
    const result = act(game, a)
    if (!result.ok)
      throw new Error(
        tr('第 ', 'Action ') + (index + 1) + tr(' 条操作无效 · ', ' is invalid · ') + result.message,
      )
    game = result.game
  }
  return { game, trace: { ...trace, expansionAt } }
}
export function loadText(body: string) {
  if (body.length > 1_000_000) throw new Error(tr('存档过大', 'Save file too large'))
  let data: unknown
  try {
    data = JSON.parse(body)
  } catch {
    throw new Error(tr('无法读取 JSON 文件', 'Could not read JSON'))
  }
  const parsed = schema.safeParse(data)
  if (!parsed.success) throw new Error(tr('存档版本或指令格式不兼容', 'Incompatible save version or actions'))
  const trace: Trace = parsed.data
  return runTrace(trace)
}
/** Rebuild the start of a completed quarter without trusting any supplied balances. */
export function branchAt(session: Session, turn: number): Session {
  if (!Number.isInteger(turn) || turn < 0 || turn >= session.game.ledger.length)
    throw new RangeError('Quarter out of range')
  let end = 0
  let settled = 0
  while (settled < turn && end < session.trace.actions.length) {
    if (session.trace.actions[end++].type === 'next') settled++
  }
  return runTrace({
    ...session.trace,
    expansionAt: Math.min(session.game.expansionAt, turn),
    actions: session.trace.actions.slice(0, end),
  })
}
export const slots = ['auto', '1', '2', '3', 'previous'] as const
export type Slot = (typeof slots)[number]
export const keyFor = (slot: Slot) => 'eoe:v1:' + slot

export function recover(slot: Slot) {
  const raw = localStorage.getItem(keyFor(slot))
  if (!raw) return null
  try {
    return loadText(raw)
  } catch (e) {
    if (slot === 'auto') {
      try {
        localStorage.setItem(keyFor(slot) + ':unreadable', raw)
      } catch {
        /* browser storage is full */
      }
    }
    throw e
  }
}
export function persist(trace: Trace, slot: Slot = 'auto') {
  localStorage.setItem(keyFor(slot), JSON.stringify(trace))
}
export function exportRun(session: Session) {
  const element = document.createElement('a')
  const blob = new Blob([JSON.stringify(session.trace)], { type: 'application/json' })
  element.href = URL.createObjectURL(blob)
  element.download =
    tr('涌现纪元-', 'Era-of-Emergence-') +
    safeTitle(session.game.name).replace(/[\\/:*?"|]/g, '-') +
    '-' +
    (session.game.turn + 1) +
    '.json'
  element.click()
  setTimeout(() => URL.revokeObjectURL(element.href), 1000)
}
