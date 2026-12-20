# 行业年表与技术冲击

[年表数据](../src/history/index.ts)覆盖 **2017 Q2 至 2026 Q4 的 39 个季度**。收录 335 条可追溯记录。资料核对至 2026 年 12 月 20 日，最晚一条是 [12 月 18 日发布的实时视频模型](https://deploymentsafety.openai.com/gpt-live-1-2)。年末结算由游戏推演，未填入后续日期的新闻或收盘价。

经营界面使用化名。史实图谱、下文和资料链接保留原名，便于查证。年表选取影响研发或经营的节点，未穷尽所有快照、预览版、地区和渠道的上线记录。

**按 `7`，进入「史实图谱」。** 横轴是年份，纵轴是 11 类事件。颜色越深，当年记录越多。默认只显示当前季度以前和当季的记录。勾选剧透可以查未来资料，未来的设备、训练配方和实验仍有时间限制。

| 领域 | 图谱条目 | 可尝试的操作 |
| --- | ---: | --- |
| 模型、研究 | 113、97 | 对照论文，开展技术试点，记录图形实验 |
| GPU、TPU、NPU、Trainium | 16、11、7、3 | 区分亮相与可用季度，直接查看已开放芯片报价 |
| 数据中心、训练数据 | 17、16 | 扩建存储、配置语料、对照核查量 |
| 伦理隐私、司法案件、产业政策 | 19、6、30 | 盲评、检查过往决策与授权记录 |

图谱按[单一主分类](../src/history/atlas.ts)计数。原有 163 条事件参与市场结算。[基础设施与治理](../src/history/industry.ts)和[研究与产品](../src/history/advances.ts)补充了 172 个节点，供实验、技术试点、硬件与语料开放、委托和决策使用。它们不会给同一季叠加第二轮统一涨跌。

[A11 神经网络引擎](https://www.apple.com/newsroom/2017/09/the-future-is-here-iphone-x/)、[搭载麒麟 970 的 Mate 10](https://www.huawei.com/en/news/2017/10/HUAWEI-Mate10-Mate10Pro) 和 [Edge TPU](https://cloud.google.com/blog/products/gcp/unlocking-data-analytics-and-machine-learning-for-more-businesses) 属于设备和边缘计算节点。图谱将它们与可采购的训练硬件分开。端侧预处理与 [Inferentia 推理分流](https://aws.amazon.com/blogs/aws/amazon-ec2-update-inf1-instances-with-aws-inferentia-chips-for-high-performance-cost-effective-inferencing/) 在游戏里作为服务试点体验。

### 从一篇论文追到本局部署

切换到**技术演进**，从[20 条主题时间线](../src/history/paths.ts)中选一条。227 条不同的原始记录按日期排列，部分事件同时属于多个主题。时间线表示公开先后，研究的前置要求以科技树为准。

[![GPU 代际与本局采用记录](screenshots/evolution-zh.webp)](screenshots/evolution-zh.webp)

- 选择「注意力与长上下文」，点年份柱跳到该年首条记录。选择 GQA 可操作分组实验，也可以直接查看对应研发。
- 选择 GPU、TPU、NPU 或 Trainium，比较已开放设备的内存、带宽。条形长度按当前主题最大值归一化。事件日期取公开时间，卡片另列游戏采购季度。点开未来剧透只能预览。
- 橙色勾代表[本局记录](../src/game/footprints.ts)。实际完成实验、采用试点、配置设备、训练版本、完成研发或作出改编议题决策后显示。重放、分支或撤销会重建记录，无额外分数。

## 1. 哪些事件改变本季经营

日期、发布方、技术路线与公告信息来自公开资料。每条短讯中的决策提示是游戏作者的解读。影响领域、强度、模拟的能力和市场份额均为游戏参数，厂商报告的技术收益不会原样转成游戏倍率。

[市场规则](../src/game/world.ts)把事件分为能力竞赛、降价压力、开放生态、市场扩张、供货紧张、合规要求、投资热潮和人才争夺。同季同一领域只结算强度最高的一条，同级取最早公开的事件。不同领域可以同时生效。

以 2024 Q2 为例，5 月 6 日的 [DeepSeek-V2](https://github.com/deepseek-ai/DeepSeek-V2) 与 6 月 24 日的 [Mooncake 论文](https://arxiv.org/abs/2407.00079) 都属于三级效率冲击。该季只结算前者。若当前上线模型已使用 MLA，服务单价受到的冲击从 12% 缩小到 3%。仅研究出 MLA 时，仍需训练并上线采用该架构的模型。同期的 [GPT-4o](https://openai.com/index/hello-gpt-4o/) 属于市场扩张，可同时拉动需求。

在「本季动态」中点击一项经营影响，可以直接展开决定该项数值的事件。若相应课题的条件、科研点和行动点都已满足，部分事件会显示带成本的研究按钮。研发、训练和发布分别结算。除首季的园区试发外，新训练最早在季末完成，下一季才能上线。若手中已有采用 MLA 的生成模型，当季切换到它即可降低本季的价格冲击。研究相关技术本身不会撤销能力门槛或市场需求变化。

## 2. 都在优化注意力，节省的是什么

| 年份与来源 | 实际机制 | 经营上应观察的量 |
| --- | --- | --- |
| 2019 [MQA](https://arxiv.org/abs/1911.02150) 与 2023 [GQA](https://arxiv.org/abs/2305.13245) | 让全部或同组查询头共享键和值，减少每个位置的 KV 头数 | 单请求的缓存体积、解码带宽和质量变化 |
| 2022 [FlashAttention](https://arxiv.org/abs/2205.14135) | 分块计算精确注意力，减少片上存储与显存之间的搬运 | 训练及预填充耗时、临时显存 |
| 2023 [PagedAttention](https://vllm.ai/blog/2023-06-20-vllm) | 按块分配 KV 空间，减少碎片，并允许多个序列共享缓存块 | 高并发下的显存利用率和可容纳请求数 |
| 2024 [MLA](https://arxiv.org/abs/2405.04434) | 联合压缩键和值，缓存低维表示及位置相关信息 | 长序列 KV 容量。论文中的 93.3% 降幅以 DeepSeek 67B 为基线 |
| 2024 [Mooncake](https://arxiv.org/abs/2407.00079) | 分离预填充与解码集群，利用主机内存和 SSD 分层保存 KV | 首字延迟、缓存命中率、跨机传输时间 |
| 2025 [MoBA](https://arxiv.org/abs/2502.13189) 与 [DSA](https://api-docs.deepseek.com/news/news250929/) | 改变每次查询实际读取的关注范围，减少长上下文计算 | 长文吞吐和遗漏关键证据的概率 |
| 2024 [硬盘上下文缓存](https://api-docs.deepseek.com/news/news0802/) 与 2026 [提示缓存控制](https://openai.com/index/better-prompt-caching-for-gpt-6/) | 在请求间复用匹配前缀的计算结果 | 命中和未命中输入各自的数量与单价 |

一个容易混淆的例子是 [ChatGLM2-6B 的发布说明](https://github.com/zai-org/ChatGLM2-6B)沿用 Multi-Query Attention 的名称，而[实际配置](https://huggingface.co/zai-org/chatglm2-6b/blob/main/config.json)中 32 个查询头共享 2 组 KV。按相同层数、头维、长度和精度粗算，KV 元素数为每个查询头独立保存 KV 时的 2/32。实际部署还要容纳权重、工作区与碎片。游戏中的固定比例和示例见[训练与推理规则](lab.md)。

## 3. 五条主线如何定时间

模型通常以厂商首次公开、研究预览或指定平台上线为节点。论文取 arXiv 首次提交日，法规使用事件标题对应的公布日、生效日或开始适用日。相同模型的技术报告、权重上架、产品发布和 API 开放可能相隔几天或几个月。

| 游戏系列 | 实际出处和容易混淆的日期 |
| --- | --- |
| GTP | 从 [2018-06-11 首代预训练](https://openai.com/index/language-unsupervised/) 到 [2023-03-01 聊天接口公告](https://community.openai.com/t/introducing-chatgpt-and-whisper-apis/80485)。GPT-6 Astra 的[系统卡](https://deploymentsafety.openai.com/gpt-6-astra)标注 9 月 3 日，年表采用[产品更新记录](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)的 2026-09-08。2026-11-17 与 12-11 的更新可查[模型发布记录](https://help.openai.com/en/articles/9624314-model-release-notes)。 |
| GML | [2021 年 GLM 预训练论文](https://arxiv.org/abs/2103.10360)署名清华和智源，作为技术前史。2022-08-04 的 GLM-130B 可查[同期项目介绍转引](https://languagelog.ldc.upenn.edu/nll/?p=57750)。[项目日志](https://github.com/zai-org/GLM-130B#news)记有 2023-03-14 和 06-25 两代 ChatGLM，[第三代模型卡记录](https://huggingface.co/zai-org/chatglm3-6b/commits/main/README.md)始于 10-27。[GLM-5 模型卡](https://huggingface.co/zai-org/GLM-5/commits/main/README.md)在 2 月 11 日已有提交，国内平台日期按[智谱发布日志](https://docs.bigmodel.cn/cn/update/new-releases#2026-02-12)记为 2026-02-12。 |
| Miki | 最早两条采用当时的媒体报道，区分 [2023-10-09 的 20 万汉字](https://www.thepaper.cn/newsDetail_forward_24882071)和 [2024-03-18 的 200 万汉字内测](https://www.thepaper.cn/newsDetail_forward_26796077)。汉字和 token 不能直接等量换算。K1.5 至 K3.1 Pro 的日期按[团队研究博客年表](https://www.kimi.com/en/blog/)。K1.5 于 2025-01-20 公布，[预印本](https://arxiv.org/abs/2501.12599)在 1 月 22 日提交。 |
| Cdelau | [Claude 2](https://www.anthropic.com/news/claude-2)于 2023-07-11 发布。Claude 3.5 Sonnet 按[开发平台更新](https://platform.claude.com/docs/en/release-notes/overview#june-20-2024)和 [AWS 上线记录](https://aws.amazon.com/about-aws/whats-new/2024/06/anthropic-claude-3-5-sonnet-model-bedrock/)采用 2024-06-20，[厂商新闻页](https://www.anthropic.com/news/claude-3-5-sonnet)显示 6 月 21 日。后续版本可交叉核对[厂商模型栏目](https://www.anthropic.com/news/models)。 |
| DeekSeep | [2023-11-29 通用 67B 发布报道](https://www.cls.cn/detail/1530991)早于 [2024 年 1 月技术报告](https://arxiv.org/abs/2401.02954)。V2 按[代码仓库日志](https://github.com/deepseek-ai/DeepSeek-V2)记为 2024-05-06，[论文](https://arxiv.org/abs/2405.04434)晚一天。V3 与 R1 分别按[服务更新日志](https://api-docs.deepseek.com/updates/)记为 2024-12-26 和 2025-01-20，[V3](https://arxiv.org/abs/2412.19437)和 [R1](https://arxiv.org/abs/2501.12948)的技术报告分别晚一日、两日。 |

## 4. 为什么早年榜单上的厂商较少

榜单以本年表收录的公开事件为准，表示玩家当时可见的竞争对手。上榜时间和企业成立日期可以不同。2017 Q2 开局包括 Transformer 研究团队与 [2015 年就已成立的 OpenAI](https://openai.com/index/introducing-openai/)。后者以非营利研究机构出现，直到 2018 Q2 才出现首代 GPT。Google 条目也归集 DeepMind 与 Google Brain 的进展。Facebook AI 的早期记录保留当时的化名，[2021 年 10 月 28 日改名公告](https://about.fb.com/news/2021/10/facebook-company-is-now-meta/)所在季度起，竞争榜改用新名称。

2021 Q1 的 GLM 论文可从学术档案查阅。智谱从 2022 Q3 联合发布 GLM-130B 起进入竞争榜，届时可以从厂商轨迹回看论文。阿里与 Mistral 在 2023 Q3 上榜，月之暗面与 DeepSeek 在 2023 Q4 上榜。每家显示当季已公开的一条代表路线，完整记录保留同时期的其他发布。公司能力、估值爬坡和超前自研的时间均由游戏规则控制。估值参照、融资口径与二级市场价格见[资本市场说明](finance.md)。

展开新闻后可通过「查看厂商轨迹」定位到同一条历史记录。「历史档案」默认仅查到当前季度，勾选剧透选项才展示后续事件。检索支持化名、原名、技术和日期，忽略大小写与常见型号分隔符，例如 `DeekSeep V2` 和 `deekseep-v2`。中英文使用相同的记录 ID、日期、冲击强度和结算逻辑。

## 5. 从公开记录到经营选择

[15 个实验](../src/game/experiments.ts)按研究或产品公开季度开放。点击「动手实验」可操作简化图示，例如[因果掩码](https://arxiv.org/abs/1706.03762)、[状态分片](https://arxiv.org/abs/1910.02054)、[注意力分块](https://arxiv.org/abs/2205.14135)、[KV 分页](https://vllm.ai/blog/2023-06-20-vllm)和[条件记忆](https://arxiv.org/abs/2601.07372)。题目用教学样例，只检查当前解法。通过实验会获得科研点，正式研究仍需在科技树完成。

[24 个试点](../src/game/trials.ts)改变实际经营预测，同一时间只能启用一个。更换硬件、模型或渠道导致条件不符时，试点暂停。例如[FlashAttention-3](https://arxiv.org/abs/2407.08691)研究了 Hopper 上的优化。游戏用 H100、H200 与后续指定型号模拟设备门槛，不把论文跑分作为玩家收益。

[决策分支](../src/game/responsibility.ts)取材于公开事件，出场公司和玩家的应对结果为虚构。[意大利数据保护机构公告](https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9870847)对应反馈数据的选择。[作家协会公告](https://authorsguild.org/news/ag-and-authors-file-class-action-suit-against-openai/)和[报社诉状](https://www.courthousenews.com/wp-content/uploads/2023/12/new-york-times-microsoft-open-ai-complaint.pdf)记载起诉与指控。游戏中的保全、听证、费用和调解均不代表真实案件进展。[Kadrey 裁定](https://law.justia.com/cases/federal/district-courts/california/candce/3%3A2023cv03417/415175/598/)应结合该案证据理解。[Bartz 和解](https://www.anthropiccopyrightsettlement.com/)与[欧盟通用人工智能义务](https://digital-strategy.ec.europa.eu/en/factpages/general-purpose-ai-obligations-under-ai-act)分别提供和解与监管背景。

「核查量」取所有已发布版本中的最高值。保留台账、独立测试、清洗和审计能降低核查工作量。审计只覆盖当时已存在的版本。听证界面的 35 点门槛仅决定模拟费用，不判断授权有效性或侵权责任。

## 6. 如何复核

在项目根目录安装依赖后，运行以下命令可离线检查日期、季度覆盖、来源格式、五家主要厂商的代次与关键缓存技术。

```sh
npx tsx --test src/history/history.test.ts tests/world.test.ts tests/expansion.test.ts tests/experiments.test.ts
```

自动测试不访问互联网。公开链接指向外站，后续可能迁移或更新。新增事件时要先确认公告与报告各自的日期，保留稳定的事件 ID，再核对同季同类冲击的优先级。
