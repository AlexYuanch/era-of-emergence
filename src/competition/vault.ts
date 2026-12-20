import { z } from 'zod'
import { collect, emptyCollection, type Collection } from './badges'
import { challenger, duelResult, need, parseEntry, replay, sameJSON, type Run } from './replay'
import { chapters, entry, isSeason, RULES, type Entry } from './seasons'
import { scoreCard, type Card } from './ranking'
import type { Session } from '../game/save'
import { tr } from '../i18n'

export type Match = { mine: Entry; other?: Entry }
export type RecordItem = {
  mine: Entry
  other?: Entry
  outcome?: number
  card: Card
  source: 'player' | 'friend'
}
export type Archive = { items: RecordItem[]; collection: Collection; active?: Match; error: string }
const key = 'eoe:competition:' + RULES
const trophy = z.object({
  time: z.number().int().nonnegative(),
  turn: z.number().int().min(0).max(38),
  season: z.custom<Collection['unlocked'][string]['season']>(isSeason),
})
const schema = z.object({
  unlocked: z.record(z.string(), trophy),
  best: z.record(z.string(), z.number().nonnegative()),
  weeks: z.record(
    z.string().refine(id => id.startsWith('week-') && isSeason(id)),
    z.number().int().min(1).max(3),
  ),
})
let cache: Archive | undefined
let blocked = false
function readActive(data: unknown): Match {
  need(data && typeof data === 'object' && 'mine' in data && data.mine)
  const mine = parseEntry(JSON.stringify(data.mine))
  const other = 'other' in data && data.other ? challenger(JSON.stringify(data.other)) : undefined
  need(mine.entry.trace.expansionAt === 0 && typeof mine.entry.trace.historical === 'boolean')
  need(
    !mine.complete && (!other || duelResult(mine, other) === null),
    tr('此备份的对局已经结束', 'This match has already ended'),
  )
  return { mine: mine.entry, other: other?.entry }
}
const backupFormat = 'eoe-arena-progress-1'
export function privateBackup(m: Match) {
  return JSON.stringify({ format: backupFormat, rules: RULES, match: m })
}
export function loadBackup(body: string): Match | undefined {
  need(body.length <= 2100000, tr('文件过大', 'File too large'))
  let parsed
  try {
    parsed = JSON.parse(body)
  } catch {
    throw Error(tr('无法读取 JSON', 'Could not read JSON'))
  }
  if (parsed?.format !== backupFormat) return undefined
  need(parsed.rules === RULES, tr('竞技规则版本不兼容', 'Incompatible match rules'))
  return readActive(parsed.match)
}
// Rebuild every score from the trace. A broken row must not destroy other matches or
// cause an incompatible shadow pair to reach the React render path.
export function readArchive(raw: string): Archive {
  const data = JSON.parse(raw)
  need(data && Array.isArray(data.items))
  const book: Archive = { items: [], collection: emptyCollection(), error: '' }
  let damaged = 0
  try {
    book.collection = schema.parse(data.collection)
  } catch {
    damaged++
  }
  if (data.active)
    try {
      book.active = readActive(data.active)
    } catch {
      damaged++
    }
  const seen = new Set<string>()
  for (const row of data.items)
    try {
      const r = parseEntry(JSON.stringify(row.mine))
      const other = row.other ? challenger(JSON.stringify(row.other)) : undefined
      const { time, id } = row.card
      need(
        Number.isSafeInteger(time) &&
          time >= 0 &&
          typeof id === 'string' &&
          id.length <= 100 &&
          !seen.has(id) &&
          ['friend', 'player'].includes(row.source),
      )
      need(r.frames.length > r.start)
      const outcome = other ? duelResult(r, other) : undefined
      need(outcome !== null)
      if (row.source === 'player') need(r.complete || other)
      seen.add(id)
      book.items.push({
        mine: r.entry,
        other: other?.entry,
        outcome,
        card: scoreCard(r, id, time, row.source),
        source: row.source,
      })
    } catch {
      damaged++
    }
  if (damaged) book.error = tr('已隔离异常竞技记录', 'Isolated damaged arena data') + ' × ' + damaged
  return book
}
export function archive(): Archive {
  if (cache) return cache
  cache = { items: [], collection: emptyCollection(), error: '' }
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return cache
    cache = readArchive(raw)
    // Preserve a recoverable copy before the next local write. Never touch career slots.
    if (cache.error) localStorage.setItem(key + ':unreadable', raw)
  } catch {
    blocked = true
    cache.error = tr(
      '竞技档不可读，本页改用临时记录。',
      'Arena storage unavailable. This tab is using temporary records.',
    )
  }
  return cache
}
function commit(next: Archive) {
  cache = next
  if (blocked) return
  try {
    localStorage.setItem(key, JSON.stringify({ ...next, error: '' }))
    next.error = ''
  } catch {
    next.error = tr('竞技存储不足，请导出回放。', 'Arena storage full. Export your replay.')
  }
}
export function saveMatch(active?: Match) {
  commit({ ...archive(), active })
}
export function logRun(r: Run, source: RecordItem['source'] = 'player', other?: Entry) {
  const book = archive()
  const { next, fresh } =
    source === 'player' ? collect(book.collection, r, Date.now()) : { next: book.collection, fresh: [] }
  const finished = r.complete || source === 'friend' || !!other
  const items = book.items.slice()
  if (
    finished &&
    !items.some(i => i.source === source && sameJSON(i.mine, r.entry) && sameJSON(i.other, other))
  ) {
    const time = Date.now()
    const card = scoreCard(r, time.toString(36) + '-' + Math.random().toString(36).slice(2), time, source)
    const outcome = other ? duelResult(r, replay(other)) : undefined
    need(outcome !== null)
    items.unshift({ mine: r.entry, other, outcome, card, source })
  }
  if (items.length !== book.items.length || JSON.stringify(book.collection) !== JSON.stringify(next))
    commit({ ...book, items, collection: next })
  return fresh
}
export function recordStats(items: RecordItem[]) {
  const own = items.filter(i => i.source === 'player')
  const duels = own.filter(i => i.other && i.outcome !== undefined).sort((a, b) => a.card.time - b.card.time)
  let streak = 0,
    longest = 0,
    wins = 0,
    losses = 0
  for (const match of duels) {
    if (match.outcome! > 0) {
      wins++
      longest = Math.max(longest, ++streak)
    } else {
      streak = 0
      if (match.outcome! < 0) losses++
    }
  }
  const stars = chapters.reduce(
    (n, id) => n + Math.max(0, ...own.filter(i => i.card.season === id).map(i => i.card.stars)),
    0,
  )
  return { completed: own.length, wins, losses, draws: duels.length - wins - losses, longest, stars }
}
export function forget(id: string) {
  const book = archive()
  commit({ ...book, items: book.items.filter(i => i.card.id !== id) })
}
let last: string | undefined
export function recordCareer(s: Session) {
  if (!s.game.ledger.length) return []
  const key = JSON.stringify(s.trace)
  if (key === last) return []
  const fresh = logRun(replay(entry(s.trace)))
  last = key
  return fresh
}
export function downloadRecord(e: Entry) {
  download('EoE-' + e.season + '-' + e.trace.seed + '.json', JSON.stringify(e))
}
export function downloadBackup(m: Match) {
  download('EoE-private-' + m.mine.season + '-' + m.mine.trace.seed + '.json', privateBackup(m))
}
function download(file: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
