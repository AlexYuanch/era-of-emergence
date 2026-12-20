/** End-to-end checks use the real controls and exported action format. Build first. */
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { run } from './playbook.ts'
import { newSession } from '../src/game/save.ts'
import { finance } from '../src/game/business.ts'
import { victories } from '../src/game/ages.ts'
import { setLocale } from '../src/i18n/index.ts'

const shots = process.env.SHOTS === '1'
const output = 'output/playwright/smoke'
await mkdir(output, { recursive: true })
setLocale('en')
let server
let base = process.env.GAME_URL
if (!base) {
  await readFile('dist/index.html')
  const { preview } = await import('vite')
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
}
const browser = await chromium.launch({ headless: true })
let page
const errors = []
function observe(p) {
  p.setDefaultTimeout(8000)
  p.on('pageerror', err => errors.push(err.message))
  p.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  p.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' · ' + r.url())
  })
}
const newPage = async (width = 1440, height = 900) => {
  page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    locale: 'zh-CN',
  })
  observe(page)
  // Returning career. scripts/onboarding.mjs covers the first visit and the skip path.
  await page.addInitScript(() => localStorage.setItem('eoe:mode-seen', '1'))
  await page.goto(base, { waitUntil: 'networkidle', timeout: 45000 })
  await page.waitForFunction(() => typeof window.render_game_to_text === 'function')
  await page.evaluate(() => document.fonts.ready)
  // An opaque background alone must not count as a rendered campus.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.campus canvas')
    if (!canvas?.width || !canvas.height) return false
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let ink = 0
    for (let i = 0; i < pixels.length; i += 80) if (pixels[i] < 155 && pixels[i + 1] < 155) ink++
    return ink > 80
  })
}
const $ = selector => page.locator(selector).first()
const click = selector => $(selector).click()
const tid = id => click('[data-testid="' + id + '"]')
const district = id => click('[data-district="' + id + '"]')
const nav = id => click('[data-nav="' + id + '"]')
const tab = n => click('.subnav button:nth-child(' + n + ')')
async function close() {
  if (await $('dialog[open]').count()) await click('.modal-head button:last-child')
  await $('dialog[open]').waitFor({ state: 'hidden' })
}
const state = async () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
const check = async expected => {
  await page.waitForFunction(values => {
    const s = JSON.parse(window.render_game_to_text())
    return Object.keys(values).every(k => JSON.stringify(s[k]) === JSON.stringify(values[k]))
  }, expected)
}
async function layout(name) {
  const report = await page.evaluate(() => {
    const selectors = [
      '.hud',
      '.dock',
      'dialog',
      '.modal-body',
      '.workspace',
      '.subnav',
      '.eoe-fin-root',
      '.eoe-rd-details',
    ]
    const over = [...document.querySelectorAll(selectors.join(','))]
      .filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
      .map(n => [n.className, n.scrollWidth, n.clientWidth])
    const b = document.body
    if (b.scrollWidth > innerWidth + 1) over.push(['body', b.scrollWidth, innerWidth])
    const root = document.querySelector('dialog') ?? b
    const mixed =
      document.documentElement.lang === 'en'
        ? root.innerText.replaceAll('中文', '').match(/[\u3400-\u9fff]+/g)
        : null
    return { over, mixed, invalid: /\b(?:NaN|undefined|Infinity)\b/.test(root.innerText) }
  })
  if (report.over.length || report.invalid || report.mixed) errors.push(name + ' · ' + JSON.stringify(report))
  if (shots) {
    await $('.notice').waitFor({ state: 'hidden' })
    await page.mouse.move(4, 4)
    await page.screenshot({ path: join(output, name + '.png') })
  }
}
async function load(trace) {
  await close()
  await tid('settings')
  await $('input[type=file]').setInputFiles({
    name: 'game.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(trace)),
  })
  await tid('confirm-load')
}
function fixture(strategy, expert = false, site = 0) {
  const seed = 20170612
  const { game, actions } = run(strategy, seed, expert, site)
  return { game, trace: { ...newSession('FirstChord', seed, expert).trace, actions } }
}
async function endTurn() {
  await tid('end-turn')
  await tid('confirm-next')
}
async function noOverflowAtStart() {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      () => document.querySelector('.campus canvas').width === document.querySelector('.campus').clientWidth,
    )
    await page.waitForTimeout(80)
    const overlaps = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('[data-district]')].map(b => b.getBoundingClientRect())
      return boxes.some(
        (a, i) =>
          a.left < 0 ||
          a.right > innerWidth ||
          boxes.slice(0, i).some(b => b.x < a.right && b.right > a.x && b.y < a.bottom && b.bottom > a.y),
      )
    })
    assert.equal(overlaps, false, 'map labels at ' + width)
    if ([390, 1440].includes(width)) await layout('campus-' + width)
  }
}
async function opening() {
  await newPage()
  await check({
    turn: 1,
    date: '2017 Q2',
    cash: 500000,
    language: 'en',
    company: 'FirstChord',
    panel: 'campus',
  })
  await noOverflowAtStart()
  await tid('language')
  await check({ language: 'zh', company: '初弦智能' })
  await layout('campus-zh')
  await page.reload({ waitUntil: 'networkidle' })
  await check({ language: 'zh' })
  await tid('language')
  await check({ language: 'en' })
  await page.keyboard.press('?')
  await layout('guide')
  await page.keyboard.press('Escape')
  await check({ panel: 'campus' })
  await page.keyboard.press('f')
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.waitForFunction(() => Boolean(document.fullscreenElement))
    await page.keyboard.press('f')
    await page.waitForFunction(() => !document.fullscreenElement)
  }
  const x = (await state()).districts[0].x
  await page.mouse.move(650, 380)
  await page.mouse.down()
  await page.mouse.move(750, 398, { steps: 5 })
  await page.mouse.up()
  assert.ok((await state()).districts[0].x > x + 70)
  await click('.map-tools button:first-child')
  assert.ok(Number(await $('.campus').getAttribute('data-zoom')) > 1)
  await click('.map-tools button:nth-child(3)')
  assert.equal((await state()).districts[0].x, x)
  await page.keyboard.press('1')
  await check({ panel: 'fleet' })
  const count = $('[data-testid=fleet-count]')
  await count.fill('0')
  assert.equal(await $('[data-testid=buy-fleet]').isDisabled(), true)
  await count.fill('4')
  await layout('compute')
  await tid('buy-fleet')
  await check({ cash: 458048, ap: 2 })
  await close()
  await click('.undo')
  await check({ ap: 3, cash: 500000 })
  await district('fleet')
  await tid('buy-fleet')
  await close()
  await nav('research')
  await click('[data-tech=bpe]')
  await layout('research')
  await click('.eoe-rd-action button')
  await check({ tech: ['bpe'], ap: 1 })
  await close()
  await district('train')
  const params = $('[data-testid=params]')
  assert.ok(await params.evaluate(n => n.validity.valid))
  await params.fill('70')
  assert.ok(await $('[data-testid=start-training]').isDisabled())
  await params.fill('0.08')
  await layout('training')
  await tid('start-training')
  await check({ ap: 0, cash: 455443 })
  await close()
  await tid('language')
  await check({ language: 'zh', cash: 455443, ap: 0 })
  await nav('report')
  await layout('report-zh')
  await close()
  await tid('language')
  const projected = (await state()).forecast.cashEnd
  await endTurn()
  await check({ cash: projected, turn: 2, panel: 'decision' })
  await layout('briefing')
  await click('[data-choice="0"]')
  await tid('launch-product')
  await layout('launch')
  await tid('deploy')
  await check({ live: 'FC-01', ap: 1 })
  await close()
  await district('capital')
  await layout('equity')
  await $('.eoe-fin-confirm input').check()
  await click('.eoe-fin-submit')
  await check({ ap: 0 })
  const raised = await state()
  assert.ok(raised.founder < 1 && raised.cash > projected)
  await click('.eoe-fin-nav button:nth-child(2)')
  const amount = $('.eoe-fin-ticket input')
  await amount.fill('5000')
  await click('.eoe-fin-submit')
  await check({ debt: 5000, cash: raised.cash + 5000 })
  await click('.eoe-fin-switch button:nth-child(2)')
  await amount.fill('5000')
  await click('.eoe-fin-submit')
  await check({ debt: 0, cash: raised.cash })
  await click('.eoe-fin-nav button:nth-child(3)')
  await amount.fill('10')
  await layout('stocks')
  await click('.eoe-fin-submit')
  const bought = await state()
  assert.equal(
    Object.values(bought.stocks).reduce((a, b) => a + b, 0),
    10,
  )
  await click('.eoe-fin-switch button:nth-child(2)')
  await amount.fill('10')
  await click('.eoe-fin-submit')
  const sold = await state()
  assert.ok(sold.cash < raised.cash && sold.cash > bought.cash)
  await close()
  await tid('settings')
  await click('.save-row button:first-child')
  const have = page.waitForEvent('download')
  await tid('export')
  const exported = JSON.parse(await readFile(await (await have).path(), 'utf8'))
  assert.equal(exported.format, 'eoe-1')
  assert.equal(exported.actions.at(-1).order.type, 'sell')
  await tab(2)
  await click('.option-strip button:nth-child(2)')
  await click('.modal-body .btn.primary')
  await tid('confirm-load')
  await check({ turn: 1, cash: 500000 })
  await tid('settings')
  await click('.save-row button:nth-child(2)')
  await tid('confirm-load')
  await check({ turn: 2, live: 'FC-01', cash: sold.cash })
  await page.reload({ waitUntil: 'networkidle' })
  await check({ turn: 2, cash: sold.cash })
  await nav('news')
  await tab(3)
  await $('.spoilers input').check()
  await $('input[type=search]').fill('DeekSeep')
  await page
    .getByText(/DeekSeep/)
    .first()
    .waitFor()
  await layout('archive')
  await close()
  await endTurn()
  await tid('dismiss-report')
  await district('staff')
  await $('[data-testid=team]').fill('2')
  await click('.commit button')
  await check({ team: 2 })
  await click('.option-strip button:nth-child(2)')
  await check({ focus: 'systems' })
  await close()
  await endTurn()
  await check({turn:4,historical:true})
  await click('[data-choice="2"]')
  await tid('dismiss-report')
  await nav('research')
  await click('[data-tech=finetune]')
  await click('.eoe-rd-action button')
  await close()
  await district('train')
  await tab(2)
  await layout('post-training')
  await tid('start-tune')
  await close()
  await endTurn()
  await check({ turn: 5 })
  assert.equal((await state()).models.length, 2)
  console.log(
    'Opening, hardware, technology, training, deployment, funding, debt, trading, post-training, replay and language OK',
  )
}

async function conclusions() {
  for (const kind of ['value', 'science', 'commerce', 'ecosystem', 'idle', 'stale']) {
    const challenge = kind === 'ecosystem'
    const { game, trace } = fixture(kind, challenge)
    trace.actions.pop()
    await load(trace)
    await check({ turn: game.turn + 1, mode: 'playing' })
    await endTurn()
    const value = finance(game).value
    await check({
      panel: 'ending',
      mode: game.status,
      value,
      cash: game.cash,
      victories: victories(game, value),
    })
    if (kind === 'science') {
      await click('[data-ending=science]')
      await layout('science-victory')
      await tab(2)
      await $('.timeline-slider').focus()
      await page.keyboard.press('ArrowLeft')
      assert.equal(await $('.timeline-slider').inputValue(), '37')
      await layout('recap')
      await tid('branch')
      await tid('confirm-branch')
      await check({ panel: 'campus', turn: 38, mode: 'playing', cash: game.ledger[36].cash })
      await layout('lab-campus')
      await district('science')
      await $(
        'button[data-testid=start-science],.modal-race .plot-options,.modal-race .summary .hint',
      ).waitFor()
      await close()
    }
    console.log('Settled · ' + kind + ' · ' + game.status + ' · ' + value)
  }
}
async function storageFallback() {
  await page.close()
  await newPage(1024, 768)
  await page.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'eoe:v1:auto') throw new DOMException('Storage quota', 'QuotaExceededError')
      return write.call(this, key, value)
    }
  })
  await district('fleet')
  await tid('buy-fleet')
  await check({ ap: 2, cash: 458048 })
  await $('.notice.failed').waitFor()
  assert.match(await $('.notice.failed').innerText(), /Autosave failed/)
  await close()
  await tid('settings')
  assert.match(await $('dialog').innerText(), /Export JSON before leaving/)
  const [file] = await Promise.all([page.waitForEvent('download'), tid('export')])
  const trace = JSON.parse(await readFile(await file.path(), 'utf8'))
  assert.equal(trace.actions.length, 1)
  assert.equal(trace.actions[0].type, 'fleet')
  await page.reload({ waitUntil: 'networkidle' })
  await check({ cash: 500000 })
  await load(trace)
  await check({ ap: 2, cash: 458048 })
  await page.reload({ waitUntil: 'networkidle' })
  await check({ ap: 2, cash: 458048 })
  console.log('Storage denied, export, import and autosave recovery OK')
}
async function pinch() {
  const session = await page.context().newCDPSession(page)
  const rect = await $('.campus canvas').boundingBox()
  const y = Math.round(rect.y + rect.height * 0.39)
  const touch = (type, space = 0) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: space
        ? [
            { x: 195 - space, y, id: 1 },
            { x: 195 + space, y, id: 2 },
          ]
        : [],
    })
  await touch('touchStart', 34)
  await touch('touchMove', 55)
  await touch('touchEnd')
  await session.detach()
  await page.waitForFunction(() => Number(document.querySelector('.campus').dataset.zoom) > 1.25)
  await check({ panel: 'campus', turn: 1, ap: 3 })
  await click('.map-tools button:nth-child(3)')
  assert.equal(await $('.campus').getAttribute('data-zoom'), '1.00')
}
async function mobile() {
  await page.close()
  await newPage(390, 844)
  await pinch()
  const panels = ['fleet', 'train', 'staff', 'product', 'research', 'capital', 'news']
  for (const name of panels) {
    await district(name)
    await check({ panel: name })
    await layout('mobile-' + name)
    await close()
  }
  const { trace } = fixture('science')
  const i = trace.actions.findIndex(a => a.type === 'project')
  await load({ ...trace, actions: trace.actions.slice(0, i) })
  await nav('race')
  await tab(2)
  await click('[data-site="1"]')
  await layout('mobile-plot')
  await tid('start-science')
  assert.equal((await state()).sites.science, 1)
  await close()
  await district('science')
  await check({ panel: 'race' })
  await close()
  for (const lang of ['en', 'zh']) {
    if ((await state()).language !== lang) await tid('language')
    const { trace: full } = fixture('ecosystem', false, 1)
    await load(full)
    await check({ mode: 'won' })
    await layout('mobile-result-' + lang)
    await close()
    await layout('mobile-built-' + lang)
    for (const name of [
      'fleet',
      'train',
      'product',
      'research',
      'capital',
      'news',
      'race',
      'report',
      'center',
      'missions',
      'settings',
    ]) {
      const keys=['fleet','research','train','product','staff','capital','news']
      if (keys.includes(name)) await page.keyboard.press(String(keys.indexOf(name)+1))
      if (name === 'center') await page.keyboard.press('0')
      if (name === 'missions') await page.keyboard.press('m')
      if (name === 'settings') await tid('settings')
      if (name === 'race' || name === 'report') await nav(name)
      await check({ panel: name })
      await layout('mobile-late-' + lang + '-' + name)
      if (
        name === 'race' ||
        name === 'product' ||
        name === 'settings' ||
        name === 'capital' ||
        name === 'news'
      ) {
        for (const n of [2, 3]) {
          if (name === 'capital') await click('.eoe-fin-nav button:nth-child(' + n + ')')
          else await tab(n)
          await layout('mobile-late-' + lang + '-' + name + n)
        }
      }
      await close()
    }
  }
  console.log('Mobile panels, plot selection and bilingual late game OK')
}
async function playThrough() {
  await page.close()
  await newPage(1280, 800)
  await district('fleet')
  await tid('buy-fleet')
  await close()
  await nav('research')
  await click('[data-tech=bpe]')
  await click('.eoe-rd-action button')
  await close()
  await district('train')
  await tid('start-training')
  await close()
  for (let turn = 1; turn <= 39; turn++) {
    const before = await state()
    assert.equal(before.turn, turn)
    await endTurn()
    if (turn === 39) break
    await check({ turn: turn + 1, panel: 'decision' })
    if (await $('[data-charter]').count()) await click('[data-charter=community]')
    if (await $('[data-choice]').count()) await click('[data-choice]:enabled:last-of-type')
    if (turn === 1) {
      await tid('launch-product')
      await tid('deploy')
      await close()
    } else {
      await tid('dismiss-report')
    }
  }
  await check({ turn: 39, mode: 'survived' })
  console.log('39 consecutive turns via real browser clicks · reached the end without a victory')
}

try {
  await opening()
  await conclusions()
  await storageFallback()
  await mobile()
  await playThrough()
  assert.deepEqual(errors, [])
  console.log('Smoke OK · ' + base)
} catch (err) {
  if (page && !page.isClosed()) {
    await page.screenshot({ path: join(output, 'failure.png') }).catch(() => {})
    console.error(
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(-680),
    )
  }
  console.error(errors)
  throw err
} finally {
  await browser.close()
  if (server) await server.close()
}
