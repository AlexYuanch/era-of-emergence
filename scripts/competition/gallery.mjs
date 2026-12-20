// Build an offline viewer from actual Playwright screenshots. Ignore debugging captures.
import { access, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve('output/competition')
const groups = [
  [
    '模式与历史',
    [
      ['lobby-zh-1440', '模式大厅', '切换生涯、历史挑战和竞技模式。'],
      ['pass-zh-1440', '超越对手', '沿时间轴回到首次超越的季度，查看当时的差距。'],
      ['radar-zh-1440', '能力雷达', '各维度显示可比较企业中的相对位次。'],
      ['valuation-zh-1440', '估值依据', '按季度读取估值记录，区分资料、推算和游戏模拟。'],
      ['scenarios-zh-1440', '六个历史剧本', '每局四季，载入真实经营指令形成的起点。'],
      ['planning-zh-1440', '首季训练', '快捷操作和原经营面板共用行动点、现金与研发资源。'],
    ],
  ],
  [
    '影子对战',
    [
      ['arena-zh-1440', '好友回放', '导入对局后按原种子、难度及研发规则发起挑战。'],
      ['elite-zh-1440', '固定对手', '选择常规的 Vector 或争取四种结局的 Zenith。'],
      ['duel-zh-1440', '双方对照', '比赛中只展开双方都已结算的季度。'],
      ['race-zh-1440', '领先距离', '两条发展曲线可以切换指标，查看优势变化。'],
      ['season-zh-1440', '第 39 季', '浏览器实际打完一场完整的 Zenith 对局。'],
      ['commands-zh-1440', '逐步回放', '逐条对照双方的行动、支出与季度事件。'],
      ['score-detail-zh-1440', '计分明细', '查看七项经营分、结局或星级奖励。'],
      ['branch-zh-1440', '重新挑战', '从选定季度的季初继续，保留原对局。'],
    ],
  ],
  [
    '剧本结算',
    [
      ['finish-zh-1440', '2017 · 注意力革命', '完成 350M 参数、7B 词元的预训练。'],
      ['clear-scale-zh-1280', '2020 · 参数竞赛', '用有限预算训练千亿参数模型。'],
      ['clear-chat-zh-1280', '2022 · 对话革命', '发布经过监督微调的模型，服务千万用户。'],
      ['clear-embargo-zh-1280', '2023 · 算力封锁', '把训练迁移到 NPU，发布前沿模型。'],
      ['clear-open-zh-1280', '2024 · 开源战争', '向社区开放三款新模型。'],
      ['clear-reason-zh-1280', '2025 · 推理革命', '同时满足推理能力、训练预算与服务成本要求。'],
    ],
  ],
  [
    '战绩与收藏',
    [
      ['trophies-zh-1440', '成就殿堂', '查看阶段目标、进度和首次解锁时间。'],
      ['archive-zh-1440', '战绩簿', '查看个人对局和好友回放。'],
      ['ranking-zh-1440', '本机排行榜', '各个剧本和难度分开排名。'],
      ['weekly-zh-1440', '本周规则', 'UTC 周一轮换规则与统一种子。'],
      ['weekly-result-zh-1280', '周赛三星', '按真实经营结果与额外目标评星。'],
      ['weekly-medal-zh-1280', '纪念章', '每个参赛周保留自己的最高星级。'],
      ['http-test-zh', '联网验分 · 隔离测试', '临时本机服务登记的匿名测试记录。正式本机数据库初始为空。'],
      ['offline-warning-zh-1440', '联网中断', '实测请求失败后仍可返回本地榜。'],
    ],
  ],
  [
    '手机与双语',
    [
      ['modes-zh-320', '窄屏大厅', '320 像素宽。'],
      ['lobby-en-390', '模式大厅', '英文手机界面。'],
      ['scenarios-en-390', '剧本目标', '在手机上查看赛季与硬件限制。'],
      ['pass-en-390', '历史排名', '逐季回看八项竞争指标。'],
      ['duel-en-390', '手机对战', '对战进度与经营入口。'],
      ['commands-en-390', '操作回放', '拖动进度查看双方当季行动。'],
      ['trophies-en-390', '收藏', '徽章和成就详情。'],
      ['http-test-en', '联机测试', '另一浏览器读取同一条匿名测试回放。'],
    ],
  ],
]
const rows = groups.flatMap(([, items]) => items)
for (const [name] of rows) await access(resolve(root, 'screens', name + '.png'))
await access(resolve(root, 'era-of-emergence.html'))
const num = i => String(i + 1).padStart(2, '0')
const sections = groups
  .map(
    ([name, items], i) => `
<section id="s${i}"><h2><span>${num(i)}</span>${name}</h2><div class="${i === groups.length - 1 ? 'mobile' : 'desktop'}">
${items
  .map(row => {
    const [file, title, text] = row
    return `<figure><a data-index="${rows.indexOf(row)}" href="screens/${file}.png"><img loading="lazy" alt="${title}" src="screens/${file}.png"></a>
  <figcaption><b>${title}</b>${text}</figcaption></figure>`
  })
  .join('')}
</div></section>`,
  )
  .join('')
await writeFile(
  resolve(root, 'gallery.html'),
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>涌现纪元 · 竞技实机截图</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 5% 70px;max-width:1500px;font:15px/1.65 system-ui,"PingFang SC",sans-serif;background:#f6f7f4;color:#212520}a,button{color:inherit;text-decoration:none;cursor:pointer}button{font:inherit;border:0;background:transparent}
header,nav,footer{display:flex;align-items:center;gap:14px;flex-wrap:wrap}header{padding:38px 0 25px;justify-content:space-between}h1{margin:0;font-size:clamp(31px,4.2vw,60px);letter-spacing:-.05em;line-height:1.36}span{color:#d04719}header p{margin:5px 0 0;color:#505750}.play{background:#222620;color:white;padding:12px 20px;border-radius:10px}.play:hover{background:#cc4316}nav{position:sticky;top:0;padding:14px 0;background:#f6f7f4f5;border-block:1px solid #dfe1da;gap:8px 24px;z-index:1}nav a:hover{color:#bd3811}
section{scroll-margin-top:90px}h2{display:flex;gap:12px;align-items:baseline;margin:36px 0 17px;font-size:23px}h2 span{font:16px ui-monospace,monospace}section>div{display:grid;grid-template-columns:repeat(2, minmax(0,1fr));gap:27px 24px}.mobile{grid-template-columns:repeat(4,minmax(0,1fr))}figure{margin:0}figure a{display:block;background:white;border-radius:10px;overflow:hidden;box-shadow:0 2px 12px #171a140a}figure a:hover{box-shadow:0 0 0 2px #f05829}figure img{display:block;aspect-ratio:1.6;width:100%;object-fit:contain}.mobile img{aspect-ratio:390/844}figcaption{padding:12px 1px 0;font-size:14px;color:#656962}figcaption b{display:block;color:#1f221f;font-size:17px}
dialog{margin:auto;border:0;background:#191c19;color:white;width:fit-content;max-width:100vw;padding:8px;max-height:100dvh;border-radius:10px}dialog::backdrop{background:#0c0c0be8}dialog img{display:block;max-width:calc(100vw - 16px);max-height:calc(100dvh - 119px);margin:auto;object-fit:contain}footer{justify-content:center;gap:6px;padding:8px 4px 1px}footer button,footer a{padding:6px 9px;min-height:40px}footer a:hover,footer button:hover{color:#ff7549}footer output{font-size:14px}body:has(dialog[open]){overflow:hidden}
@media(max-width:700px){.desktop{grid-template-columns:100%}.mobile{grid-template-columns:repeat(2,minmax(0,1fr))}section>div{gap:21px 14px}nav{font-size:13px;gap:4px 14px}header{padding-top:25px}footer output{text-align:center;flex-basis:100%}}
</style>
<header><div><h1>涌现纪元<span>.</span> 竞技实机截图</h1><p>${rows.length} 张浏览器实测画面，点击放大。联网画面来自隔离测试，历史榜含游戏模拟数据。</p></div><a class="play" href="era-of-emergence.html">打开离线游戏 ↗</a></header>
<nav>${groups.map(([title], i) => '<a href="#s' + i + '">' + title + '</a>').join('')}</nav>
<main>${sections}</main>
<dialog aria-label="截图大图"><img alt=""><footer><output aria-live="polite"></output><button id="prev">← 上一张</button><button id="next">下一张 →</button><a target="_blank" rel="noopener">原图</a><button id="close">关闭</button></footer></dialog>
<script>
const viewer = document.querySelector('dialog')
const links = [...document.querySelectorAll('figure a')]
let index = 0
function show(i) {
  index = (i + links.length) % links.length
  const link = links[index]
  const image = viewer.querySelector('img')
  image.src = viewer.querySelector('a').href = link.href
  image.alt = link.firstElementChild.alt
  viewer.querySelector('output').textContent = (index + 1) + ' / ' + links.length + '　' + image.alt
  if (!viewer.open) viewer.showModal()
}
links.forEach((link, i) => link.onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  show(i)
})
document.getElementById('prev').onclick = () => show(index - 1)
document.getElementById('next').onclick = () => show(index + 1)
document.getElementById('close').onclick = () => viewer.close()
viewer.onkeydown = event => {
  if (event.key === 'ArrowRight') show(index + 1)
  if (event.key === 'ArrowLeft') show(index - 1)
}
</script></html>`,
)
console.log('Offline gallery:', rows.length, 'verified captures')
