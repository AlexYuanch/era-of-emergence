# 涌现纪元 · Era of Emergence

**2017 年，一篇论文改变了世界。你有 50 万，和一次改写历史的机会。**

[**中文试玩**](https://alexyuanch.github.io/era-of-emergence/?lang=zh) · [59 秒实机演示](https://github.com/AlexYuanch/era-of-emergence/releases/download/v1.1.0/era-of-emergence-preview.mp4) · [离线单文件](https://github.com/AlexYuanch/era-of-emergence/releases/latest/download/era-of-emergence.html) · [反馈问题](https://github.com/AlexYuanch/era-of-emergence/issues/new) · [English](README.md)

[![《涌现纪元》开局，七座可交互的园区建筑，点击进入中文版](docs/screenshots/campus-zh.webp)](https://alexyuanch.github.io/era-of-emergence/?lang=zh)

2017 年 6 月，你刚毕业，读完了 [《Attention Is All You Need》](https://arxiv.org/abs/1706.03762)。第一批 GPU 已经到货。是拿来训练更强的模型，还是先接下能付房租的订单？

## [v1.1.0](https://github.com/AlexYuanch/era-of-emergence/releases/tag/v1.1.0) · 选一局开始

| 玩法 | 这一局要做什么 |
| --- | --- |
| **生涯模式** | 经营 39 个季度，从首批客户一路走向估值、科技、生态或商业胜利。 |
| **历史挑战** | 六个四季剧本，挑一个历史转折点，争取三星。 |
| **竞技模式** | 参加周赛，或导入好友回放，在同一种子下比一局。 |

**想先试四回合？** [进入游戏](https://alexyuanch.github.io/era-of-emergence/?lang=zh)，点 **跳过引导 → 历史挑战 → 注意力革命**。想熟悉经营操作，可以跟着序章完成教学。

| 模式大厅 | 历史挑战 |
| --- | --- |
| [![生涯、历史挑战和竞技模式](docs/screenshots/lobby-zh.webp)](docs/screenshots/lobby-zh.webp) | [![在算力受限的季度挑选目标](docs/screenshots/challenges-zh.webp)](docs/screenshots/challenges-zh.webp) |

游戏在浏览器本地运行，无需账号、模型密钥或独立显卡。训练、融资和证券交易均为模拟。网页版和离线版使用本地榜，支持交换回放。[自建联网榜说明](server/competition/README.md)

## 首季拿到第一批客户

新公司默认按史实季度开放研发。标准难度、种子 `20170612` 下，点**极速开局**，比较三条路线。首季试发占用实际算力，花费 9,000 元，整套操作用 3 个行动点。

| 首发 | 模型 | 首季用户 | 营收 | 季末现金 |
| --- | --- | ---: | ---: | ---: |
| 开发者接口 | 80M Dense | 463 | ¥39,207 | ¥457,333 |
| 开放社区 | 60M Dense | 1,000 | ¥15,770 | ¥458,130 |
| 企业检索 | 120M Encoder | 228 | ¥85,760 | ¥449,853 |

想自己搭一遍，先买 4 张 GTX 1080 Ti，每张配 32 GB 主机内存，花 41,952 元。研究子词词表消耗 8 个科研点，再开训「80M 验证」，语料费为 2,605 元。选择「本季试发」和开发者接口，即可复现第一行。下一季可以接行业委托。季末现金为负会破产。

| `V` 运营图 | `B` 突破实验台 |
| --- | --- |
| [![算力分配与经营预测](docs/screenshots/operations-zh.webp)](docs/screenshots/operations-zh.webp) | [![共享键值头实验和资源对照](docs/screenshots/experiment-zh.webp)](docs/screenshots/experiment-zh.webp) |

按 `7`，进入 **史实图谱 → [技术演进](docs/screenshots/evolution-zh.webp)**。沿 20 条时间线比较芯片代际、查看原文、带入训练语料。橙色勾表示本局已有记录。

15 个图形实验每季可完成一项，每项奖励 4 个科研点。24 个试点让你在训练速度、推理容量、价格和需求之间取舍。

## 对手的论文如何影响你的生意

2024 Q2，DeekSeep-V2 用 MLA 压缩 KV 缓存。游戏里，这次突破会把你的服务单价压低 12%。如果当季**已经上线的生成模型**采用了 MLA，降幅会缩小到 3%。刚刚点亮科技树上的 MLA，无法直接改变线上旧模型的架构。

| 在科技树追踪前置技术 | 在行业年表核对冲击与来源 |
| --- | --- |
| [![MLA 技术前置与研发状态](docs/screenshots/research-zh.webp)](docs/screenshots/research-zh.webp) | [![2024 年第二季度的行业消息和降价压力](docs/screenshots/timeline-zh.webp)](docs/screenshots/timeline-zh.webp) |

- 28 款加速器（15 款 GPU、7 款 TPU、3 款 NPU、3 款 Trainium），38 项技术，分为模型架构、系统工程、数据工程、微调对齐四个方向。比较 Dense、Encoder 和 MoE 时，要考虑激活参数、状态分片、语料、长上下文和实际可用吞吐。已有基座还可以做后训练或蒸馏。
- 9 家对手在各自的历史节点登场。游戏中采用 GTP、Cdelau、GML、Miki、DeekSeep 等化名。335 条带日期和来源的行业记录中有 113 条模型发布、预览或更新，最晚收录至 2026 年 12 月 18 日。
- 原始技术说明可查阅[对应论文](https://arxiv.org/abs/2405.04434)和公告。对手能力分数、用户反馈、价格冲击、股票行情和 12 月 31 日终局均为游戏推演。

## 怎样获胜

从注意力时代，经过规模时代、对话时代，进入推理时代。一个时代的 4 项目标全部完成，下一时代每季多 1 个行动点。选择方针、建设地标时要看工期与邻接加成。三条工程路线共用一个建设名额。

| 路线 | 关键条件 |
| --- | --- |
| 估值胜利 | 2026 Q4 结算后估值严格超过两家终局标杆。净资产、年化营收、技术、用户、团队和信任都会影响结果。 |
| 科技胜利 | 完成三阶段科研工程。最后一次评测要求同一个模型同时满足综合能力、推理与安全门槛。 |
| 生态胜利 | 完成三阶段开放生态工程。需要至少五个不同的开放版本、持续服务规模和高信任。 |
| 商业胜利 | 完成三阶段商业工程。需要上市、持续盈利并保住足够的创始人股权。 |

达成任一条路线即可获胜，同一局可以解锁多种结局。即使工程提前竣工，也要保持现金非负直至 2026 Q4。只活到最后、未达到胜利门槛也有独立结局。终局进入**回合回顾**，选择关键季度就能从该季开头重新尝试。

标准模式以选定的公开融资和 IPO 发行价为参照。市场挑战切换至更高的市场标杆，并改变薪资、科研积累与客户要求。日期、汇率及估值口径见[资本市场与胜负口径](docs/finance.md)。

## 操作与存档

有存档时自动续玩。园区右上角的方格返回大厅，声波图标控制音效。右上角可切换中英文，动画遵循系统的「减少动态效果」设置。

- 点击建筑或标签进入面板，拖动平移，双指、滚轮或加减号缩放，双击空地复位。
- `1` 到 `9` 依次打开算力、科技树、训练、产品、总部、资本、年表、胜利、报表。
- `0` 数据中心，`V` 运营图，`B` 技术试点与实验，`E` 评测，`M` 委托，`L` 地图图层。
- `Enter` 查看待处理决策或季度结算，`Esc` 关闭面板，`?` 打开指南，支持全屏的浏览器可按 `F`。
- 本季内可以撤销。**设置与存档**提供自动存档、三个手动槽位和上次对局备份。存档只保存在当前浏览器。清理网站数据、跨设备或切换到离线版前，请导出 JSON 文件。

遇到问题时，欢迎[告诉我们](https://github.com/AlexYuanch/era-of-emergence/issues/new)你用的浏览器、模式、季度和出错前的操作，无需公开存档。

## 本地运行

使用 Node.js 22.12 以上版本和 npm。项目采用 TypeScript、React、Canvas 和 Vite。

```sh
npm ci
npm run dev
```

构建静态页面、生成包含全部资源的离线文件，然后在本地预览。

```sh
npm run build
npm run standalone
npm run preview
```

双击 `dist/era-of-emergence.html` 即可离线游玩。查阅外部论文和公告时需要联网。

### 验证

```sh
npm test
npm run balance
npm run stress
npx playwright install chromium
npm run build
npm run smoke
npm run test:expansion
node scripts/onboarding.mjs
npm run standalone
GAME_URL="file://$PWD/dist/era-of-emergence.html" node --import tsx scripts/competition/smoke.mjs
```

`LAB_SWEEP=1 npm test` 会加跑硬件与配方组合测试。浏览器测试会检查真实点击、首局开局、切换语言、连续 39 季、胜负结算、存档与回放。设置 `GAME_URL` 可检验现有部署。`npm run test:expansion` 支持通过 `GAME_BROWSER` 选择 chromium、webkit 或 firefox，详见[跨浏览器复核](docs/simulation.md#reproduce-a-game)。

[实验室手册](docs/lab.md) · [行业年表与技术冲击](docs/history.md) · [资本市场与胜负口径](docs/finance.md) · [规则与开发说明（英文）](docs/simulation.md) · [第三方许可声明](public/THIRD_PARTY_NOTICES.txt)
