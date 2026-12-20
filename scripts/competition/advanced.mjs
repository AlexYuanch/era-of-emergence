// Real browser regression checks with generated, engine-legal match histories.
// Browser contexts are isolated from all existing career storage.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { run } from '../playbook.ts'
import { emptyCollection } from '../../src/competition/badges.ts'
import { entry, official, prefix, RULES, week } from '../../src/competition/seasons.ts'
import { replay } from '../../src/competition/replay.ts'
import { solve } from '../../tests/competition/routes.ts'
const url = process.env.GAME_URL || 'http://127.0.0.1:5186/'
const out = process.env.ARENA_OUT || 'output/competition/screens'
const key = 'eoe:competition:' + RULES
const sample = { ...official, company: 'Helix', actions: run('ecosystem').actions }
const alternate = { ...official, company: 'Meridian', actions: run('commerce').actions }
const fixture = {
  collection: emptyCollection(),
  items: [],
  active: { mine: entry(prefix(alternate, 33)), other: entry(official) },
}
const errors = []
const checks = []
const browser = await chromium.launch()
await mkdir(out, { recursive: true })
async function check(width, height, lang, mode) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    locale: lang === 'zh' ? 'zh-CN' : 'en-US',
    hasTouch: width < 500,
  })
  const page = await ctx.newPage()
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', e => errors.push(e.message))
  if (url.startsWith('file:')) await ctx.setOffline(true)
  await page.addInitScript(
    ({ lang, automatic, key, book, mode }) => {
      if (mode === 'denied') {
        Object.defineProperty(window, 'localStorage', {
          get: () => {
            throw new DOMException('Storage blocked', 'SecurityError')
          },
        })
        return
      }
      if (sessionStorage.getItem('initialized')) return
      sessionStorage.setItem('initialized', '1')
      localStorage.setItem('eoe:locale', lang)
      localStorage.setItem('eoe:onboarding:v1', 'off')
      localStorage.setItem('eoe:sfx', '0')
      if (automatic) localStorage.setItem('eoe:v1:auto', JSON.stringify(automatic))
      if (book) localStorage.setItem(key, JSON.stringify(book))
    },
    {
      lang,
      automatic: mode === 'career' ? sample : null,
      key,
      book: mode === 'career' ? fixture : null,
      mode,
    },
  )
  page.setDefaultTimeout(5600)
  const find = id => page.getByTestId('eo-' + id)
  const click = id => find(id).first().click()
  const root = page.locator('.eo-root')
  async function verify(name, picture = false, scroll = '') {
    if (picture) await page.waitForTimeout(690)
    const dims = await root.evaluate(el => ({
      w: el.scrollWidth,
      client: el.clientWidth,
      mode: el.dataset.mode,
    }))
    const size = await page
      .locator('.modal-competition>.modal-body')
      .evaluate(el => el.scrollWidth - el.clientWidth)
    assert(dims.w <= dims.client + 1 && size < 2, JSON.stringify({ name, width, ...dims, size }))
    if (picture) {
      if (scroll)
        await page
          .locator(scroll)
          .first()
          .evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }))
      else await page.locator('.modal-competition>.modal-body').evaluate(e => (e.scrollTop = 0))
      await page.screenshot({ path: out + '/' + name + '-' + lang + '-' + width + '.png' })
    }
    checks.push(name)
  }
  const storage = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
  async function openPanels() {
    const tabs = await page
      .locator('.eo-tools button[data-testid^=eo-tool-]')
      .evaluateAll(els => els.map(e => e.dataset.testid.slice(3)))
    assert(tabs.length >= 14)
    for (const tab of tabs) {
      await click(tab)
      await page.locator('.eo-inner').waitFor()
      assert((await page.locator('.eo-inner').innerText()).length > 12, tab)
      await verify('panel-' + tab, tab === 'tool-trials' && width >= 1200)
    }
    await click('overview')
    console.log('Panels', width, tabs.length)
  }
  try {
    await page.goto(url)
    if (mode === 'career') {
      await page.locator('.modal-ending .modal-head button').last().click()
      await page.getByTestId('mode-lobby').click()
      await click('hall')
      await click('badge-trillion')
      assert.equal(await find('badge-trillion').getAttribute('data-earned'), 'true')
      await verify('trophies', true)
      await click('back')
      await click('giants')
      for (const k of ['quality', 'value', 'lead', 'users', 'open', 'compute', 'perMillion', 'reasoning']) {
        await find('metric').selectOption(k)
        await verify('metric-' + k, k === 'lead')
      }
      await find('time').fill('20')
      await verify('pass', true)
      assert((await page.locator('.eo-overtake').count()) >= 1)
      await click('back')
      await click('resume')
      assert.equal(await page.locator('[data-match]').getAttribute('data-turn'), '33')
      await verify('race', true)
      await page.locator('.eo-stats button').nth(1).click()
      await click('score-details')
      assert.equal(await page.locator('.eo-summary>div').count(), 11)
      await verify('score-detail', true, '.eo-summary')
      await click('score-details')
      await openPanels()
      await click('steps')
      await find('steps-next').click()
      await verify('commands', true, '.eo-playback')
      assert.equal(await page.locator('.eo-log').count(), 2)
      assert.equal(await find('time').getAttribute('max'), '32')
      await click('match-rivals')
      await click('back')
      await page.locator('.eo-lang').click()
      await page.locator('[data-match][data-turn="33"]').waitFor()
      assert.deepEqual((await storage()).active.mine.trace.actions, fixture.active.mine.trace.actions)
      await verify('translated')
      await page.reload()
      await page.locator('.modal-ending .modal-head button').last().click()
      await page.getByTestId('mode-lobby').click()
      await click('resume')
      await page.locator('[data-match][data-turn="33"]').waitFor()
      assert.deepEqual((await storage()).active.other.trace.actions, official.actions)
      await click('back')
      await click('arena')
      await click('strategy-Zenith')
      await click('official')
      await click('replace')
      assert((await page.locator('.eo-match .eo-kicker').innerText()).toLowerCase().includes('zenith'))
      await page.locator('[data-match][data-turn="0"]').waitFor()
      await click('suggest-sprint')
      await page.reload()
      await page.locator('.modal-ending .modal-head button').last().click()
      await page.getByTestId('mode-lobby').click()
      await click('resume')
      assert.equal((await storage()).active.mine.trace.actions.at(-1).type, 'sprint')
      assert.equal(await find('undo').isEnabled(), true)
      await click('match-save')
      const backupRequest = page.waitForEvent('download')
      await click('backup')
      const backupPath = await (await backupRequest).path()
      const archived = JSON.parse(await readFile(backupPath, 'utf8'))
      assert.equal(archived.match.other.trace.company, 'Zenith')
      assert.equal(archived.match.mine.trace.actions.length, 1)
      await click('match-save')
      const shareRequest = page.waitForEvent('download')
      await click('share')
      const share = JSON.parse(await readFile(await (await shareRequest).path(), 'utf8'))
      assert.deepEqual(share, archived.match.mine)
      assert.equal(share.other, undefined)
      await click('undo')
      await click('back')
      await click('arena')
      await find('import').setInputFiles({
        name: 'backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(archived)),
      })
      await click('restore')
      await click('replace')
      await page.locator('[data-match][data-turn="0"]').waitFor()
      assert.equal((await storage()).active.mine.trace.actions.length, 1)
      assert.equal((await storage()).active.other.trace.company, 'Zenith')
      assert.equal(await find('undo').isEnabled(), true)
      assert.deepEqual(
        await page.evaluate(() => JSON.parse(localStorage.getItem('eoe:v1:auto')).actions),
        sample.actions,
      )
    } else if (mode === 'rerun') {
      const trace = {
        ...official,
        company: 'Cygnus',
        seed: 27182818,
        expert: true,
        historical: false,
        actions: [{ type: 'next' }],
      }
      await click('arena')
      await find('import').setInputFiles({
        name: 'expert.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(trace)),
      })
      await find('friend').waitFor()
      await click('back')
      await click('records')
      await page.locator('.eo-record-name').first().click()
      await click('again')
      await page.locator('[data-match="career"][data-turn="0"]').waitFor()
      const { active, items } = await storage()
      assert.equal(active.other, undefined)
      assert.equal(active.mine.trace.seed, trace.seed)
      assert.equal(active.mine.trace.expert, trace.expert)
      assert.equal(active.mine.trace.historical, trace.historical)
      assert.deepEqual(active.mine.trace.actions, [])
      assert.deepEqual(items[0].mine.trace, trace)
      await verify('solo-rematch')
    } else if (mode === 'weekly') {
      await click('arena')
      await click('weekly')
      await click('start')
      const plan = solve(week())
      for (const f of plan.frames) {
        for (const a of f.commands) {
          if (a.type === 'choice') {
            await click('next')
            await page.locator('[data-choice="' + a.option + '"]').click()
          } else if (a.type === 'focus' && !(await find('suggest-focus').count())) continue
          else await click('suggest-' + a.type)
        }
        await click('next')
        await page.getByTestId('confirm-next').click()
      }
      await find('finish').waitFor()
      const book = await storage()
      const r = replay(book.items[0].mine)
      assert.equal(r.stars, 3)
      assert.equal(book.collection.weeks[week()], 3)
      await page.waitForTimeout(2800)
      await verify('weekly-result', true)
      await page.locator('.eo-finish button').click()
      assert.equal(await page.locator('.eo-leader').count(), 1)
      await verify('weekly-board', true)
      await click('back')
      await click('again')
      assert.equal((await storage()).active.mine.trace.seed, r.entry.trace.seed)
      await click('back')
      for (let i = 0; i < 6 && !(await find('hall').count()); i++) await click('back')
      await click('hall')
      await page.locator('.eo-keepsakes').waitFor()
      await verify('weekly-medal', true, '.eo-keepsakes')
    } else if (mode === 'denied') {
      await page.getByTestId('mode-lobby').click()
      await click('arena')
      await click('official')
      await click('suggest-sprint')
      await click('back')
      await click('back')
      await click('resume')
      assert.equal(await find('undo').isEnabled(), true)
      await verify('temporary-record')
    } else {
      await root.waitFor()
      await verify('modes', true)
      for (const id of ['giants', 'arena', 'chapters', 'records', 'hall', 'board', 'new']) {
        await click(id)
        await verify(id)
        await click('back')
      }
      await click('chapters')
      await click('chapter-embargo')
      await click('start')
      assert((await page.locator('.eo-plan .eo-alert').innerText()).includes('NPU'))
      await verify('limited')
    }
    console.log('Passed', mode, width, lang)
  } catch (e) {
    await page.screenshot({ path: out + '/failure-advanced-' + mode + '-' + width + '.png' })
    console.log((await root.innerText().catch(() => '')).slice(0, 620), errors)
    throw e
  } finally {
    await ctx.close()
  }
}
try {
  for (const args of [
    [1440, 900, 'zh', 'career'],
    [390, 844, 'en', 'career'],
    [390, 844, 'en', 'rerun'],
    [1280, 800, 'zh', 'weekly'],
    [320, 680, 'zh', 'compact'],
    [375, 812, 'en', 'compact'],
    [768, 1024, 'en', 'compact'],
    [1024, 720, 'zh', 'compact'],
    [1280, 720, 'en', 'denied'],
  ]) {
    if (!process.argv[2] || process.argv[2] === args[3] || String(args[0]) === process.argv[2])
      await check(...args)
  }
  assert.deepEqual(errors, [])
  assert(checks.length)
  console.log(checks.length, 'additional checks passed')
} finally {
  await browser.close()
}
