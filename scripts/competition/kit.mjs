// Publish only the explicit local sample set and validate a clean extraction without HTTP.
import './gallery.mjs'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'

const out = resolve('output/competition')
const stage = await mkdtemp(resolve(out, 'kit-check-'))
const name = 'era-competition-kit.zip'
const file = p => resolve(out, p)
const replay = [
  ...(await readFile(file('evidence.md'), 'utf8')).matchAll(/\[JSON\]\((replays\/[A-Za-z0-9-]+\.json)\)/g),
].map(m => m[1])
const shots = [
  ...(await readFile(file('gallery.html'), 'utf8')).matchAll(/src="(screens\/[a-z0-9-]+\.png)"/g),
].map(m => m[1])
assert.equal(new Set(replay).size, 14)
assert.equal(new Set(shots).size, 36)
const files = ['era-of-emergence.html', 'gallery.html', 'evidence.md', 'START.md', ...replay, ...shots]
const browser = await chromium.launch()
const errors = []
try {
  await writeFile(
    file('START.md'),
    `# 涌现纪元 · 离线试玩

用桌面浏览器打开 [游戏](./era-of-emergence.html)。Android、iOS 如果只显示预览，请用支持本地网页脚本的浏览器或使用本机网页版本。第一次可跳过序章进入大厅。从园区顶部的方格图标可随时返回大厅。

## 1. 建议试玩路线

1. 大厅 → 历史挑战 → 2017 注意力革命。依次配置算力、研发和训练，推进季度后发布。四季结束时可以核对主目标与两个额外目标。
2. 大厅 → 竞技模式 → 选择 JSON → 选择 replays/attention.json → 挑战。双方使用相同条件。比赛只显示已共同结算的季度。想先练习时，在历史战绩里选择这份好友回放，定位某一季后重新挑战。
3. 想观察长期竞争，导入 replays/Zenith.json，返回历史战绩，打开该回放中的巨头对照。拖动时间轴，选择估值或推理能力，切换趋势和雷达。
4. 大厅 → 竞技模式 → 每周挑战。统一种子每周一按 UTC 切换。随附六份周赛样本覆盖不同规则，文件日期是该场适用的周一。过期样本仍可离线练习。

## 2. 回放与存档

- [回放清单、得分与估值来源](./evidence.md) 和 [36 张实机画面](./gallery.html) 可在本地查看。所有样本由测试策略生成。联网截图展示回环地址上的隔离测试数据。
- 本机的生涯自动存档和竞技进度分别保存。直接打开文件时，浏览器可能限制存储，移动或重命名文件也可能改变存储范围。继续游戏请用同一浏览器、同一地址。
- 保留未完成对局请导出私有备份。它包含对手记录。好友挑战请导出本方回放，分享前检查公司和模型名称。载入一个新对局会先询问是否替换当前竞技进度。
- 这份单文件用于离线试玩，无需登录，不自动投稿。需要联网验分时请从配置好的 HTTP 或 HTTPS 页面进入。估值与能力榜含模拟项，查看“指标与来源”了解口径。

## 3. English

Open [era-of-emergence.html](./era-of-emergence.html) in a browser and choose English. Skip the prologue to enter the lobby. The grid icon reopens it from the campus. Try Historical challenges or use the arena's Choose JSON button to import any file in replays/. Private backups contain the opposing run. Keep those files private. Use the same browser and path when resuming. The offline build needs no network or account.
`,
  )
  const zip = resolve(stage, name)
  execFileSync('zip', ['-q', '-X', zip, ...files], { cwd: out })
  execFileSync('unzip', ['-tq', zip])
  execFileSync('unzip', ['-q', zip, '-d', stage])
  for (const path of files) assert.deepEqual(await readFile(file(path)), await readFile(resolve(stage, path)))
  for (const width of [1392, 360]) {
    const context = await browser.newContext({
      offline: true,
      viewport: { width, height: 896 },
      locale: 'zh-CN',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await page.goto(pathToFileURL(resolve(stage, 'gallery.html')).href)
    const images = page.locator('figure img')
    assert.equal(await images.count(), shots.length)
    await images.evaluateAll(items =>
      Promise.all(
        items.map(img => {
          img.loading = 'eager'
          return img.decode()
        }),
      ),
    )
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: file('gallery-' + width + '.png') })
    await page.locator('figure a').first().click()
    await page.keyboard.press('ArrowLeft')
    assert((await page.locator('dialog output').innerText()).startsWith('36 / 36'))
    await page.getByRole('button', { name: /下一张/ }).click()
    assert((await page.locator('dialog output').innerText()).startsWith('1 / 36'))
    await page.keyboard.press('Escape')
    await page.locator('dialog').waitFor({ state: 'hidden' })
    await page.locator('.play').click()
    await page.getByTestId('intro-skip').click()
    await page.getByTestId('eo-arena').click()
    const filesToLoad = width > 500 ? replay : ['replays/Zenith.json']
    for (const [index, path] of filesToLoad.entries()) {
      await page.getByTestId('eo-import').setInputFiles(resolve(stage, path))
      await page.waitForFunction(count => {
        const key = Object.keys(localStorage).find(k => k.startsWith('eoe:competition:eoe-arena-'))
        return key && JSON.parse(localStorage.getItem(key)).items.length === count
      }, index + 1)
    }
    await page.getByTestId('eo-friend').click()
    await page.locator('.eo-match').waitFor()
    if (width < 500) assert.equal(await page.locator('.eo-match').getAttribute('data-turn'), '0')
    await context.close()
    console.log(
      'Offline browser',
      width,
      'loaded',
      filesToLoad.length,
      'replay(s), verified gallery, started duel',
    )
  }
  assert.deepEqual(errors, [])
  await rename(zip, file(name))
  console.log(name, files.length, 'files matched originals, zero remote requests')
  if (process.argv.includes('--preview')) {
    const preview = file('static/showcase')
    for (const dir of ['screens', 'replays']) await mkdir(resolve(preview, dir), { recursive: true })
    // Copy only the tested files. Never serve logs, browser state or the database.
    for (const path of files) await copyFile(resolve(stage, path), resolve(preview, path))
    await copyFile(file(name), resolve(preview, name))
    console.log('Prepared static/showcase/gallery.html and the verified ZIP')
  }
} finally {
  await browser.close()
  await rm(stage, { recursive: true, force: true })
}
