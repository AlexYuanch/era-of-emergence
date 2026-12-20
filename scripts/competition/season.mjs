// Full 39-quarter, click-driven duel. Only set the locale and skip the shared tutorial.
// A small API launch with no expansion provides a reproducible survival baseline.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { newSession } from '../../src/game/save.ts'
import { act } from '../../src/game/engine.ts'
import { entry, RULES } from '../../src/competition/seasons.ts'
import { officialRun, parseEntry, replay, duelResult } from '../../src/competition/replay.ts'
const url = process.env.GAME_URL || 'http://127.0.0.1:5186/'
const out = process.env.ARENA_OUT || 'output/competition/screens'
await mkdir(out, { recursive: true })
const simulation = newSession()
function issue(a) {
  const next = act(simulation.game, a)
  assert(next.ok, next.message)
  simulation.game = next.game
  simulation.trace.actions.push(a)
}
issue({ type: 'sprint', channel: 'api' })
while (simulation.game.status === 'playing') {
  if (simulation.game.age.index && !simulation.game.age.charter)
    issue({ type: 'charter', charter: 'community' })
  if (simulation.game.decision) {
    const choices = simulation.game.decision.choices
    let option = choices.findIndex(c => !c.cost && !c.effort)
    if (option < 0) option = choices.findIndex(c => (c.cost || 0) < simulation.game.cash)
    issue({ type: 'choice', option })
  }
  issue({ type: 'next' })
}
const expected = replay(entry(simulation.trace))
assert.equal(expected.frames.length, 39)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } })
const errors = []
let outage = false,
  refused = 0
page.setDefaultTimeout(5500)
page.on('console', m => {
  if (m.type() !== 'error') return
  if (outage && m.text().includes('ERR_CONNECTION_REFUSED')) return
  errors.push(m.text())
})
page.on('pageerror', e => errors.push(e.message))
await page.route('http://127.0.0.1:8787/v1/**', route => {
  assert(outage)
  refused++
  return route.abort('connectionrefused')
})
const find = id => page.getByTestId('eo-' + id)
const click = id => find(id).first().click()
const book = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), 'eoe:competition:' + RULES)
async function snap(name) {
  await page.waitForTimeout(720)
  await page.locator('.modal-competition>.modal-body').evaluate(e => (e.scrollTop = 0))
  await page.screenshot({ path: out + '/' + name + '-zh-1440.png' })
}
try {
  await page.addInitScript(() => {
    localStorage.setItem('eoe:locale', 'zh')
    localStorage.setItem('eoe:onboarding:v1', 'off')
    localStorage.setItem('eoe:sfx', '0')
  })
  await page.goto(url)
  await click('arena')
  await click('strategy-Zenith')
  await snap('elite')
  await click('official')
  for (const f of expected.frames) {
    const match = page.locator('.eo-match')
    assert.equal(await match.getAttribute('data-turn'), String(f.turn))
    assert.equal(await page.locator('.eo-playback').count(), 0)
    if (f.turn > 0) {
      assert.equal(await find('time').getAttribute('max'), String(f.turn - 1))
      assert.equal(await page.locator('.eo-review').getAttribute('data-quarter'), String(f.turn - 1))
    } else {
      assert.equal(await page.locator('.eo-stats').count(), 0)
      await click('path-science')
      await page.locator('.eo-inner.modal-race').waitFor()
      await click('overview')
    }
    for (const a of f.commands) {
      if (a.type === 'sprint') await click('suggest-sprint')
      else {
        if ((await match.getAttribute('data-panel')) !== 'decision') await click('next')
        if (a.type === 'charter') await page.locator('[data-charter="' + a.charter + '"]').click()
        else await page.locator('[data-choice="' + a.option + '"]').click()
      }
    }
    await click('next')
    await page.getByTestId('confirm-next').click()
    if (f.turn < 38) {
      const active = (await book()).active
      const r = replay(active.mine)
      assert.equal(r.score, f.score)
      assert.equal(r.session.game.cash, f.cash)
    }
  }
  await find('finish').waitFor()
  const store = await book()
  assert.equal(store.active, undefined)
  assert.equal(store.items.length, 1)
  const result = store.items[0]
  assert.equal(result.outcome, duelResult(expected, officialRun('Zenith')))
  assert.equal(result.card.scores.score, expected.score)
  const download = page.waitForEvent('download')
  await click('export')
  const exported = parseEntry(await readFile(await (await download).path(), 'utf8'))
  assert.deepEqual(exported.entry.trace.actions, simulation.trace.actions)
  await page.waitForTimeout(2720)
  await snap('season')
  await click('back')
  await click('back')
  await click('records')
  await find('stats-summary').waitFor()
  await snap('archive')
  assert((await find('stats-summary').innerText()).includes('0 / 0 / 1'))
  await click('back')
  await click('board')
  await click('board-value')
  await page.locator('.eo-leader button').first().click()
  assert.equal(await page.locator('.eo-log').count(), 2)
  await click('back')
  assert.equal(await find('board-value').getAttribute('aria-pressed'), 'true')
  outage = true
  await click('online')
  await page.getByRole('alert').waitFor()
  assert.equal(refused, 1)
  assert.equal(await page.locator('.eo-leader').count(), 0)
  await snap('offline-warning')
  await click('local')
  assert.equal(await page.locator('.eo-leader').count(), 1)
  assert.equal(await page.evaluate(() => localStorage.getItem('eoe:v1:auto')), null)
  assert.deepEqual(errors, [])
  console.log(
    '39-quarter Zenith duel,',
    simulation.trace.actions.length,
    'real actions. Every quarter matched. Final score',
    expected.score,
    'vs',
    officialRun('Zenith').score,
  )
  console.log(
    'Confirmed hidden moves, career isolation, match stats, replay, remembered ranking and recovery from one intentional network failure.',
  )
} catch (error) {
  console.log(
    errors,
    (
      await page
        .locator('.eo-root')
        .innerText()
        .catch(() => '')
    ).slice(0, 600),
  )
  await page.screenshot({ path: out + '/failure-season.png' })
  throw error
} finally {
  await browser.close()
}
