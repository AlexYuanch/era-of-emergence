import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { official, entry, prefix, chapters } from '../../src/competition/seasons.ts'
import { parseEntry } from '../../src/competition/replay.ts'
import { solve } from '../../tests/competition/routes.ts'
const url = process.env.GAME_URL || 'http://127.0.0.1:5186/'
const output = process.env.ARENA_OUT || 'output/competition/screens'
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const errors = []
const checks = []
async function test(w, h, lang, scenario = 'career') {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    hasTouch: w < 600,
    locale: lang === 'zh' ? 'zh-CN' : 'en-US',
  })
  if (url.startsWith('file:')) await ctx.setOffline(true)
  const page = await ctx.newPage()
  if (url.startsWith('file:'))
    page.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push('Unexpected network request: ' + req.url())
    })
  page.setDefaultTimeout(4600)
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(lang => {
    localStorage.setItem('eoe:locale', lang)
    localStorage.setItem('eoe:sfx', '0')
  }, lang)
  await page.goto(url)
  const find = id => page.getByTestId('eo-' + id)
  const click = async id => {
    await find(id).first().click()
  }
  const root = page.locator('.eo-root')
  const snap = async name => {
    await page.waitForTimeout(720)
    await page.locator('.modal-competition>.modal-body').evaluate(e => (e.scrollTop = 0))
    const test = await root.evaluate(el => ({
      width: el.scrollWidth,
      viewport: el.clientWidth,
      mode: el.dataset.mode,
      document: el.parentElement.scrollHeight,
    }))
    assert(test.width <= test.viewport + 1, JSON.stringify({ name, ...test }))
    await page.screenshot({ path: output + '/' + name + '-' + lang + '-' + w + '.png' })
    checks.push([name, lang, w, test.mode])
  }
  async function settle() {
    await click('next')
    if (await page.locator('[data-charter]').count()) await page.locator('[data-charter=community]').click()
    const c = page.locator('[data-choice]:enabled')
    if (await c.count()) await c.first().click()
    if (!(await page.getByTestId('confirm-next').count())) await click('next')
    await page.getByTestId('confirm-next').click()
  }
  const back = () => click('back')
  const home = async () => {
    for (let i = 0; i < 8 && !(await find('arena').count()); i++) await back()
  }
  const input = async x =>
    find('import').setInputFiles({
      name: 'save.json',
      mimeType: 'application/json',
      buffer: Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)),
    })
  try {
    await root.or(page.getByTestId('intro-skip')).first().waitFor()
    if (await page.getByTestId('intro-skip').count()) await page.getByTestId('intro-skip').click()
    await root.waitFor()
    if (scenario === 'career') {
      await snap('lobby')
      await click('chapters')
      await click('chapter-embargo')
      await snap('scenarios')
      await click('chapter-attention')
      await click('start')
      assert.equal(await page.locator('.eo-reading').count(), 0)
      await click('suggest-fleet')
      await click('undo')
      await click('suggest-fleet')
      await click('suggest-research')
      await click('suggest-train')
      await snap('planning')
      await settle()
      await click('suggest-deploy')
      await settle()
      await settle()
      await settle()
      await find('finish').waitFor()
      await page.waitForTimeout(2850)
      await snap('finish')
      assert.equal(await page.locator('.eo-reading').count(), 3)
      assert((await page.locator('.eo-reading').first().innerText()).includes('350M'))
      const download = page.waitForEvent('download')
      await click('export')
      const file = await download
      const body = await readFile(await file.path(), 'utf8')
      const verified = parseEntry(body)
      assert(verified.stars > 0)
      console.log('attention', lang, w, verified.stars, verified.score)
      await back()
      if (await find('chapter-attention').count()) await back()
      await click('board')
      await click('board-chapters')
      await snap('ranking')
      assert.equal(await page.locator('.eo-leader').count(), 1)
      await back()
      await click('hall')
      await snap('collection')
      await back()
      await click('records')
      await page.locator('.eo-record-name').first().click()
      await click('branch')
      assert.equal(await page.locator('[data-match]').getAttribute('data-turn'), '3')
      await settle()
      await find('finish').waitFor()
      await snap('branch')
      await back()
      await home()
      await click('arena')
      await click('weekly')
      await snap('weekly')
      await back()
      await click('arena')
      await input('{invalid')
      await page.getByRole('alert').waitFor()
      await input({ ...entry(official), rules: 'broken' })
      await page.getByRole('alert').waitFor()
      await input(prefix(official, 3))
      await snap('arena')
      await click('friend')
      assert.equal(await page.locator('.eo-stats').count(), 0)
      await click('suggest-sprint')
      await settle()
      await snap('duel')
      await click('match-rivals')
      await find('metric').waitFor()
      await back()
      assert.equal(await page.locator('[data-match]').getAttribute('data-turn'), '1')
      assert.equal(await page.locator('.eo-stats').count(), 1)
      await back()
      await home()
      await click('resume')
      await settle()
      await settle()
      await find('finish').waitFor()
      await snap('duel-end')
      await back()
      await home()
      await click('arena')
      await input(official)
      await find('friend').waitFor()
      await back()
      await click('records')
      await page.locator('.eo-record-name').first().click()
      await snap('review')
      await find('time').fill('0')
      await click('steps-next')
      assert.equal(await page.locator('.eo-playback').getAttribute('data-step'), '1')
      await click('steps-play')
      await page.waitForTimeout(1850)
      assert.equal(await page.locator('.eo-playback').getAttribute('data-step'), '2')
      await click('steps-play')
      assert((await find('step-card').innerText()).includes('Dense'))
      await find('time').fill('38')
      await page
        .locator('.eo-page .eo-wrap button')
        .filter({ hasText: /Rivals|历史巨头/ })
        .first()
        .click()
      await snap('rivals')
      await click('radar')
      await snap('radar')
      await find('metric').selectOption('value')
      await find('time').fill('24')
      await snap('valuation')
      await find('time').fill('0')
      assert.equal(await page.locator('.eo-rank').count(), 3)
      await click('auto')
      await page.waitForTimeout(1550)
      assert(+(await find('time').inputValue()) > 0)
      await click('close')
      assert.equal(await page.evaluate(() => localStorage.getItem('eoe:v1:auto')), null)
      await page.getByTestId('mode-lobby').click()
      await click('new')
      await page.locator('.eo-setup input').first().fill('Nova')
      await click('create')
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('eoe:v1:auto')).company), 'Nova')
      await page.reload()
      await page.getByTestId('mode-lobby').click()
      await click('continue')
      await root.waitFor({ state: 'hidden' })
    } else {
      const chapter = scenario
      await click('chapters')
      await click('chapter-' + chapter)
      await click('start')
      const plan = solve(chapter)
      for (const f of plan.frames.slice(plan.start)) {
        for (const a of f.commands) {
          if (a.type === 'choice') {
            await click('next')
            await page.locator('[data-choice="' + a.option + '"]').click()
          } else if (a.type === 'charter') {
            await click('next')
            await page.locator('[data-charter="' + a.charter + '"]').click()
          } else if (
            (a.type === 'allocation' && !(await find('suggest-allocation').count())) ||
            (a.type === 'facility' && chapter === 'embargo') ||
            (a.type === 'focus' && !(await find('suggest-focus').count())) ||
            a.type === 'staff'
          )
            continue
          else await click('suggest-' + a.type)
        }
        await settle()
      }
      await find('finish').waitFor()
      await snap('clear-' + chapter)
      assert.equal(await page.locator('.eo-reading').count(), 3)
      const count = await page.locator('.eo-finish .eo-stars [data-on=true]').count()
      console.log('UI challenge', chapter, count)
      assert.equal(count, 3)
      await click('again')
      await page.locator('[data-match="' + chapter + '"][data-turn="' + plan.start + '"]').waitFor()
      assert.equal(await find('finish').count(), 0)
    }
  } catch (e) {
    console.error(await root.innerText({ timeout: 800 }).catch(() => ''), errors)
    await page.screenshot({ path: output + '/failure-' + scenario + lang + '.png' })
    throw e
  } finally {
    await ctx.close()
  }
}
try {
  const mode = process.argv[2]
  if (!mode || mode === 'desktop') await test(1440, 900, 'zh')
  if (!mode || mode === 'mobile') await test(390, 844, 'en')
  if (!mode || mode === 'chapters') for (const c of chapters.slice(1)) await test(1280, 800, 'zh', c)
  assert.deepEqual(errors, [])
  console.log('Passed', checks.length, 'screens, zero browser errors')
} finally {
  await browser.close()
}
