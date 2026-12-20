import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { parseEntry } from '../../src/competition/replay'
import { isSeason, RULES, week, type Entry } from '../../src/competition/seasons'
import { publicEntry } from '../../src/competition/public'
import { rank, boards, scoreCard, type Board, type Card } from '../../src/competition/ranking'

const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const random = (bytes = 16) => randomBytes(bytes).toString('hex')
const maxSize = 512 * 1024
type Options = { file?: string; origins?: string[]; maxRequests?: number; clock?: () => number }
class Status extends Error {
  constructor(
    readonly status: number,
    code: string,
  ) {
    super(code)
  }
}
async function read(req: IncomingMessage) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json')
    throw new Status(415, 'json_required')
  if (Number(req.headers['content-length']) > maxSize) throw new Status(413, 'too_large')
  const chunks: Buffer[] = []
  let n = 0
  for await (const data of req) {
    n += data.length
    if (n > maxSize) throw new Status(413, 'too_large')
    chunks.push(data)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new Status(400, 'invalid_json')
  }
}
function verify(data: Entry, now: number) {
  if (data?.rules !== RULES) throw new Status(409, 'rules_mismatch')
  if (!isSeason(data?.season)) throw new Status(422, 'invalid_season')
  if (data.season.startsWith('week-') && data.season !== week(new Date(now)))
    throw new Status(409, 'week_closed')
  if (
    !Array.isArray(data?.trace?.actions) ||
    data.trace.expansionAt !== 0 ||
    typeof data.trace.historical !== 'boolean'
  )
    throw new Status(422, 'invalid_trace')
  try {
    const checked = parseEntry(JSON.stringify({ rules: data.rules, season: data.season, trace: data.trace }))
    if (!checked.ranked) throw new Status(422, 'not_eligible')
    const published = publicEntry(checked.entry)
    // Re-replay the exact bytes that challengers will receive after title removal.
    const r = parseEntry(JSON.stringify(published))
    const card = scoreCard(r, '', now, '')
    const original = scoreCard(checked, '', now, '')
    if (
      !r.ranked ||
      boards.some(k => original.scores[k] !== card.scores[k]) ||
      r.frames.length !== r.end + 1 ||
      Object.values(card.scores).some(
        x => x !== null && (!Number.isFinite(x) || x < 0 || x > Number.MAX_SAFE_INTEGER),
      ) ||
      r.frames.some(f =>
        [f.cash, f.value, f.users, f.rd, f.score].some(
          x => !Number.isFinite(x) || Math.abs(x) > Number.MAX_SAFE_INTEGER,
        ),
      )
    )
      throw new Status(422, 'abnormal_result')
    return { published, card }
  } catch (e) {
    if (e instanceof Status) throw e
    throw new Status(422, 'invalid_trace')
  }
}

export function competitionServer(options: Options = {}) {
  const sqlite = process.getBuiltinModule('node:sqlite')
  if (!sqlite) throw Error('Node SQLite is unavailable. Start with Node 24 or enable --experimental-sqlite.')
  const db = new sqlite.DatabaseSync(options.file ?? ':memory:')
  db.exec(`PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS runs(
      id TEXT PRIMARY KEY,player TEXT NOT NULL REFERENCES players(id),rules TEXT NOT NULL,season TEXT NOT NULL,
      expert INTEGER NOT NULL,historical INTEGER NOT NULL, fingerprint TEXT NOT NULL,card TEXT NOT NULL,
      trace TEXT NOT NULL,UNIQUE(player,fingerprint));
    CREATE INDEX IF NOT EXISTS divisions ON runs(rules,season,expert,historical);`)
  const clock = options.clock ?? Date.now
  const origins = new Set(
    options.origins ?? [5173, 5186, 4186].flatMap(p => ['http://127.0.0.1:' + p, 'http://localhost:' + p]),
  )
  const hits = new Map<string, { until: number; count: number }>()
  function limit(key: string, maximum: number, now: number) {
    if (hits.size > 2000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k)
    let h = hits.get(key)
    if (!h || now >= h.until) {
      h = { until: now + 60000, count: 0 }
      hits.set(key, h)
    }
    if (++h.count > maximum) throw new Status(429, 'rate_limit')
  }
  function identity(req: IncomingMessage) {
    const token = req.headers.authorization?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
    const id = token && db.prepare('SELECT id FROM players WHERE token_hash=?').get(digest(token))?.id
    if (typeof id !== 'string') throw new Status(401, 'identity_required')
    return id
  }
  async function handler(req: IncomingMessage, res: ServerResponse) {
    const origin = req.headers.origin
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Vary', 'Origin')
    function send(status: number, data: object) {
      res.statusCode = status
      res.end(JSON.stringify(data))
    }
    try {
      if (origin && !origins.has(origin)) throw new Status(403, 'origin_not_allowed')
      if (origin) res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
      if (req.method === 'OPTIONS') {
        res.statusCode = 204
        res.end()
        return
      }
      const now = clock()
      const ip = req.socket.remoteAddress ?? 'unknown'
      limit('ip:' + ip, options.maxRequests ?? 100, now)
      const url = new URL(req.url ?? '/', 'http://localhost')
      const method = req.method
      const path = url.pathname
      if (method === 'GET' && path === '/v1/health') {
        return send(200, { rules: RULES, week: week(new Date(now)) })
      }
      if (method === 'POST' && path === '/v1/players') {
        limit('create:' + ip, 10, now)
        await read(req)
        const player = random(8),
          token = random(32)
        db.prepare('INSERT INTO players VALUES (?,?)').run(player, digest(token))
        return send(201, { player, token })
      }
      if (method === 'POST' && path === '/v1/runs') {
        const player = identity(req)
        limit('post:' + ip, 30, now)
        limit('player:' + player, 12, now)
        const { published, card } = verify(await read(req), clock())
        const trace = JSON.stringify(published)
        const id = random(),
          hash = digest(trace)
        const result = { ...card, id, player, name: 'P-' + player.slice(0, 6).toUpperCase() }
        const insert = db
          .prepare('INSERT INTO runs VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(player,fingerprint) DO NOTHING')
          .run(
            id,
            player,
            RULES,
            result.season,
            +result.expert,
            +result.historical,
            hash,
            JSON.stringify(result),
            trace,
          )
        if (!insert.changes) {
          const duplicate = db
            .prepare('SELECT card FROM runs WHERE player=? AND fingerprint=?')
            .get(player, hash)!
          return send(200, { duplicate: true, card: JSON.parse(String(duplicate.card)) })
        }
        return send(201, { duplicate: false, card: result })
      }
      if (method === 'GET' && path === '/v1/board') {
        const q = url.searchParams
        const board = q.get('board') as Board
        const season = q.get('season')
        if (q.get('rules') !== RULES) throw new Status(409, 'rules_mismatch')
        if (
          !boards.includes(board) ||
          !isSeason(season) ||
          !['0', '1'].includes(q.get('expert') ?? '') ||
          !['0', '1'].includes(q.get('historical') ?? '')
        )
          throw new Status(400, 'invalid_division')
        const expert = q.get('expert') === '1',
          historical = q.get('historical') === '1'
        const player = req.headers.authorization ? identity(req) : null
        const cards = db
          .prepare('SELECT card FROM runs WHERE rules=? AND season=? AND expert=? AND historical=?')
          .all(RULES, season, +expert, +historical)
          .map(row => JSON.parse(String(row.card)) as Card)
        const ranked = rank(cards, board, { rules: RULES, season, expert, historical }, true)
        return send(200, {
          rules: RULES,
          total: ranked.length,
          rows: ranked.slice(0, 100),
          personal: ranked.find(c => c.player === player) ?? null,
        })
      }
      if (method === 'GET' && /^\/v1\/runs\/[a-f0-9]{32}$/.test(path)) {
        const row = db
          .prepare('SELECT trace,card FROM runs WHERE id=? AND rules=?')
          .get(path.split('/').at(-1)!, RULES)
        if (row) {
          const match = JSON.parse(String(row.trace)) as Entry
          match.trace.company = JSON.parse(String(row.card)).name
          return send(200, match)
        }
      }
      throw new Status(404, 'not_found')
    } catch (e) {
      const error = e instanceof Status ? e : new Status(500, 'internal_error')
      if (error.status === 429) res.setHeader('Retry-After', '60')
      send(error.status, { error: error.message })
    }
  }
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, handler)
  server.once('close', () => db.close())
  return server
}
