import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act } from '../../src/game/engine'
import { branchAt, loadText, newSession, runTrace } from '../../src/game/save'
import { getLocale, setLocale } from '../../src/i18n'
import { competitors } from '../../src/game/world'
import { valuationMarks } from '../../src/finance'
import {
  chapters,
  entry,
  official,
  prefix,
  restriction,
  seasonInfo,
  startSeason,
  week,
  weeklyRule,
  weeklySeed,
  isSeason,
} from '../../src/competition/seasons'
import {
  challenger,
  duelResult,
  newDuel,
  officialRun,
  parseEntry,
  replay,
  sameRules,
} from '../../src/competition/replay'
import { historical, metrics, player, rivalry, standings } from '../../src/competition/history'
import { badges, collect, emptyCollection } from '../../src/competition/badges'
import { boards, rank, scoreCard, standard } from '../../src/competition/ranking'
import { solve } from './routes'

for (const c of chapters)
  test('Historical scenario • ' + c + ' • full legal replay and three stars', () => {
    const result = solve(c)
    assert.equal(result.stars, 3)
    assert(result.ranked)
    assert.equal(result.frames.length - result.start, 4)
    assert.equal(result.end, seasonInfo(c).end)
    assert.deepEqual(
      result.goals.map(g => g.met),
      [true, true, true],
    )
    const loaded = loadText(JSON.stringify(result.entry.trace))
    assert.equal(result.session.game.cash, loaded.game.cash)
    assert.deepEqual(result.session.game.models, loaded.game.models)
    const recalc = parseEntry(JSON.stringify({ ...result.entry, stars: 0, score: 0 }))
    assert.equal(recalc.score, result.score)
    assert.equal(result.frames.at(-1)?.score, result.score)
    assert.equal(recalc.frames.at(-1)?.rd, result.frames.at(-1)?.rd)
    assert.equal(recalc.frames.length, loaded.game.ledger.length)
    assert.equal(recalc.frames.at(-1)?.value, loaded.game.ledger.at(-1)?.value)
    const start = startSeason(c, 'Test')
    assert.equal(start.game.turn, result.start)
    assert.equal(start.game.ledger.length, result.start)
    const opening = replay(entry(start.trace, c))
    assert(!opening.complete)
    assert(opening.goals.every(goal => !goal.met && !goal.reading))
    assert(result.goals.every(goal => !!goal.reading))
    assert.equal(newDuel(result, 'Duel').game.cash, start.game.cash)
    const fork = branchAt(loaded, result.end)
    const mine = replay(entry(fork.trace, c))
    assert.equal(duelResult(mine, result), null)
    assert.equal(duelResult(result, result), 0)
    assert.equal(mine.frames.length, result.end)
    assert.equal(mine.frames.at(-1)?.value, result.frames.at(-2)?.value)
    const tooLong = structuredClone(result.entry)
    tooLong.trace.actions.push({ type: 'rename', name: 'After' })
    assert.throws(() => parseEntry(JSON.stringify(tooLong)))
  })

test('Opening is immutable and constraints checked on legal career actions too', () => {
  const attempt = solve('chat').entry
  attempt.trace.actions.unshift({ type: 'rename', name: 'Edited' })
  assert.doesNotThrow(() => runTrace(attempt.trace))
  assert.throws(() => parseEntry(JSON.stringify(attempt)))
  const session = startSeason('attention', 'Lab')
  const fleet = { type: 'fleet', fleet: { gpu: '1080ti', count: 9, ram: 32, cloud: false } } as const
  assert(act(session.game, fleet).ok)
  assert(restriction('attention', session.game, fleet))
  session.trace.actions.push(fleet)
  assert.throws(() => parseEntry(JSON.stringify(entry(session.trace, 'attention'))))
  assert(restriction('attention', newSession().game, { type: 'sprint', channel: 'enterprise' }))
  assert(
    restriction('scale', startSeason('scale', 'Test').game, {
      type: 'capital',
      order: { type: 'raise', id: 'scale' },
    }),
  )
  assert(
    restriction('chat', startSeason('chat', 'Test').game, {
      type: 'deploy',
      id: 1,
      pricing: 1,
      channel: 'open',
    }),
  )
  const blocked = startSeason('embargo', 'Test').game
  assert(restriction('embargo', blocked, { type: 'next' }))
  assert(
    restriction('embargo', blocked, { type: 'distill', parent: 1, parallel: 'zero', ratio: 0.5, name: '' }),
  )
  assert(
    restriction('open', startSeason('open', 'Test').game, {
      type: 'deploy',
      id: 1,
      channel: 'api',
      pricing: 1,
    }),
  )
  assert(
    restriction('reason', startSeason('reason', 'Test').game, {
      type: 'fleet',
      fleet: { gpu: 'h100', count: 10000, cloud: false, ram: 128 },
    }),
  )
})
test('Deadline and bankruptcy can both fail a challenge', () => {
  const s = startSeason('attention', 'Idle')
  let g = s.game
  while (g.turn < 4) {
    if (g.decision) {
      const c = { type: 'choice', option: 0 } as const
      const r = act(g, c)
      assert(r.ok)
      g = r.game
      s.trace.actions.push(c)
    }
    const r = act(g, { type: 'next' })
    assert(r.ok)
    g = r.game
    s.trace.actions.push({ type: 'next' })
  }
  const fail = replay(entry(s.trace, 'attention'))
  assert.equal(fail.stars, 0)
  assert(fail.complete && !fail.ranked)
  const bankruptcy = newSession()
  bankruptcy.trace.actions = [
    { type: 'staff', team: 6 },
    { type: 'next' },
    { type: 'choice', option: 0 },
    { type: 'next' },
  ]
  const failed = replay(entry(bankruptcy.trace, 'attention'))
  assert.equal(failed.session.game.status, 'bankrupt')
  assert.equal(failed.score, 0)
  assert(!failed.ranked)
})
test('Weekly rotation • UTC boundary, distinct seeds, restricted starts and all variants playable', () => {
  const before = week(new Date('2026-12-20T23:59:59.999Z'))
  const after = week(new Date('2026-12-21T00:00:00.000Z'))
  assert.equal(before, 'week-2026-12-14')
  assert.equal(after, 'week-2026-12-21')
  assert.notEqual(weeklySeed(before), weeklySeed(after))
  for (const k of ['week-2026-12-22', 'week-2026-02-31', 'week-2026-12-14Z', 'unknown', null])
    assert(!isSeason(k))
  const seen = new Set()
  for (let i = 0; i < 6; i++) {
    const id = week(new Date(Date.UTC(2026, 11, 14 + 7 * i)))
    const r = solve(id)
    const rule = weeklyRule(id)
    seen.add(rule)
    assert.equal(r.stars, 3)
    assert.equal(r.entry.trace.seed, weeklySeed(id))
    const g = newSession().game
    if (rule === 'license' || rule === 'rent' || rule === 'small' || rule === 'open')
      assert(restriction(id, g, { type: 'sprint', channel: 'api' }))
    if (rule === 'bootstrap')
      assert(restriction(id, g, { type: 'capital', order: { type: 'draw', amount: 1000 } }))
    if (rule === 'vintage')
      assert(restriction(id, g, { type: 'fleet', fleet: { ...g.fleet, gpu: 'v100', count: 2 } }))
    const awards = collect(emptyCollection(), r, 123)
    assert.equal(awards.next.weeks[id], 3)
    const wrong = structuredClone(r.entry)
    wrong.trace.seed++
    assert.throws(() => parseEntry(JSON.stringify(wrong)))
  }
  assert.equal(seen.size, 6)
})
test('Rival entry, source cutoffs, simulated marks, missing data and lower-is-better ordering', () => {
  assert.equal(historical(38).length, 12)
  assert(!historical(0).some(r => r.key === 'Anthropic'))
  assert(!historical(25).some(r => r.key === 'xAI' || r.key === 'DeepSeek'))
  assert(historical(26).some(r => r.key === 'DeepSeek'))
  assert.equal(historical(0).find(r => r.key === 'OpenAI')?.mark?.kind, 'simulated')
  assert.equal(historical(38).find(r => r.key === 'Anthropic')?.mark?.kind, 'estimate')
  assert.equal(historical(24).find(r => r.key === 'OpenAI')?.mark?.kind, 'estimate')
  assert.equal(historical(30).find(r => r.key === 'OpenAI')?.mark?.kind, 'official')
  assert.equal(historical(38, true).find(r => r.key === 'Anthropic')?.mark?.conditionalShares, true)
  assert.equal(historical(38, true).find(r => r.key === 'OpenAI')?.mark?.kind, 'reported')
  for (let t = 0; t < 39; t++) {
    const rows = historical(t)
    for (const row of rows) {
      assert(row.source?.url.startsWith('https://'))
      const d = row.source!.date
      const sourceTurn = (Number(d.slice(0, 4)) - 2017) * 4 + Math.floor((Number(d.slice(5, 7)) - 1) / 3) - 1
      assert(sourceTurn <= t)
      if (row.mark)
        assert.equal(row.mark.date, valuationMarks.findLast(m => m.actor === row.key && m.turn <= t)?.date)
      const rival = competitors(t).find(x => x.actor === row.key)
      if (rival) {
        assert.equal(row.values.quality, rival.capability)
        assert.equal(row.values.value, rival.value)
      }
      for (const k of metrics) assert(row.values[k] === null || Number.isFinite(row.values[k]))
    }
    const ordered = standings(rows, 'perMillion')
    assert(ordered.every((r, i) => !i || r.values.perMillion! >= ordered[i - 1].values.perMillion!))
    assert(standings(rows, 'value').every(r => r.values.value !== null))
  }
  const r = officialRun()
  const duels = rivalry(r.frames, 'DeepSeek', 'quality')
  assert.equal(duels.ahead + duels.behind + duels.tied, 13)
  assert((duels.first ?? -1) >= 26)
  assert.equal(player(r.frames[5]).values.quality, r.frames[5].quality)
})
test('Leaderboards • ten filters, personal best, ties, movements and division isolation', () => {
  assert.equal(boards.length, 10)
  const r = officialRun()
  const a = scoreCard(r, '1', 1, 'local')
  const b = scoreCard(r, '2', 2, 'friend')
  const c = scoreCard(r, '3', 3, 'local')
  c.scores.value! += 1
  c.scores.cost! += 1
  const excluded = [
    { expert: true },
    { historical: false },
    { ranked: false },
    { rules: 'other' },
    { season: 'scale' as const },
  ].map(d => ({ ...b, ...d }))
  const list = rank([a, b, c, ...excluded], 'value', standard)
  assert.deepEqual(
    list.map(r => r.rank),
    [1, 2, 2],
  )
  assert.deepEqual(
    list.map(r => r.delta),
    [null, -1, -1],
  )
  assert.deepEqual(
    rank([a, b, c], 'value', standard, true).map(r => r.id),
    ['3', '2'],
  )
  assert.deepEqual(
    rank([a, b, c], 'cost', standard).map(r => r.id),
    ['1', '2', '3'],
  )
  assert.equal(rank([a, b, c], 'weekly', standard).length, 0)
  const challenge = scoreCard(solve('reason'), 'c', 4, 'test')
  assert.equal(rank([challenge], 'chapters', challenge)[0].points, challenge.scores.score)
  assert.equal(rank([challenge], 'value', standard).length, 0)
})
test('Collection • actual milestones, timestamp retention and no inherited credit', () => {
  const empty = replay(entry(newSession().trace))
  assert(badges(empty).length >= 40)
  assert.equal(new Set(badges(empty).map(x => x.id)).size, badges(empty).length)
  assert.equal(collect(emptyCollection(), empty, 1).fresh.length, 0)
  const r = officialRun()
  const { next } = collect(emptyCollection(), r, 100)
  assert.equal(next.unlocked.card.turn, 0)
  assert.equal(next.unlocked.first.turn, 0)
  assert.equal(next.unlocked.solvent.turn, 38)
  assert(!next.unlocked.boot)
  assert(!next.unlocked.four)
  assert(next.unlocked.giant)
  assert.equal(next.unlocked.million.turn, r.frames.find(f => f.users >= 1e6)!.turn)
  const repeat = collect(next, r, 200)
  assert.equal(repeat.fresh.length, 0)
  assert.equal(repeat.next.unlocked.first.time, 100)
  const chapter = collect(emptyCollection(), solve('embargo'), 300)
  assert(chapter.next.unlocked.domestic)
  assert(!chapter.next.unlocked.first)
  assert(chapter.next.unlocked.triple)
})
test('Ghost replays • turn boundaries, difficulty, localization, tampering and legacy rejection', () => {
  const a = challenger(JSON.stringify({ ...prefix(official, 3), score: 1e15, game: { cash: 1e20 } }))
  const b = challenger(
    JSON.stringify({ ...official, actions: official.actions.slice(0, a.entry.trace.actions.length + 1) }),
  )
  assert.equal(a.score, b.score)
  assert.deepEqual(a.entry, b.entry)
  assert.equal(duelResult(a, b), 0)
  assert(!sameRules(a.entry, { ...b.entry, trace: { ...b.entry.trace, expert: true } }))
  assert(!sameRules(a.entry, { ...b.entry, trace: { ...b.entry.trace, historical: false } }))
  assert(!sameRules(a.entry, { ...b.entry, trace: { ...b.entry.trace, seed: 42 } }))
  assert.equal(newDuel(a, 'Replay').game.turn, 0)
  assert.equal(duelResult(replay(entry(prefix(official, 2))), a), null)
  const original = getLocale()
  setLocale('en')
  assert.equal(officialRun().score, 33920)
  setLocale('zh')
  assert.equal(officialRun().score, 33920)
  setLocale(original)
  const legacy = { ...a.entry.trace, expansionAt: undefined, historical: undefined }
  assert.doesNotThrow(() => loadText(JSON.stringify(legacy)))
  for (const invalid of [
    '{',
    'null',
    ' '.repeat(1_000_001),
    JSON.stringify(legacy),
    JSON.stringify({ ...a.entry, rules: 'bogus' }),
    JSON.stringify({ ...official, format: 'eoe-2' }),
    JSON.stringify(newSession().trace),
    JSON.stringify({ ...official, actions: [{ type: 'broken' }] }),
  ])
    assert.throws(() => challenger(invalid))
})

test('Elite ghost • all four victories are reachable together on one unmodified 39-turn career', () => {
  const r = officialRun('Zenith')
  const restored = loadText(JSON.stringify(r.entry.trace))
  assert.equal(r.frames.length, 39)
  assert.equal(r.frames[38].victories, 4)
  assert.deepEqual(restored.game.stages, { science: 3, commerce: 3, ecosystem: 3 })
  assert.deepEqual(r.session.game, restored.game)
  assert.equal(r.score, 95018)
  const collection = collect(emptyCollection(), r, 456)
  for (const id of ['four', 'dual', 'science', 'ecosystem', 'valuation', 'commerce', 'pure'])
    assert.equal(collection.next.unlocked[id].turn, 38)
  assert.equal(duelResult(r, officialRun()), 1)
  assert.equal(duelResult(officialRun(), r), -1)
  const first = branchAt(r.session, 0)
  assert.equal(first.game.cash, 500000)
  assert.deepEqual(first.trace.actions, [])
})

test('Step replay • every action and settlement conserves the displayed balance and resource changes', () => {
  for (const r of [officialRun(), officialRun('Zenith'), ...chapters.map(solve)]) {
    const seed = newSession().game
    let cash = seed.cash,
      points = seed.points,
      ap = seed.ap
    for (const f of r.frames) {
      assert.equal(f.steps.length, f.commands.length + 1)
      assert.equal(f.steps.at(-1)?.action.type, 'next')
      assert.deepEqual(
        f.steps.slice(0, -1).map(s => s.action),
        f.commands,
      )
      for (const s of f.steps) {
        assert(Math.abs(cash + s.cashChange - s.cash) < 0.01)
        assert.equal(ap + s.apChange, s.ap)
        assert.equal(points + s.pointsChange, s.points)
        assert(s.message)
        cash = s.cash
        points = s.points
        ap = s.ap
      }
      assert.equal(cash, f.cash)
    }
    assert.equal(cash, r.session.game.cash)
    assert.equal(points, r.session.game.points)
    assert.equal(ap, r.session.game.ap)
  }
})

test('First lead and actual overtakes use consecutive comparable periods', () => {
  const frames = officialRun().frames
  const record = rivalry(frames, 'OpenAI', 'reasoning')
  assert.equal(record.first, 0)
  assert.equal(record.firstPass, 20)
  assert.deepEqual(record.passes.slice(0, 1), [20])
  assert.equal(rivalry(frames.slice(20), 'OpenAI', 'reasoning').first, 20)
  assert.notEqual(rivalry(frames.slice(20), 'OpenAI', 'reasoning').firstPass, 20)
  const costs = rivalry(frames, 'OpenAI', 'perMillion')
  assert(costs.firstPass !== undefined)
  const gap = frames.map(f => (f.turn === costs.firstPass! - 1 ? { ...f, perMillion: null } : f))
  assert.notEqual(rivalry(gap, 'OpenAI', 'perMillion').firstPass, costs.firstPass)
})

test('Arena archive • corrupt rows, mismatched ghosts and cached score inflation are isolated', async () => {
  const { readArchive } = await import('../../src/competition/vault')
  const r = solve('reason')
  const item = {
    mine: r.entry,
    source: 'player',
    card: { id: 'valid', time: 123, scores: { score: 999999 } },
  }
  const mine = entry(prefix(official, 20))
  const opponent = officialRun('Zenith').entry
  const submitted = { collection: emptyCollection(), items: [item], active: { mine, other: opponent } }
  const recovered = readArchive(JSON.stringify(submitted))
  assert.equal(recovered.error, '')
  assert.equal(recovered.items[0].card.scores.score, r.score)
  assert.equal(recovered.active!.mine.trace.actions.length, mine.trace.actions.length)
  const mismatched = { ...opponent, trace: { ...opponent.trace, seed: 78 } }
  const corrupted = readArchive(
    JSON.stringify({
      ...submitted,
      items: [{}, item, { ...item, card: { time: 10, id: 'bad' }, other: opponent }],
      active: { mine, other: mismatched },
    }),
  )
  assert.equal(corrupted.items.length, 1)
  assert(!corrupted.active)
  assert(corrupted.error)
  assert.throws(() => readArchive('{'))
  assert.throws(() => readArchive('[]'))
})

test('Local rank inputs • four difficulty and history combinations never share a ladder', async () => {
  const { run } = await import('../../scripts/playbook')
  const cards = []
  for (const expert of [false, true])
    for (const historical of [true, false]) {
      const session = newSession('Seed', 20170612, expert, historical)
      const { actions } = run('value', 20170612, expert, 0, historical)
      const r = challenger(JSON.stringify({ ...session.trace, actions }))
      assert(r.ranked)
      assert.equal(newDuel(r, 'Mirrored').game.expert, expert)
      assert.equal(newDuel(r, 'Mirrored').game.historical, historical)
      cards.push(scoreCard(r, '' + cards.length, 1, 'sample'))
    }
  for (const c of cards)
    assert.deepEqual(
      rank(cards, 'score', c).map(v => v.id),
      [c.id],
    )
})

test('A private backup preserves uncommitted actions, rejects closed or mixed matches and never enters friend import', async () => {
  const { loadBackup, privateBackup } = await import('../../src/competition/vault')
  const other = officialRun('Zenith')
  const mine = entry({ ...prefix(official, 0), actions: official.actions.slice(0, 2) })
  const body = privateBackup({ mine, other: other.entry })
  const restored = loadBackup(body)!
  assert.deepEqual(restored.mine, mine)
  assert.deepEqual(restored.other, other.entry)
  assert.equal(replay(restored.mine).session.game.ap, 1)
  assert.throws(() => challenger(body))
  assert.equal(loadBackup(JSON.stringify(other.entry)), undefined)
  assert.throws(() => loadBackup(privateBackup({ mine: other.entry })))
  assert.throws(() =>
    loadBackup(privateBackup({ mine: entry(prefix(official, 3)), other: entry(prefix(official, 1)) })),
  )
  const injected = JSON.parse(body)
  injected.match.other.trace.seed = 3
  assert.throws(() => loadBackup(JSON.stringify(injected)))
})

test('A solved paper experiment replays through the career engine and cannot be credited twice', async () => {
  const { solveExercise } = await import('../support/exercises')
  const s = newSession('Study')
  const step = {
    type: 'experiment',
    id: 'transformer',
    answer: solveExercise('transformer', s.game.seed),
  } as const
  s.trace.actions.push(step, { type: 'next' })
  const stored = challenger(JSON.stringify(s.trace))
  const performed = stored.frames[0].steps[0]
  assert.equal(performed.action.type, 'experiment')
  assert.equal(performed.pointsChange, 4)
  assert.equal(performed.cashChange, 0)
  assert.throws(() => challenger(JSON.stringify({ ...s.trace, actions: [step, step, { type: 'next' }] })))
})

test('Match history • count only earned wins and rebuild streaks from verified duel outcomes', async () => {
  const { readArchive, recordStats } = await import('../../src/competition/vault')
  const regular = officialRun().entry,
    elite = officialRun('Zenith').entry
  const match = (n: number, mine: typeof regular, other?: typeof regular, source = 'player') => ({
    mine,
    other,
    outcome: 99,
    source,
    card: { id: 'run' + n, time: n },
  })
  const items = [
    match(6, elite, regular),
    match(5, elite, regular),
    match(4, elite, elite),
    match(3, elite, regular),
    match(2, regular, elite),
    match(1, regular, undefined, 'friend'),
    match(0, solve('attention').entry),
  ]
  const loaded = readArchive(JSON.stringify({ items, collection: emptyCollection() }))
  assert.equal(loaded.error, '')
  assert.deepEqual(recordStats(loaded.items), {
    completed: 6,
    wins: 3,
    losses: 1,
    draws: 1,
    longest: 2,
    stars: 3,
  })
})

test('Post-game analysis • score terms reconcile and lead changes cannot reveal the future', async () => {
  const { scoreParts, leadHistory } = await import('../../src/competition/replay')
  const elite = officialRun('Zenith')
  const base = officialRun()
  const early = replay(entry(prefix(base.entry.trace, 2)))
  const earlyHistory = leadHistory(early, elite)
  assert.equal(earlyHistory.ahead + earlyHistory.behind + earlyHistory.tied, 2)
  assert(earlyHistory.changes.every(t => t < 2))
  for (const r of [elite, base, solve('open')]) {
    for (const frame of r.frames) {
      assert.equal(
        Math.round(Object.values(scoreParts(frame)).reduce((n, x) => n + x, 0)),
        frame.operatingScore,
      )
      const bonus = frame.turn === r.end ? 20000 * (r.stars + frame.victories) : 0
      assert.equal(frame.score, frame.operatingScore + bonus)
    }
  }
  const full = leadHistory(elite, base)
  assert.equal(full.ahead + full.tied + full.behind, 39)
  assert.deepEqual(full.changes, leadHistory(base, elite).changes)
})
