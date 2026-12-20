/** Run with node scripts/onboarding.mjs after building, or set GAME_URL to a live preview. */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = 'output/onboarding-check'
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const errors = []
let server, page
let base = process.env.GAME_URL

async function fresh(mobile = false) {
  await page?.close()
  page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(8000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await check({ panel: 'prologue', scene: 1, language: 'en' })
}

const click = id => page.getByTestId(id).click()
const save = () => page.evaluate(() => localStorage.getItem('eoe:v1:auto'))
const sfx = () => page.evaluate(() => localStorage.getItem('eoe:sfx'))

async function check(expected, name) {
  const handle = await page.waitForFunction(values => {
    if (!window.render_game_to_text) return false
    const s = JSON.parse(window.render_game_to_text())
    const fields = { ...s, step: s.onboarding?.step, scene: s.onboarding?.scene }
    return Object.entries(values).every(([k, v]) => fields[k] === v) && s
  }, expected)
  const state = await handle.jsonValue()
  await handle.dispose()
  if (name) {
    await page.evaluate(() => Promise.all([
      document.fonts.ready,
      ...Array.from(document.querySelectorAll('.prologue img, .chapter-end img'), img => img.decode()),
    ]))
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1), name + ' overflow')
    await writeFile(`${output}/${name}.json`, JSON.stringify(state, null, 2))
    if (process.env.SHOTS === '1') {
      await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' })
    }
  }
  return state
}

async function visit(step, language) {
  const { panel } = await check({ step })
  if (panel !== step) await click('guide-go')
  return check({ panel: step, step }, language + '-' + step)
}

async function chapter(language, channel) {
  await fresh(language === 'zh')
  if (language === 'zh') {
    await page.getByTestId('intro-language').tap()
    await page.getByTestId('intro-sound').tap()
    assert.equal(await sfx(), '0')
  } else {
    await page.keyboard.press('ArrowRight')
    await check({ scene: 2 })
    await page.keyboard.press('ArrowLeft')
  }
  await check({ scene: 1, language }, language + '-scene-1')
  for (let scene = 2; scene <= 4; scene++) {
    await click('intro-next')
    await check({ scene, language }, language + '-scene-' + scene)
  }
  await click('intro-guide')
  const first = await check({ step: 'fleet' }, language + '-start')
  await visit('fleet', language)
  if (language === 'en') {
    const count = page.getByTestId('fleet-count')
    const initialCount = await count.inputValue()
    await count.fill('0')
    assert.ok(await page.getByTestId('buy-fleet').isDisabled())
    await check({ step: 'fleet', cash: first.cash, ap: first.ap })
    await count.fill(initialCount)
  }
  await click('buy-fleet')
  const bought = await check({ step: 'research' })
  assert.ok(bought.cash < first.cash && bought.fleet.count > 0)
  if (language === 'en') {
    if (bought.panel !== 'campus') await page.keyboard.press('Escape')
    await check({ panel: 'campus', step: 'research' })
    await page.locator('.undo').click()
    await check({ step: 'fleet', cash: first.cash, ap: first.ap })
    await visit('fleet', language)
    await click('buy-fleet')
  }
  await visit('research', language)
  await page.locator('.eoe-rd-action button').click()
  const studied = await check({ step: 'train' })
  assert.ok(studied.tech.includes('bpe') && studied.points < bought.points)
  await page.reload()
  await check({ step: 'train', language, cash: studied.cash, ap: studied.ap })
  if (language === 'zh') assert.equal(await sfx(), '0')
  await visit('train', language)
  await click('start-training')
  const pilot = await visit('launch', language)
  assert.ok(pilot.training && pilot.launch === 'pilot')
  await page.locator(`[data-launch="${channel}"]`).click()
  await click('launch-now')
  const result = await visit('next', language)
  assert.equal(result.live, pilot.training.name)
  assert.equal(result.channel, channel)
  assert.ok(result.forecast.users > 0)
  await click('confirm-next')
  await check(
    {
      step: 'complete',
      turn: first.turn + 1,
      users: result.forecast.users,
      income: result.forecast.income,
      cash: result.forecast.cashEnd,
    },
    language + '-complete',
  )
  await click('guide-finish')
  await check({ panel: 'decision', onboarding: null })
  const before = await save()
  assert.deepEqual(
    JSON.parse(before).actions.map(a => a.type),
    ['fleet', 'research', 'train', 'pilot', 'next'],
  )
  await page.reload()
  await check({ onboarding: null, turn: first.turn + 1 })
  if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape')
  await page.keyboard.press('?')
  await click('replay-intro')
  await check({ panel: 'prologue', scene: 1 })
  await page.keyboard.press('Escape')
  await check({ onboarding: null, turn: first.turn + 1 })
  assert.equal(await save(), before)
  console.log(language, channel, 'OK · users', result.forecast.users, 'cash', result.forecast.cashEnd)
}

try {
  if (!base) {
    const { preview } = await import('vite')
    server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
    base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  }
  await chapter('en', 'api')
  await chapter('zh', 'open')
  await fresh()
  await click('intro-skip')
  const skipped = await check({ onboarding: null })
  if (skipped.panel === 'competition') await click('eo-continue')
  await check({ panel: 'campus', onboarding: null })
  await page.reload()
  await check({ panel: 'campus', onboarding: null })
  await fresh()
  await click('intro-guide')
  await visit('fleet', 'en')
  await click('buy-fleet')
  const bought = await check({ step: 'research' })
  await click('guide-exit')
  await check({ onboarding: null })
  await page.reload()
  await check({ onboarding: null, cash: bought.cash, ap: bought.ap })
  assert.deepEqual(errors, [])
  console.log('Prologue and tutorial OK ·', base)
} catch (error) {
  if (page && !page.isClosed()) {
    await page.screenshot({ path: output + '/failure.png' }).catch(() => {})
    console.error(await page.evaluate(() => window.render_game_to_text?.()).catch(() => null))
  }
  console.error(errors)
  throw error
} finally {
  await browser.close()
  await server?.close()
}
