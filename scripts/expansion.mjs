/** Exercise only public gameplay controls. Fixtures are legal action replays in fresh contexts. */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
import { exerciseSteps } from '../tests/support/exercises.ts'
import { experimentIds } from '../src/game/experiments.ts'
import { connect } from '../tests/support/connect.ts'
import { branchAt, loadText, newSession } from '../src/game/save.ts'
import { act } from '../src/game/engine.ts'
import { questions } from '../src/game/evaluation.ts'
import { outlook } from '../src/game/business.ts'
import { run } from './playbook.ts'
import { setLocale } from '../src/i18n/index.ts'

const folder = process.env.EOE_SHOTS || 'output/expansion/browser'
const saveImages = process.env.SHOTS === '1'
const scenarios = new Map()
const date = (turn, strategy = 'commerce') => {
  if (!scenarios.has(strategy)) {
    const { actions, game } = run(strategy)
    scenarios.set(strategy, { game, trace: { ...newSession('TestLab').trace, actions } })
  }
  return branchAt(scenarios.get(strategy), turn).trace
}
await mkdir(folder, { recursive: true })
let url = process.env.GAME_URL
let server
if (!url) {
  const { preview } = await import('vite')
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
}
const engine = process.env.GAME_BROWSER || 'chromium'
const browsers = { chromium, firefox, webkit }
assert.ok(Object.hasOwn(browsers, engine), 'GAME_BROWSER must be chromium, firefox or webkit')
let browser
const errors = []
let page
let counter = 0
const find = s => page.locator(s)
const tid = id => page.getByTestId(id)
const click = s => find(s).first().click()
const button = id => tid(id).click()
const key = k => page.keyboard.press(k)
const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
const trace = () => page.evaluate(() => localStorage.getItem('eoe:v1:auto'))
const close = async () => {
  if (await find('dialog').count()) await key('Escape')
  await find('dialog').waitFor({ state: 'hidden' })
}
async function scene(name) {
  const issues = await page.evaluate(() => {
    const errors = []
    const scope = document.querySelector('dialog') ?? document.body
    const text = scope.innerText.replaceAll('ZeRO-Infinity', '') // Paper title, not a non-finite value.
    if (/\b(NaN|Infinity|undefined)\b/.test(text)) errors.push('Invalid value')
    const stray = text.replaceAll('中文', '').match(/[\u3400-\u9fff]+/g)
    if (document.documentElement.lang === 'en' && stray) errors.push('Stray locale ' + stray.join(' '))
    for (const n of document.querySelectorAll(
      'body,dialog,.hud,.dock,.modal-body,.workspace,.subnav,.summary,.ops-layout,.ops-scroll,.ops-diagram,.trial-grid,.review-question,.panel-root,.incident,.eoe-rd-toolbar,.history-atlas,.evidence,.tier-grid,.ops-panel,.chip-pickers,.mission-grid,.lab-interaction,.lab-choice,.lab-grid,.lab-budget,.lab-meters,.unlock-list,.lab-picker',
    )) {
      if (n.clientWidth && n.scrollWidth > n.clientWidth + 2)
        errors.push(String(n.className || n.tagName) + ' ' + n.scrollWidth + '/' + n.clientWidth)
    }
    return errors
  })
  errors.push(...issues.map(issue => name + ' · ' + issue))
  counter++
  if (saveImages) {
    await page.mouse.move(1, 1)
    await find('.notice').first().waitFor({ state: 'hidden' })
    await page.waitForTimeout(450)
    await page.screenshot({ path: folder + '/' + name + '.png' })
  }
}

async function start(width, height, language = 'zh', fixture, reduce = true, fresh = false) {
  if (page) await page.close()
  page = await browser.newPage({
    viewport: { width, height },
    locale: language === 'en' ? 'en-US' : 'zh-CN',
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  if (url.startsWith('file:')) {
    await page.context().setOffline(true)
    page.on('request', r => {
      if (/^https?:/.test(r.url())) errors.push('External request ' + r.url())
    })
  }
  setLocale(language)
  page.setDefaultTimeout(6500)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  if (fresh) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await tid('intro-skip').waitFor()
    return
  }
  await page.addInitScript(
    ({ language, fixture }) => {
      if (sessionStorage.getItem('test-seeded')) return
      sessionStorage.setItem('test-seeded', '1')
      localStorage.setItem('eoe:mode-seen', '1')
      localStorage.setItem('eoe:onboarding:v1', 'off')
      localStorage.setItem('eoe:locale', language)
      if (fixture) localStorage.setItem('eoe:v1:auto', JSON.stringify(fixture))
    },
    { language, fixture },
  )
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await ready()
  assert.equal((await state()).language, language)
}
async function ready() {
  await page.waitForFunction(() => !!window.render_game_to_text)
  await page.evaluate(() => document.fonts.ready)
  await tid('end-turn').waitFor()
}
async function consistent() {
  const raw = await trace()
  assert.ok(raw)
  const { game } = loadText(raw)
  const s = await state(),
    f = outlook(game)
  assert.equal(s.ap, game.ap)
  assert.equal(s.cash, game.cash)
  assert.equal(s.turn, 1 + game.turn)
  assert.equal(s.live, f.m?.name ?? null)
  assert.deepEqual(s.forecast, { users: f.users, income: f.income, expenses: f.expenses, cashEnd: f.cashEnd })
}
async function solve(n) {
  const tile = find('[data-ports]')
  await tile.first().waitFor()
  const cells = await tile.evaluateAll(list => list.map(el => Number(el.dataset.ports)))
  assert.equal(cells.length, n * n)
  const solution = connect(cells)
  for (let i = 0; i < cells.length; i++) {
    for (let j = 0; j < Number(solution[i]); j++) await tile.nth(i).click()
  }
  assert.ok(await tid('route-apply').isEnabled())
  await button('route-apply')
  assert.ok((await state()).facility.routing)
  assert.ok(await tid('route-apply').isDisabled())
}
async function next() {
  await button('end-turn')
  await button('confirm-next')
}
async function launch(channel, width) {
  if (await tid('quick-start').isVisible()) await button('quick-start')
  else await click('[data-nav=launch]')
  await click('[data-launch=' + channel + ']')
  await scene('launch-' + width + '-' + channel)
  await button('launch-now')
  assert.equal((await state()).channel, channel)
  assert.equal((await state()).live, 'FC-01')
  assert.equal((await state()).ap, 0)
  await consistent()
}
// A real canvas is painted only after leaving the full-screen lobby.
async function campusReady() {
  await page.waitForFunction(() => {
    const map = document.querySelector('.campus canvas')
    if (!map || map.width < 300 || map.height < 200) return false
    const sample = document.createElement('canvas')
    sample.width = 96
    sample.height = 60
    const ctx = sample.getContext('2d')
    ctx.drawImage(map, 0, 0, 96, 60)
    const pixels = ctx.getImageData(0, 0, 96, 60).data
    // Dark building details distinguish the sprites from the empty grid and hexagons.
    let occupied = 0
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] && pixels[i] < 145) occupied++
    return occupied >= 12
  })
  assert.equal(await find('[data-district]').count(), 7)
}
async function firstVisit() {
  // Exercise all three owners of startup without pre-seeding any browser state.
  await start(390, 844, 'zh', null, true, true)
  assert.equal(await trace(), null)
  await button('intro-language')
  await button('intro-skip')
  await tid('eo-continue').waitFor()
  assert.equal((await state()).language, 'zh')
  assert.equal(await trace(), null)
  await scene('first-lobby')
  await button('eo-continue')
  await ready()
  await campusReady()
  await launch('api', 390)
  await next()
  await consistent()
  const save = await trace()
  await page.reload()
  await ready()
  assert.equal(await trace(), save)
  assert.equal((await state()).language, 'zh')
  assert.equal((await state()).turn, 2)
  assert.equal(await tid('intro-skip').count(), 0)
  assert.equal(await tid('eo-continue').count(), 0)
  await consistent()
  await scene('reopened-career')
  console.log('Fresh prologue, mode selection, first launch and career resume passed')
}
async function opening() {
  await start(1440, 900, 'zh', null, false)
  await campusReady()
  await scene('first-campus')
  await click('.map-tools button:first-child')
  const zoom = await find('.campus').getAttribute('data-zoom')
  assert.ok(Number(zoom) > 1)
  await button('mode-lobby')
  await button('eo-continue')
  await campusReady()
  assert.equal(await find('.campus').getAttribute('data-zoom'), zoom)
  await click('.map-tools button:nth-child(3)')
  assert.ok((await state()).historical)
  for (const channel of ['enterprise', 'open', 'api']) {
    await launch(channel, 1440)
    if (channel === 'api') break
    await click('.undo')
    assert.equal((await state()).cash, 500000)
    assert.equal((await state()).launch, 'sprint')
  }
  assert.equal((await state()).forecast.users, 463)
  await page.evaluate(() => window.advanceTime(350))
  const machines = await page.evaluate(() =>
    document
      .querySelector('.campus-motion')
      .getAnimations({ subtree: true })
      .map(x => x.animationName),
  )
  assert.ok(machines.includes('fan-spin') && machines.includes('tokens-rise'), machines.join(' '))
  await key('v')
  await scene('flow-first')
  await click('[data-flow=evaluation]')
  await scene('evaluation')
  await button('begin-review')
  await scene('review')
  for (const card of questions(20170612, 1)) await click('[data-answer="' + card.answer + '"]')
  await tid('review-result').waitFor()
  assert.deepEqual((await state()).assessments, [{ model: 1, score: 3 }])
  await scene('review-result')
  await close()
  await click('[data-flow=network]')
  await solve(3)
  await scene('linked')
  await close()
  await consistent()
  await page.reload()
  await ready()
  assert.equal((await state()).facility.routing, true)
  await next()
  assert.equal((await state()).facility.routing, false)
  await click('[data-choice="2"]')
  await button('go-missions')
  await button('accept-market')
  assert.equal((await state()).contract.complete, true)
  await scene('contract')
  await close()
  await key('0')
  await click('[data-upgrade=storage-1]')
  await button('build-center')
  assert.equal((await state()).facility.storage, 1)
  await scene('facility')
  await close()
  await key('2')
  await button('open-trials')
  await click('[data-trial=multimodel]')
  await button('apply-trial')
  assert.equal((await state()).trial, 'multimodel')
  await close()
  await consistent()
  const cash = (await state()).forecast.cashEnd
  await next()
  assert.equal((await state()).cash, cash)
  assert.equal((await state()).stamps, 1)
  console.log('Openings, effects, assessment, reload, 3×3, contract and settlement passed')
}
async function runChecks() {
  // Separate Firefox app data for headless macOS launches (Mozilla bug 2060476).
  const data =
    engine === 'firefox' && process.platform === 'darwin'
      ? await mkdtemp(join(tmpdir(), 'eoe-browser-'))
      : undefined
  try {
    browser = await browsers[engine].launch({
      headless: true,
      env: data ? { ...process.env, MOZ_APP_DATA: data } : undefined,
    })
    console.log(engine, browser.version(), url)
    await firstVisit()
    await evolution()
    await opening()
    await manual()
    await historyAndDevices()
    await decisions()
    await mobile()
    await exercises()
    await releases()
    assert.deepEqual(errors, [])
    console.log('PASS · ' + counter + ' layout checks')
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: folder + '/failed.png' })
    console.error(errors)
    throw error
  } finally {
    await browser?.close()
    if (data) await rm(data, { recursive: true, force: true })
    if (server) await server.close()
  }
}

async function manual() {
  await start(1280, 800, 'en')
  await key('1')
  assert.ok(await find('[data-family=TPU]').isDisabled())
  await button('buy-fleet')
  await close()
  await key('2')
  await click('[data-tech=causal]')
  assert.ok(await find('.eoe-rd-action button').isDisabled())
  await click('[data-tech=bpe]')
  await click('.eoe-rd-action button')
  await close()
  await key('3')
  const src = find('select:has(option[value=licensed])')
  assert.equal(await src.locator('option[value=pile]').count(), 0)
  await src.selectOption('licensed')
  await scene('licensed-early')
  await button('start-training')
  assert.equal((await state()).corpus, 'licensed')
  await button('pilot-trigger')
  await button('launch-now')
  assert.equal((await state()).governance.review, 8)
  await next()
  await click('[data-choice="2"]')
  await close()
  await key('e')
  await button('review-history')
  await button('records-audit')
  assert.equal((await state()).governance.audited, 1)
  assert.equal((await state()).governance.review, 4)
  await scene('archive')
  await consistent()
  await close()
  await key('7')
  await button('history-map')
  assert.equal(await find('[data-cell=npu-2025]').count(), 0)
  await button('atlas-future')
  await click('[data-cell=npu-2025]')
  assert.equal(await find('[data-record=cloudmatrix]').count(), 1)
  assert.equal(await find('.atlas-story button').count(), 0)
  await scene('history-map-en')
  await button('atlas-future')
  assert.equal(await find('[data-cell=npu-2025]').count(), 0)
  await close()
  await key('v')
  assert.equal(
    await page.evaluate(
      () =>
        document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().duration > 50)
          .length,
    ),
    0,
  )
  await scene('operations-en')
  console.log('Historical locks, dataset purchase, audit, atlas and reduced motion passed')
}
async function historyAndDevices() {
  await start(1440, 900, 'zh', date(35))
  await key('7')
  await button('history-map')
  await click('[data-cell=trn-2025]')
  await button('atlas-apply')
  assert.equal(await find('[data-chip=trn3]').getAttribute('aria-pressed'), 'true')
  await tid('fleet-count').fill('')
  assert.ok(await tid('buy-fleet').isDisabled())
  assert.equal(await find('.summary .info-line').last().locator('b').innerText(), '—')
  await click('[data-family=TPU]')
  assert.equal(await find('[data-chip=tpu7x]').count(), 1)
  await click('[data-chip=tpu7x]')
  await tid('fleet-count').fill('3')
  assert.ok(await tid('buy-fleet').isDisabled())
  await tid('fleet-count').fill('4096')
  await scene('tpu-quote')
  await button('buy-fleet')
  assert.equal((await state()).fleet.cloud, true)
  assert.equal((await state()).fleet.gpu, 'tpu7x')
  await close()
  await click('.undo')
  await key('1')
  await click('[data-family=Trn]')
  await click('[data-chip=trn3]')
  await tid('fleet-count').fill('8')
  assert.ok(await tid('buy-fleet').isDisabled())
  await tid('fleet-count').fill('16384')
  assert.ok(await tid('buy-fleet').isEnabled())
  await click('[data-family=NPU]')
  await click('[data-chip=ascend-910c]')
  await scene('npu-quote')
  await button('buy-fleet')
  assert.equal((await state()).fleet.gpu, 'ascend-910c')
  await close()
  await key('0')
  await button('routing-tab')
  await solve(4)
  await scene('late-network')
  await close()
  await key('b')
  await click('[data-trial=cloudmatrix]')
  await button('apply-trial')
  assert.equal((await state()).trialActive, true)
  await scene('trials-zh')
  await close()
  await key('7')
  await button('history-map')
  await click('[data-cell=data-2024]')
  await button('atlas-apply')
  assert.equal(await find('select:has(option[value=fineweb])').inputValue(), 'fineweb')
  await tid('tokens').fill('6400')
  await scene('fineweb')
  await button('start-training')
  assert.equal((await state()).corpus, 'fineweb')
  await close()
  await key('v')
  await click('[data-limit="0.25"]')
  const lower = await state()
  await click('[data-limit="1"]')
  const higher = await state()
  assert.equal(lower.training.load, 0.25)
  assert.equal(higher.training.load, 1)
  assert.ok(lower.training.quarters >= higher.training.quarters)
  assert.ok(lower.forecast.users >= higher.forecast.users)
  await scene('ops-zh')
  await consistent()
  await key('v')
  await scene('campus-late')
  await key('7')
  await button('history-map')
  await button('atlas-future')
  await click('[data-cell=trn-2025]')
  await scene('history-map-zh')
  await click('[data-cell=experiment-2024]')
  const r = find('.atlas-list button').filter({ hasText: 'GRPO' })
  await r.click()
  await click('.atlas-story .row-left .inline-link')
  assert.equal((await state()).panel, 'research')
  assert.equal(await find('[data-tech=grpo]').getAttribute('aria-pressed'), 'true')
  await close()
  await start(1440, 900, 'zh', date(24, 'science'))
  await key('3')
  await button('distill-tab')
  await scene('distill')
  await button('start-distill')
  await consistent()
  const proposed = (await state()).training.name
  await close()
  await button('end-turn')
  await click('[data-choice="2"]')
  await close()
  await next()
  await close()
  assert.ok((await state()).models.some(([, name]) => name === proposed))
  await key('e')
  await scene('comparison')
  assert.equal(await find('.radar-alt').count(), 1)
  console.log('TPU, Trainium, NPU, 4×4, stack, quotas, history jump and distillation passed')
}
async function decisions() {
  // Keep the back catalogue unaudited and add independent testing, for a live re-quote at the hearing.
  const rehearsal = newSession('TestLab')
  for (const a of date(25).actions) {
    if (a.type === 'audit') continue
    const source = rehearsal.game.decision?.source
    const option = source === 'datasheets' ? 2 : source === 'crows-pairs' ? 0 : undefined
    const action = a.type === 'choice' && option !== undefined ? { ...a, option } : a
    const r = act(rehearsal.game, action)
    assert.ok(r.ok, r.message)
    rehearsal.game = r.game
    rehearsal.trace.actions.push(action)
  }
  await start(1366, 850, 'zh', rehearsal.trace)
  await button('end-turn')
  await click('[data-choice="2"]')
  await close()
  await next()
  assert.equal((await state()).source, 'times-complaint')
  await scene('claim')
  await click('[data-choice="0"]')
  assert.equal((await state()).governance.dispute, 'pending')
  await close()
  await next()
  assert.ok((await state()).governance.review > 35)
  const price = await find('[data-choice="0"]').innerText()
  await scene('hearing')
  await button('case-audit')
  assert.ok((await state()).governance.review <= 35)
  assert.notEqual(await find('[data-choice="0"]').innerText(), price)
  await scene('hearing-ready')
  await click('[data-choice="0"]')
  await close()
  assert.equal((await state()).governance.dispute, 'closed')
  await key('e')
  await button('review-history')
  assert.ok((await find('.audit-step').count()) >= 6)
  await scene('compliance')
  await close()
  await button('language')
  setLocale('en')
  await key('e')
  await button('review-history')
  await scene('compliance-en')
  await consistent()
  console.log('Two-quarter court branch, audit re-quote and localized records passed')
}

async function mobile() {
  for (const [width, height, locale] of [
    [320, 640, 'en'],
    [390, 844, 'zh'],
    [768, 590, 'en'],
  ]) {
    await start(width, height, locale)
    await scene('campus-' + width)
    await key('?')
    await find('.subnav button').nth(1).click()
    await scene('guide-' + width)
    await find('.subnav button').nth(2).click()
    const keys = await find('.shortcut-grid kbd').allTextContents()
    for (const key of ['V', 'B', 'M', 'E', '0', 'Enter', 'Esc', '?']) assert.ok(keys.includes(key), key)
    await scene('keys-' + width)
    await close()
    await launch(width === 390 ? 'open' : 'enterprise', width)
    await click('[data-nav=flow]')
    await scene('flow-' + width)
    await click('[data-flow=evaluation]')
    await scene('radar-' + width)
    await button('begin-review')
    await scene('quiz-' + width)
    await close()
    await click('[data-flow=network]')
    await scene('network-' + width)
    await close()
    await click('[data-nav=flow]')
    await key('2')
    await scene('research-' + width)
    await button('open-trials')
    await scene('trials-' + width)
    await close()
    await key('3')
    await button('distill-tab')
    assert.ok(await tid('start-distill').isDisabled())
    await scene('distill-locked-' + width)
    await close()
    await key('7')
    await button('history-map')
    await button('atlas-future')
    await click('[data-cell=industry-2024]')
    await scene('record-' + width)
    if (width <= 830) await click('.atlas-back')
    await scene('map-' + width)
    await close()
    await next()
    await click('[data-choice="2"]')
    await button('go-missions')
    await scene('missions-' + width)
    await consistent()
  }
  await start(320, 665, 'en', date(26))
  await button('end-turn')
  await scene('court-320')
  await close()
  await key('1')
  await click('[data-family=Trn]')
  await scene('trainium-320')
  await close()
  await key('3')
  await button('distill-tab')
  await scene('distill-320')
  await close()
  await key('b')
  await scene('plans-320')
  console.log('Responsive and language checks passed')
}

async function exercises() {
  await start(1440, 900, 'zh')
  await key('7')
  await button('history-map')
  await click('[data-cell=experiment-2017]')
  await click('[data-experiment-link=transformer]')
  assert.equal(await find('[data-testid=choose-experiment] option').count(), 1)
  assert.ok(await tid('submit-experiment').isDisabled())
  for (const i of exerciseSteps('transformer', 20170612)) await click('[data-arg="' + i + '"]')
  await scene('mask')
  await button('submit-experiment')
  assert.equal((await state()).points, 19)
  assert.equal((await state()).ap, 3)
  assert.equal((await state()).launch, 'sprint')
  await close()
  await page.reload()
  await ready()
  assert.deepEqual((await state()).experiments, ['transformer'])
  const experimentRecord = async expected => {
    await key('7')
    await click('[data-evolution=transformer]')
    assert.equal(await find('[data-footprint=experiment]').count(), expected)
    assert.equal(await find('[data-evo-event=transformer] [data-applied]').count(), expected)
    await close()
  }
  await experimentRecord(1)
  await click('.undo')
  await experimentRecord(0)
  assert.equal((await state()).points, 15)
  await consistent()
  for (const width of [1440, 320]) {
    await start(width, width === 320 ? 660 : 900, width === 320 ? 'en' : 'zh', date(35), width === 320)
    await key('b')
    await click('.trials .subnav button:nth-child(2)')
    for (const id of experimentIds) {
      await tid('choose-experiment').selectOption(id)
      const submit = tid('submit-experiment')
      assert.ok(await submit.isDisabled(), id)
      for (const i of exerciseSteps(id, 20170612)) await click('[data-arg="' + i + '"]')
      assert.equal(await tid('experiment-board').getAttribute('data-passed'), 'true', id)
      assert.ok(await submit.isEnabled(), id)
      await scene('lab-' + width + '-' + id)
    }
    await button('submit-experiment')
    await tid('choose-experiment').selectOption('gqa')
    for (const i of exerciseSteps('gqa', 20170612)) await click('[data-arg="' + i + '"]')
    assert.equal(await tid('experiment-board').getAttribute('data-passed'), 'true')
    assert.ok(await tid('submit-experiment').isDisabled())
    assert.deepEqual((await state()).experiments, ['engram-memory'])
    await consistent()
  }
  console.log('All 15 experiment boards on phone and desktop, cooldown, replay and undo passed')
}

async function releases() {
  await start(390, 844, 'zh')
  await key('v')
  await click('[data-flow=experiment]')
  assert.equal(await tid('choose-experiment').inputValue(), 'transformer')
  await close()
  await key('7')
  await scene('early-events')
  await click('[data-unlock="trial:multimodel"]')
  assert.equal(await find('[data-trial=multimodel]').getAttribute('aria-pressed'), 'true')
  await close()
  await start(320, 684, 'en', date(5))
  await key('7')
  await button('history-map')
  await click('[data-cell=tpu-2018]')
  await find('.atlas-list button').filter({ hasText: 'Edge TPU' }).click()
  assert.equal(await tid('atlas-apply').count(), 0)
  await scene('edge-tpu')
  await click('[data-trial-link=tpu-edge]')
  assert.equal(await find('[data-trial=tpu-edge]').getAttribute('aria-pressed'), 'true')
  await scene('edge-preprocess')
  await start(1440, 900, 'zh', date(25))
  await key('7')
  await scene('released-hardware')
  await click('[data-unlock="chip:ascend-910b"]')
  assert.equal(await find('[data-chip=ascend-910b]').getAttribute('aria-pressed'), 'true')
  await close()
  await key('v')
  assert.match(await find('[data-flow=center]').innerText(), /MW|kW/)
  await start(390, 800, 'zh', date(35))
  await key('7')
  await click('[data-unlock="experiment:engram-memory"]')
  assert.equal(await tid('choose-experiment').inputValue(), 'engram-memory')
  await scene('new-release-exercise')
  console.log('Release shortcuts, edge inference and power warnings passed')
}

async function evolution() {
  const theme = id => tid('evolution-path').selectOption(id)
  const selected = async () => find('.atlas-story').getAttribute('data-record')
  const open = async () => {
    await key('7')
    await button('history-map')
    await button('atlas-path')
  }
  await start(390, 844, 'en', date(28))
  await open()
  await theme('attention')
  await click('[data-evo-event=gqa]')
  assert.equal(await selected(), 'gqa')
  await scene('evolution-gqa')
  await click('[data-experiment-link=gqa]')
  assert.equal(await tid('choose-experiment').inputValue(), 'gqa')
  await close()
  await start(1440, 900, 'zh', date(19))
  await open()
  await theme('gpu')
  assert.equal(await selected(), 'h100')
  assert.equal(await tid('atlas-apply').count(), 0)
  assert.equal(await find('[data-evo-event=h100] .evo-spec').count(), 0)
  assert.equal(await find('[data-evo-event=rtx4090]').count(), 0)
  await scene('pre-announcement')
  await button('atlas-future')
  await click('[data-evo-event=h100]')
  assert.equal(await tid('atlas-apply').count(), 0)
  assert.equal(await find('[data-evo-event=h100] strong').textContent(), '80')
  await button('evolution-bw')
  assert.equal(await find('[data-evo-event=h100] strong').textContent(), '3,350')
  await button('evolution-next')
  assert.equal(await selected(), 'rtx4090')
  assert.equal(await find('.atlas-story button').count(), 0)
  await button('evolution-prev')
  assert.equal(await selected(), 'h100')
  await button('atlas-future')
  assert.equal(await selected(), 'h100')
  assert.equal(await find('[data-evo-event=h100] strong').count(), 0)
  await button('atlas-heat')
  assert.equal(await find('[data-cell=gpu-2022]').getAttribute('aria-pressed'), 'true')
  await scene('evolution-sync')
  for (const width of [1280, 320]) {
    await start(width, width === 320 ? 650 : 800, width === 320 ? 'en' : 'zh', date(35), true)
    const before = await trace()
    await open()
    const values = await tid('evolution-path')
      .locator('option')
      .evaluateAll(items => items.map(e => e.value))
    assert.equal(values.length, 20)
    for (const id of values) {
      await theme(id)
      assert.equal(
        await find('[data-evo-event][aria-pressed=true]').getAttribute('data-evo-event'),
        await selected(),
      )
      await scene('evolution-' + id + '-' + width)
    }
    await theme('serving')
    await click('[data-evo-year="2023"]')
    assert.equal(await selected(), 'gqa')
    await button('evolution-next')
    assert.equal(await selected(), 'pagedattention')
    await theme('gpu')
    await click('[data-evo-event=h100]')
    await button('atlas-apply')
    assert.equal(await find('[data-chip=h100]').getAttribute('aria-pressed'), 'true')
    assert.equal(await trace(), before)
  }
  console.log(
    '20 technology timelines, date masking, history links, chart navigation and read-only previews passed',
  )
}

await runChecks()
