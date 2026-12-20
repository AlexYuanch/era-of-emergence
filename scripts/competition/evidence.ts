// Reproducible example exports, all computed with the game's public commands.
// No browser session, player archive or HTTP endpoint is accessed here.
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { setLocale } from '../../src/i18n'
import { chapters, seasonInfo, week, RULES, startSeason } from '../../src/competition/seasons'
import { challenger, officialRun, type Run } from '../../src/competition/replay'
import { when, comma } from '../../src/game/format'
import { solve } from '../../tests/competition/routes'
import { historical } from '../../src/competition/history'
import { USD_CNY } from '../../src/finance'
setLocale('zh')
const dir = 'output/competition'
await mkdir(dir + '/replays', { recursive: true })
const evidence: string[] = [
  '# 竞技验收回放',
  '',
  '规则 ' +
    RULES +
    '。以下样本全由可重复的测试策略运行生成，表内金额与人数来自游戏结算。没有写入浏览器存档或联网榜单。',
  '',
  '进入大厅 → 竞技模式 → 选择 JSON，载入此页的回放。点击“挑战”可在相同条件下开新局。要先查看操作，返回大厅 → 历史战绩 → 好友 → 回放。比赛中仅显示已结算季度。',
  '',
  '## 六个历史剧本',
  '',
  '| 剧本与来源 | 时间窗 | 起始现金（元） | 样本操作数 | 星数 | 末季用户 | 训练支出（元） | 综合分 | 回放 |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
]
async function save(r: Run, filename: string) {
  const path = 'replays/' + filename + '.json'
  await writeFile(dir + '/' + path, JSON.stringify(r.entry) + '\n')
  const restored = challenger(await readFile(dir + '/' + path, 'utf8'))
  assert.equal(restored.score, r.score)
  assert.deepEqual(restored.session.game, r.session.game)
  return '[JSON](' + path + ')'
}
for (const id of chapters) {
  const r = solve(id)
  assert.equal(r.stars, 3)
  const f = r.frames.at(-1)!
  const opening = startSeason(id, 'Nova').game
  const link = await save(r, id)
  const s = seasonInfo(id)
  evidence.push(
    '| [' +
      s.title +
      '](' +
      s.url +
      ') | ' +
      when(r.start) +
      ' – ' +
      when(r.end) +
      ' | ' +
      comma(opening.cash) +
      ' | ' +
      r.frames.slice(r.start).reduce((n, q) => n + q.steps.length, 0) +
      ' | ' +
      r.stars +
      ' | ' +
      comma(f.users) +
      ' | ' +
      comma(f.rd) +
      ' | ' +
      comma(r.score) +
      ' | ' +
      link +
      ' |',
  )
}
evidence.push(
  '',
  '每局四季，起始资源由 Vector 的合法前置操作重放产生。操作数包含每季结算，排除前置季度。可用快捷指令和完整经营面板自由组合。浏览器实测路线与此处的引擎参考解可能不同。',
  '',
  '## 两个固定对手',
  '',
  '| 对手 | 季数 | 操作数 | 终局胜利数 | 综合分 | 回放 |',
  '| --- | ---: | ---: | ---: | ---: | --- |',
)
for (const name of ['Vector', 'Zenith'] as const) {
  const r = officialRun(name)
  evidence.push(
    '| ' +
      name +
      ' | ' +
      r.frames.length +
      ' | ' +
      r.entry.trace.actions.length +
      ' | ' +
      r.frames.at(-1)!.victories +
      ' | ' +
      comma(r.score) +
      ' | ' +
      (await save(r, name)) +
      ' |',
  )
}
evidence.push(
  '',
  '## 周赛轮换测试',
  '',
  '以下 UTC 日期用于固定时间回归。每个周赛只在对应 UTC 周接受服务端投稿。',
  '',
  '| 周一 | 规则 | 种子 | 星数 | 综合分 | 回放 |',
  '| --- | --- | ---: | ---: | ---: | --- |',
)
for (let i = 0; i < 6; i++) {
  const k = week(new Date(Date.UTC(2026, 11, 14 + i * 7)))
  const r = solve(k)
  assert.equal(r.stars, 3)
  evidence.push(
    '| ' +
      k.slice(5) +
      ' | ' +
      seasonInfo(k).restriction +
      ' | ' +
      r.entry.trace.seed +
      ' | ' +
      r.stars +
      ' | ' +
      comma(r.score) +
      ' | ' +
      (await save(r, k)) +
      ' |',
  )
}
evidence.push(
  '',
  '## 估值证据',
  '',
  '游戏中的估值统一用 1 美元兑 ' +
    USD_CNY +
    ' 元换算。表内为源数据单位，保留游戏引擎使用的精度至多六位小数。仅在有资料的季度更新，后续季度沿用最近记录。非标杆公司沿用模拟竞争规模，新增公司缺失估值时留空。游戏假名不影响引文中的实体。',
  '',
  '| 公司 | 日期 | 十亿美元 | 依据 | 适用范围 | 节点来源 |',
  '| --- | --- | ---: | --- | --- | --- |',
)
const published = new Set<string>()
for (const expert of [false, true])
  for (let t = 0; t < 39; t++) {
    for (const row of historical(t, expert)) {
      const m = row.mark
      if (!m || published.has(m.date + row.key)) continue
      published.add(m.date + row.key)
      const kind = {
        official: '公司披露',
        estimate: '推算',
        reported: '报道或数据库记录',
        simulated: '游戏模拟',
      }[m.kind]
      const scope = expert ? '专家' : t === 38 ? '普通' : '共用'
      assert.equal(row.values.value, Math.round(m.usdBillions * 1e9 * USD_CNY))
      evidence.push(
        '| ' +
          row.key +
          ' | ' +
          m.date +
          ' | ' +
          Number(m.usdBillions.toFixed(6)) +
          ' | ' +
          kind +
          ' | ' +
          scope +
          ' | [' +
          m.title +
          '](' +
          m.url +
          ') |',
      )
    }
  }
evidence.push(
  '',
  '2017 年的竞争规模为游戏初始情景，链接提供组织背景。数据库估值、区间中点、持股反推与按股本计算的估值均按其方法标注。按股本估值时假设超额配售权全部行使，股数依据[招股书](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm)。',
  '',
  '## 历史事件与模拟指标',
  '',
  '主榜九个对手沿用生涯中的登场门槛与历史事件。补充参与者按可追溯技术节点加入，分别为[百度 ERNIE](https://arxiv.org/abs/1904.09223)、[微软 ZeRO](https://arxiv.org/abs/1910.02054) 与 [xAI Grok](https://x.ai/news/grok)。这些日期用于确定竞技登场，不能据此推断公司创立时间。',
  '',
  '模型能力、推理、芯片、用户、推理成本和前沿差均为游戏指标。开放发布数按现有年表中的开放标签统计，无法保证覆盖所有历史发布。可在历史巨头页面选公司并展开技术节点查看原始出处。',
  '',
)
await writeFile(dir + '/evidence.md', evidence.join('\n'))
console.log(14, 'legal replay files checked,', published.size, 'benchmark marks reconciled')
