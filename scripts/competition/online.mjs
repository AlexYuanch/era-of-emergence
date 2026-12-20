// Two isolated browsers connect to a short-lived, in-memory HTTP server. No real saves.
import { chromium } from 'playwright'
import { once } from 'node:events'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { competitionServer } from '../../server/competition/service.ts'
import { official } from '../../src/competition/seasons.ts'
import { officialRun } from '../../src/competition/replay.ts'
const url = process.env.GAME_URL || 'http://127.0.0.1:5186/'
const output = process.env.ARENA_OUT || 'output/competition/screens'
await mkdir(output, { recursive: true })
const server = competitionServer({ origins: [new URL(url).origin] })
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const local = 'http://127.0.0.1:' + server.address().port
const b = await chromium.launch()
const errors = [],
  calls = []
try {
  for (const [lang, w] of [
    ['zh', 1440],
    ['en', 390],
  ]) {
    const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } })
    p.setDefaultTimeout(6000)
    p.on('pageerror', e => errors.push(e.message))
    p.on('console', m => m.type() === 'error' && errors.push(m.text()))
    await p.route('http://127.0.0.1:8787/v1/**', async route => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      calls.push([path, req.method()])
      if (path === '/v1/runs' && req.method() === 'POST') {
        assert(!/TestSecret|NovaPrivate/.test(req.postData()))
        assert.equal(req.postDataJSON().trace.company, 'Player')
      }
      await route.continue({ url: req.url().replace('http://127.0.0.1:8787', local) })
    })
    await p.addInitScript(
      ({ lang, trace }) => {
        localStorage.setItem('eoe:locale', lang)
        localStorage.setItem('eoe:sfx', '0')
        localStorage.setItem('eoe:v1:auto', JSON.stringify(trace))
      },
      {
        lang,
        trace: {
          ...official,
          company: 'TestSecret',
          actions: [{ type: 'rename', name: 'NovaPrivate' }, ...official.actions],
        },
      },
    )
    await p.goto(url)
    const click = id => p.getByTestId('eo-' + id).click()
    await p.locator('.modal-ending .modal-head button').last().click()
    await p.getByTestId('mode-lobby').click()
    await click('board')
    const posted = () => calls.filter(([path, method]) => path === '/v1/runs' && method === 'POST').length
    assert.equal(await p.locator('.eo-leader').count(), 1)
    if (lang === 'zh') assert.equal(calls.length, 0)
    await click('online')
    await p.getByTestId('eo-submit').waitFor()
    if (lang === 'zh') {
      assert.equal(await p.locator('.eo-leader').count(), 0)
      await click('submit')
      assert.equal(posted(), 0)
      await click('publish')
      await p.locator('.eo-leader').waitFor()
      assert.equal(posted(), 1)
      assert.equal(
        (await p.locator('.eo-leader strong').innerText()).replace(/,/g, ''),
        String(officialRun().score),
      )
      await click('submit')
      await click('publish')
      await p.getByText('服务端已有相同对局').waitFor()
      await p.locator('.eo-leader').waitFor()
      assert.equal(await p.locator('.eo-leader').count(), 1)
    }
    await p.waitForTimeout(650)
    await p.screenshot({ path: output + '/http-test-' + lang + '.png' })
    await p.locator('.eo-leader .eo-icon').first().click()
    await p.locator('.eo-match').waitFor()
    assert((await p.locator('.eo-match .eo-kicker').innerText()).includes('P-'))
    assert.equal(await p.locator('.eo-stats').count(), 0)
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'Two browsers passed. Explicit publish, anonymity, duplicate, reload, remote ghost and hidden future verified.',
    calls,
  )
} finally {
  await b.close()
  server.close()
}
