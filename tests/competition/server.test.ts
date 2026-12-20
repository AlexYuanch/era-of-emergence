import { test as nodeTest } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { competitionServer } from '../../server/competition/service'
import { entry, official, RULES, week } from '../../src/competition/seasons'
import { parseEntry, officialRun } from '../../src/competition/replay'
import { publicEntry } from '../../src/competition/public'
import { solve } from './routes'
// Keep the offline suite runnable when node:sqlite is disabled by the host.
const test = (name: string, fn: () => Promise<void>) =>
  nodeTest(
    name,
    {
      skip: process.getBuiltinModule('node:sqlite') ? false : 'Requires Node SQLite (--experimental-sqlite)',
    },
    fn,
  )
const now = Date.UTC(2026, 11, 20, 23, 59, 59)
async function start(file?: string, maxRequests?: number) {
  const server = competitionServer({ file, clock: () => now, maxRequests })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port + '/v1/'
  const send = (path: string, body?: unknown, token?: string, origin = 'http://127.0.0.1:5186') =>
    fetch(base + path, {
      method: body !== undefined ? 'POST' : 'GET',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        origin,
        'Content-Type': 'application/json',
        ...(token ? { authorization: 'Bearer ' + token } : {}),
      },
    })
  const stop = async () => {
    server.close()
    await once(server, 'close')
  }
  const login = async () => {
    const r = await send('players', {})
    assert.equal(r.status, 201)
    return (await r.json()) as { player: string; token: string }
  }
  return { send, stop, login }
}
const board = 'board?rules=' + RULES + '&season=attention&board=chapters&expert=0&historical=1'
test('HTTP • scores are replayed, deduplicated, anonymized, persistent and challengeable', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arena-'))
  const file = join(dir, 'test.sqlite')
  let api = await start(file)
  try {
    const before = await (await api.send(board)).json()
    assert.deepEqual(before.rows, [])
    const { player, token } = await api.login()
    const r = solve('attention')
    const privateEntry = structuredClone(r.entry)
    privateEntry.trace.company = 'PRIVATE'
    privateEntry.trace.actions.unshift({ type: 'rename', name: 'SENSITIVE' })
    const model = privateEntry.trace.actions.find(a => a.type === 'train')!
    model.name = 'SECRET'
    assert.doesNotMatch(JSON.stringify(publicEntry(privateEntry)), /SECRET|SENSITIVE|PRIVATE/)
    const submit = await api.send(
      'runs',
      { ...privateEntry, score: 9999999, rank: 1, game: { cash: 1e25 } },
      token,
    )
    assert.equal(submit.status, 201)
    const posted = await submit.json()
    assert.equal(posted.card.scores.score, r.score)
    assert.equal(posted.card.player, player)
    const repeat = await api.send('runs', publicEntry(privateEntry), token)
    assert.equal(repeat.status, 200)
    assert.equal((await repeat.json()).card.id, posted.card.id)
    await api.stop()
    api = await start(file)
    const res = await (await api.send(board, undefined, token)).json()
    assert.equal(res.total, 1)
    assert.equal(res.personal.rank, 1)
    assert.equal(res.rows[0].points, r.score)
    const body = await (await api.send('runs/' + posted.card.id)).text()
    assert.doesNotMatch(body, /SECRET|SENSITIVE|PRIVATE|rename|9999999/)
    assert.equal(parseEntry(body).score, r.score)
    const second = await api.login()
    assert.equal((await api.send('runs', r.entry, second.token)).status, 201)
    const tied = await (await api.send(board)).json()
    assert.deepEqual(
      tied.rows.map((x: { rank: number }) => x.rank),
      [1, 1],
    )
    const other = await (await api.send(board.replace('expert=0', 'expert=1'))).json()
    assert.equal(other.total, 0)
    const career = await api.send('runs', entry(official), token)
    assert.equal(career.status, 201)
    assert.equal((await career.json()).card.scores.score, officialRun().score)
  } finally {
    await api.stop()
    rmSync(dir, { recursive: true, force: true })
  }
})
test('HTTP • incompatible rules, illegal operations, closed week, missing identity and bad provenance fail', async () => {
  const { send, login, stop } = await start()
  try {
    const { token } = await login()
    const r = solve('chat').entry
    assert.equal((await send('runs', r)).status, 401)
    assert.equal((await send('runs', r, token, 'https://unrelated.invalid')).status, 403)
    assert.equal((await send('runs', { ...r, rules: 'other' }, token)).status, 409)
    assert.equal((await send('runs', { ...r, season: 'fake' }, token)).status, 422)
    assert.equal((await send('runs', '{broken', token)).status, 400)
    assert.equal((await send('runs', 'x'.repeat(525000), token)).status, 413)
    assert.equal((await send('runs', solve('week-2026-12-07').entry, token)).status, 409)
    assert.equal((await send('runs', solve(week(new Date(now))).entry, token)).status, 201)
    const wrong = structuredClone(r)
    wrong.trace.seed++
    assert.equal((await send('runs', wrong, token)).status, 422)
    wrong.trace.actions = [{ type: 'staff', team: 9999999 }]
    assert.equal((await send('runs', entry(wrong.trace), token)).status, 422)
    assert.equal(
      (await send('runs', { ...r, trace: { ...r.trace, actions: r.trace.actions.slice(0, -1) } }, token))
        .status,
      422,
    )
    assert.equal((await send('runs', { ...r, trace: { ...r.trace, expansionAt: 11 } }, token)).status, 422)
    assert.equal((await send('runs/00000000000000000000000000000000')).status, 404)
    assert.equal((await send(board.replace(RULES, 'old'))).status, 409)
    assert.equal((await send(board.replace('chapters', 'unrecognized'))).status, 400)
  } finally {
    await stop()
  }
})
test('HTTP • rate limit has Retry-After and CORS is origin specific', async () => {
  const { send, stop } = await start(undefined, 1)
  try {
    const r = await send('health')
    assert.equal(r.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5186')
    assert.equal((await r.json()).rules, RULES)
    const hit = await send('health')
    assert.equal(hit.status, 429)
    assert.equal(hit.headers.get('retry-after'), '60')
  } finally {
    await stop()
  }
})

test('HTTP • all six verified chapters and two official strategies keep separate scoreboards', async () => {
  const { login, send, stop } = await start()
  try {
    const { token } = await login()
    for (const season of ['attention', 'scale', 'chat', 'embargo', 'open', 'reason'] as const) {
      const result = solve(season)
      const response = await send('runs', result.entry, token)
      assert.equal(response.status, 201, season)
      const list = await (await send(board.replace('attention', season), undefined, token)).json()
      assert.equal(list.rows[0].stars, 3)
      assert.equal(list.personal.points, result.score)
      const replay = await (await send('runs/' + list.personal.id)).text()
      assert.equal(parseEntry(replay).score, result.score)
    }
    for (const s of ['Vector', 'Zenith'] as const) {
      assert.equal((await send('runs', officialRun(s).entry, token)).status, 201)
    }
    const response = await send(
      board.replace('attention', 'career').replace('chapters', 'score'),
      undefined,
      token,
    )
    const list = await response.json()
    assert.equal(list.total, 1)
    assert.equal(list.personal.points, officialRun('Zenith').score)
  } finally {
    await stop()
  }
})
