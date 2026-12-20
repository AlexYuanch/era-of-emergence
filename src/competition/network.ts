import { z } from 'zod'
import { tr } from '../i18n'
import { RULES, isSeason, type Entry } from './seasons'
import { publicEntry } from './public'
import { boards, inDivision, scoreCard, type Board, type Division, type Ranked } from './ranking'
import { challenger, need } from './replay'

// Only a local game can assume the local leaderboard service. Public builds
// opt in with VITE_ARENA_URL, and the portable file always uses local scores.
const host = typeof location === 'undefined' ? undefined : location
const local = host && ['localhost', '127.0.0.1', '[::1]'].includes(host.hostname)
export const endpoint =
  host?.protocol === 'file:'
    ? ''
    : String(import.meta.env?.VITE_ARENA_URL || (local ? 'http://127.0.0.1:8787' : '')).replace(/\/+$/, '')
const credentials = 'eoe:competition:identity:' + endpoint
const identitySchema = z.object({
  player: z.string().regex(/^[\da-f]{16}$/),
  token: z.string().regex(/^[\da-f]{64}$/),
})
type Identity = z.infer<typeof identitySchema>
let temporary: Identity | undefined
function read() {
  try {
    const value = identitySchema.safeParse(JSON.parse(localStorage.getItem(credentials) ?? 'null'))
    if (value.success) return value.data
  } catch {
    /* The browser may block storage. */
  }
  return temporary
}
const rowSchema = z.object({
  id: z.string().regex(/^[a-f\d]{32}$/),
  player: z.string(),
  name: z.string().max(20),
  points: z.number().nonnegative(),
  time: z.number(),
  rules: z.literal(RULES),
  season: z.custom<Division['season']>(isSeason),
  seed: z.number().int(),
  turns: z.number().int(),
  stars: z.number().int().min(0).max(3),
  historical: z.boolean(),
  expert: z.boolean(),
  ranked: z.boolean(),
  scores: z.record(z.enum(boards), z.number().nullable()),
  rank: z.number().int().positive(),
  delta: z.number().nullable(),
})
const boardSchema = z.object({
  rules: z.literal(RULES),
  rows: z.array(rowSchema).max(100),
  personal: rowSchema.nullable(),
  total: z.number().int(),
})
async function request(path: string, body?: unknown, token?: string) {
  const u = new URL(endpoint)
  need(u.protocol === 'https:' || (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)))
  const response = await fetch(endpoint + '/v1/' + path, {
    signal: AbortSignal.timeout(8000),
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    ...(body !== undefined ? { method: 'POST', body: JSON.stringify(body) } : {}),
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
  })
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401) {
      temporary = undefined
      try {
        localStorage.removeItem(credentials)
      } catch {
        /* no persistence */
      }
      throw Error(
        tr('匿名身份已失效，重连后可重新提交。', 'Identity expired. Reconnect before submitting again.'),
      )
    }
    if (response.status === 429)
      throw Error(tr('请求频繁，请稍后重试。', 'Rate limit reached. Try again shortly.'))
    if (response.status === 409)
      throw Error(tr('规则版本不一致或周赛已截止。', 'Rules mismatch or weekly challenge closed.'))
    throw Error(tr('服务端拒绝记录', 'Server rejected the record') + ' · ' + response.status)
  }
  return data
}
export async function onlineBoard(
  settings: Division,
  b: Board,
): Promise<{ rows: Ranked[]; personal: Ranked | null; total: number }> {
  const query = new URLSearchParams({
    board: b,
    rules: RULES,
    season: settings.season,
    expert: String(+settings.expert),
    historical: String(+settings.historical),
  })
  const list = boardSchema.parse(await request('board?' + query, undefined, read()?.token))
  need(
    [...list.rows, ...(list.personal ? [list.personal] : [])].every(
      row => row.ranked && inDivision(row, settings) && row.scores[b] === row.points,
    ),
    tr('榜单区组不匹配', 'Division mismatch'),
  )
  return list
}
export async function onlineRun(row: Ranked, b: Board) {
  const match = challenger(JSON.stringify(await request('runs/' + row.id)))
  const card = scoreCard(match, row.id, row.time, row.player)
  need(
    match.ranked &&
      inDivision(card, row) &&
      card.seed === row.seed &&
      card.stars === row.stars &&
      card.turns === row.turns &&
      card.scores[b] === row.points &&
      boards.every(id => card.scores[id] === row.scores[id]),
    tr('回放与成绩不匹配', 'Replay and result do not match'),
  )
  return match
}
export async function submit(e: Entry) {
  need(e.rules === RULES)
  const safe = publicEntry(e)
  let id = read()
  if (!id) {
    temporary = id = identitySchema.parse(await request('players', {}))
    try {
      localStorage.setItem(credentials, JSON.stringify(id))
    } catch {
      /* Session identity only. */
    }
  }
  const result = await request('runs', safe, id.token)
  return z.object({ duplicate: z.boolean() }).parse(result)
}
