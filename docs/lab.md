# 实验室手册

**先检查单卡显存，再估算工期，最后检查上线后的服务容量。** 买卡前可以做一个对照实验。让同一份 7B、140B 词元、16K 上下文的 Dense 配方在 8 张 80 GB A100 上训练。仅用数据并行，单卡连约 112 GB 的模型状态都放不下。改成模型分片后，未优化的注意力矩阵仍会把单卡需求推至约 202 GB。再用 FlashAttention，估算降至约 25.3 GB，此时才轮到工期成为瓶颈。

实验室使用确定性近似模型。相同的硬件、团队、技术和配方会返回相同的结果。厂商规格和论文解释机制，购物价格、普及季度、解锁顺序、产能和评分服务于游戏平衡。下文所有案例均为模拟器输出，不能直接用作采购报价、云预算或真实评测报告。

## 1. 第一台工作站

以 2017 Q2 的基础报价为例。家里给的 50 万元需要同时支撑设备、数据、工资和后续运营。买一张 GTX 1080 Ti，搭配 16 GB 主机内存，一次性支出 9,944 元。保持创始人独自开发，无已研究技术，选择以下参数。

| 项目 | 设置或估算 |
| --- | --- |
| 训练计划 | Dense，0.08B 总参，1.6B 网页词元，512 上下文，数据并行 |
| 容量检查 | 单卡约 2.46 GB 显存，每卡至少 10 GB 主机内存 |
| 计算 | 约 8.06 × 10¹⁷ FLOPs，有效算力 2.88 TFLOP/s，独占约 3.24 天 |
| 费用 | 数据 2,960 元，训练期间电费约 36 元。闲置、推理、员工等开销另计 |
| 模拟评估 | 综合 14.0，推理 10.6，代码 11.6，安全 25.6 |
| 上线 | 平均活跃上下文 256，约 5,708 词元/秒，独占一季约 319.6 亿词元 |

这里的 0.08B 指 8,000 万参数。工期按 90 天一季计算，训练开始时只需要购买一次数据。若把训练配额设为 50%，任务只会实际占用本季集群时间的约 3.6%，留给推理约 96.4%。预览里的整季容量只表示硬件供给，实际用户数和收入还取决于定价、渠道、产品能力与竞品冲击。

## 2. 加速器、主机内存与成本

下表按游戏中的可采购季度排序。季度可以晚于发布会，反映游戏中的供应时滞。显存和带宽按十进制 GB 标示，互联取单卡双向峰值近似，功耗按所选版本的设计功耗。表中的 TFLOP/s 取稠密峰值，消费卡的半精度 Tensor Core 选择 FP32 累加口径。点击型号可查原始资料。

| GPU | 首季 | 显存 GB | 带宽 GB/s | 计算精度 | TFLOP/s | 互联 GB/s | 功耗 W |
| --- | --- | ---: | ---: | --- | ---: | ---: | ---: |
| [GTX 1080 Ti](https://www.nvidia.com/content/nvidiaGDC/zz/en_ZZ/geforce/products/10series/geforce-gtx-1080-ti.html) | 2017 Q2 | 11 | 484 | FP32 | 11.3 | 32 | 250 |
| [Tesla P100 SXM2](https://www.nvidia.com/en-in/data-center/tesla-p100/) | 2017 Q2 | 16 | 732 | FP16 | 21.2 | 160 | 300 |
| [Tesla V100 SXM2](https://images.nvidia.com/content/technologies/volta/pdf/tesla-volta-v100-datasheet-letter-fnl-web.pdf) | 2017 Q4 | 16 | 900 | FP16 | 125 | 300 | 300 |
| [RTX 2080 Ti 参考版](https://developer.nvidia.com/blog/nvidia-turing-architecture-in-depth/) | 2018 Q3 | 11 | 616 | FP16 | 53.8 | 100 | 250 |
| [RTX 3090](https://www.nvidia.com/content/PDF/nvidia-ampere-ga-102-gpu-architecture-whitepaper-v2.pdf#page=44) | 2020 Q3 | 24 | 936 | BF16 | 71 | 112.5 | 350 |
| [A100 SXM4](https://www.nvidia.com/en-us/data-center/a100/) | 2020 Q4 | 80 | 2,039 | BF16 | 312 | 600 | 400 |
| [RTX 4090](https://images.nvidia.com/aem-dam/Solutions/geforce/ada/nvidia-ada-gpu-architecture.pdf#page=30) | 2022 Q4 | 24 | 1,008 | BF16 | 165.2 | 64 | 450 |
| [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) | 2023 Q1 | 80 | 3,350 | BF16 | 989.5 | 900 | 700 |
| [H200 SXM](https://www.nvidia.com/en-us/data-center/h200/) | 2024 Q2 | 141 | 4,800 | BF16 | 989.5 | 900 | 700 |
| [B200 SXM](https://images.nvidia.com/aem-dam/Solutions/documents/HGX-B200-PCF-Summary.pdf) | 2025 Q1 | 180 | 8,000 | BF16 | 2,250 | 1,800 | 1,000 |
| [B300 SXM，HGX 配置](https://resources.nvidia.com/en-us-gpu-resources/blackwell-ultra-datasheet) | 2025 Q4 | 270 | 7,700 | BF16 | 2,250 | 1,800 | 1,100 |

H100 和 H200 的稀疏 BF16 标称值为 1,979 TFLOP/s，游戏取一半。[HGX B200 和 B300](https://www.nvidia.com/en-us/data-center/hgx/) 的 36 PFLOP/s 是含稀疏加速的 8 卡整板值，需要再除以 8。B300 采用 HGX 资料中每 GPU 的可用容量，区别于 GB300 NVL72 规格。RTX 2080 Ti 和 3090 超过两卡时，游戏按 PCIe 互联计算。大集群另计跨节点代价。

### 其他平台与扩展型号

以下为模拟器参数。链接指向所选公开节点，可能是发布会、论文、云服务开放或规格公告。游戏开放时间考虑供应滞后。显存、组数和精度用来计算游戏内容量与速度。不同厂商的峰值不能直接换算成任务吞吐，部分规格使用工程估算。昇腾 910B 取昇腾云的公开节点，910C 取超节点研究。两者均不推断首次出货日。

| 芯片与资料 | 平台 | 公开节点 | 游戏开放 | 方式与组数 | 每颗容量 | 精度与 TFLOP/s |
| --- | --- | --- | --- | --- | ---: | ---: |
| [TPU v2](https://cloud.google.com/blog/products/gcp/cloud-tpu-machine-learning-accelerators-now-available-in-beta) | TPU | 2018-02-12 | 2018 Q1 | 仅云租 × 4 | 16 GB | BF16 · 45 |
| [TPU v3](https://docs.cloud.google.com/tpu/docs/release-notes) | TPU | 2018-10-10 | 2018 Q4 | 仅云租 × 4 | 32 GB | BF16 · 123 |
| [Ascend 910](https://www.mindspore.cn/news/en/172) | NPU | 2019-08-23 | 2019 Q3 | 购买或云租 | 32 GB | FP16 · 256 |
| [TPU v4](https://cloud.google.com/blog/products/compute/google-unveils-worlds-largest-publicly-available-ml-cluster) | TPU | 2022-05-11 | 2022 Q2 | 仅云租 × 4 | 32 GB | BF16 · 275 |
| [Trainium](https://aws.amazon.com/about-aws/whats-new/2022/10/ec2-trn1-instances-high-performance-cost-effective-deep-learning-training/) | Trn | 2022-10-10 | 2022 Q4 | 仅云租 × 16 | 32 GB | BF16 · 190 |
| [Ascend 910B](https://www.huawei.com/cn/news/2023/9/ascend-aicloud-service) | NPU | 2023-09-21 | 2023 Q3 | 购买或云租 | 64 GB | BF16 · 320 |
| [MI300X](https://www.amd.com/en/products/accelerators/instinct/mi300/mi300x.html) | GPU | 2023-12-06 | 2023 Q4 | 购买或云租 | 192 GB | BF16 · 1300 |
| [TPU v5e](https://cloud.google.com/blog/products/compute/announcing-cloud-tpu-v5e-in-ga) | TPU | 2023-11-08 | 2023 Q4 | 仅云租 × 1 | 16 GB | BF16 · 197 |
| [TPU v5p](https://cloud.google.com/blog/products/compute/whats-new-with-google-clouds-ai-hypercomputer-architecture) | TPU | 2024-04-09 | 2024 Q2 | 仅云租 × 4 | 95 GB | BF16 · 459 |
| [TPU v6e](https://cloud.google.com/blog/products/compute/trillium-tpu-is-ga) | TPU | 2024-12-11 | 2024 Q4 | 仅云租 × 1 | 32 GB | BF16 · 918 |
| [Trainium2](https://aws.amazon.com/about-aws/whats-new/2024/12/amazon-ec2-trn2-instances-available/) | Trn | 2024-12-03 | 2024 Q4 | 仅云租 × 16 | 96 GB | BF16 · 667 |
| [RTX 5090](https://www.nvidia.com/en-us/geforce/news/rtx-5090-5080-out-now/) | GPU | 2025-01-30 | 2025 Q1 | 购买或云租 | 32 GB | BF16 · 209.5 |
| [Ascend 910C](https://arxiv.org/abs/2506.12708) | NPU | 2025-06-15 | 2025 Q2 | 购买或云租 | 128 GB | BF16 · 780 |
| [MI355X](https://www.amd.com/en/products/accelerators/instinct/mi350/mi355x.html) | GPU | 2025-06-12 | 2025 Q3 | 购买或云租 | 288 GB | BF16 · 2500 |
| [Trainium3](https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-ec2-trn3-ultraservers/) | Trn | 2025-12-02 | 2025 Q4 | 仅云租 × 16 | 144 GB | BF16 · 671 |
| [TPU 7x](https://docs.cloud.google.com/tpu/docs/release-notes) | TPU | 2026-03-31 | 2026 Q1 | 仅云租 × 4 | 192 GB | BF16 · 2307 |
| [Rubin](https://blogs.nvidia.com/blog/aws-vera-rubin-general-availability-amazon-ec2-agentic-physical-ai/) | GPU | 2026-12-01 | 2026 Q4 | 仅云租 × 8 | 288 GB | BF16 · 4000 |

同一集群使用同一型号。直接跨平台更换会产生一次性适配费，基础 8,000 元，每颗新设备另收 750 元，最多按 4,096 颗计费。TPU 的稠密和专家模型采用不同的利用率，NPU 可通过通信重叠研究提高利用率。它们都是平衡参数。每期价格可以从图谱直接进入算力中心查看。

**主机内存**按每颗芯片的配额计算。它承担数据缓存、分片周转和部分条件记忆。主存不够会阻止任务，刚好够用时读取数据仍可能拖慢训练。增加主机内存无法消除显存超限。**显存**容纳模型状态、激活、运行时工作区和推理时的缓存，分片方式直接影响每卡需求。

设备报价以[设备目录](../src/lab/catalog.ts)中的价格为基础，采购价含主机、机房设备摊入额，每 GB 主存加 34 元。每过一季，价格乘 0.975，降至首季的 45% 后停止。云价以每卡每小时报价加每 GB 主存 0.003 元计算，逐季乘 0.98，最低 50%。云租按整季 2,160 小时结算，已经含电费。自有设备按单卡 GPU 功耗 × 1.35 加上 40 W 基础开销和每 GB 内存 0.18 W，再按 PUE 1.35、电价每度 0.9 元计算，空闲功耗按满载的 24% 估计。游戏内供货事件和经营加成另计。

### 机房、存储与语料

按 `0` 可扩建[设施](../src/game/facility.ts)。本地功率上限按 8 kW、180 kW、6 MW、150 MW 分级，PUE 依次为 1.35、1.26、1.17、1.09。超出部分按基础电费的 1.23 倍计算，并按超额比例损失最多 15% 互联速度。云租含能耗，不占本地供电。机房与存储一起升级只需 1 个行动点，费用为档位差价。接通[调度线路](../src/game/routing.ts)可使训练和推理在当季加速 12%。

存储分为 2 TB 本地磁盘、16 TB NVMe 缓存、256 TB 并行文件系统和 8 PB 分层存储。工作集按每十亿训练词元 4 GB、每十亿参数 16 GB 估算，归档另计每十亿参数 2 GB。超额每 GB 每季租金 1.8 元，按外部存储比例损失最多 28% 供数速度。`V` 运营图能查看本季工作集和训练、推理各自占用。

[训练数据](../src/lab/data.ts)包括通用网页、精选、合成三种配方，以及签约授权库、[C4](https://arxiv.org/abs/1910.10683)、[The Pile](https://arxiv.org/abs/2101.00027)、[RefinedWeb](https://arxiv.org/abs/2306.01116)、[FineWeb](https://arxiv.org/abs/2406.17557) 和 [Common Pile](https://arxiv.org/abs/2506.05209)。费用、能力、安全与核查量由游戏设定。现实使用需单独核对具体材料和条款。

## 3. 从配方到工期

三条路线的关键取舍如下。

| 路线 | 适用场景 | 主要约束 |
| --- | --- | --- |
| Encoder | 双向理解、向量检索、分类。掩码、下游微调和多语种采样收益高 | 没有逐词解码 KV，服务吞吐高。生成式推理和代码能力较弱 |
| Dense | 通用生成和代码模型。适合用较少的卡验证配方 | 每个词元激活全部参数，扩模直接增加计算成本 |
| MoE | 算力紧张但显存充裕的大规模训练 | 默认激活总参的 30%，细粒度专家降到 16%。须容纳全部专家，并承担路由通信和低数据覆盖风险 |

### 3.1 计算量

设激活参数个数为 N，训练词元数为 T。两者都使用实际数量，界面中以 B 输入的数需要乘十亿。[Kaplan 等人](https://arxiv.org/pdf/2001.08361#page=7)给出训练每词元约 6N 的近似。模拟器在 6NT 主项外叠加注意力、路由和重计算开销。用层数 L、宽度 D 近似满足 N ≈ 12LD²，注意力另计 12LDS × T，其中 S 是有效序列长度。因果掩码路线按一半注意力工作量估计，超过 4K 的部分可通过稀疏注意力进一步缩短有效跨度。

用训练 FLOPs 除以整组有效 FLOP/s 就得到秒数。有效吞吐会受到工程团队人数、精度、数据缓存、并行方式、互联速度、专家路由和小模型占用不足等因素影响。FP8 研究只对目录中兼容的设备生效，按型号估算峰值提升，并计入缩放与转换开销。游戏把分块注意力等算法抽象为可移植优化，未模拟每个 GPU 的驱动、编译器和特定内核版本。

### 3.2 单卡显存

[ZeRO 论文](https://arxiv.org/pdf/1910.02054#page=8)中的混合精度 Adam 示例需要约 16 字节/参数，包含参数、梯度、主权重以及优化器状态。预训练时按总参估算这一项。另参考[激活重计算分析](https://arxiv.org/pdf/2205.05198#page=7)估算单条微批的激活，标准半精度采用 L × (34SD + 5HS²) 字节，H 是注意力头数。FlashAttention 避免物化完整注意力矩阵。显存吃紧且已经研究重计算时，模拟器尝试将激活降至原值的 35%，代价是训练计算量增加 23%。

- 数据并行会在各卡复制模型状态。加卡能处理更多样本，单卡显存要求基本不变。
- 模型分片在最多 8 张卡之间分摊模型与激活。流水线并行把上限提高到 64 张。
- ZeRO 在整个组中分摊模型状态。游戏同时假定至多 8 路的激活分片，并计入通信、工作区和主机缓存开销。

### 3.3 数据与评估

[Chinchilla](https://arxiv.org/pdf/2203.15556#page=2)的 70B 参数和 1.4T 词元对应约 20 个词元/参数。这里把 20 当作方便比较的参考点。小模型可以继续增加训练词元换取部署效率，MoE 还要检查每个专家能看到多少数据。没有对所有模型一概适用的最优比值。

游戏按每十亿词元收取网页 1,850 元、精选 16,800 元或合成混合 8,600 元的处理成本。子词词表和近似去重可降低成本，合成数据需要过程验证器减轻错误传播。基础能力按模型有效规模与数据规模的调和平均值取对数，再加上技术、数据和上下文收益，超过 88 分后逐步饱和。推理、代码和安全分开计算。例如，偏好优化可以提升安全，代码语料可显著改变编程能力。所有加分均为游戏平衡参数，不能解释为某个公开榜单的实测分数。

### 3.4 后训练

[后训练](../src/game/post.ts)用已完成的版本作为基座，新建一个保留父版本编号的模型。参数量、语料类型、原始训练词元数和上下文沿用基座。可以改并行策略、使用已经解锁的系统优化，并追加一组基座尚未采用的对齐或推理技术。改变注意力架构仍需重新预训练。生成式推理要求基座已具备 SFT，Encoder 不能启动这类任务。

- 标注量以十亿词元为单位。对齐取基座词元数的 1.2% 乘新增方法数，推理取 1.9% 乘新增方法数，结果限制在 0.001 至 250 之间。
- 对齐费用为 6,500 元加每十亿标注词元 105,000 元。推理的单位价格为 180,000 元。产学联合方针的八折数据优惠继续生效。
- 标注量与计算量分开计。对齐时加入 RLHF，等效计算词元数为标注量的三倍，否则为一倍。推理时加入 GRPO 取六倍，其他推理任务取三倍。这些倍数是用于模拟采样与验证开销的游戏参数。
- 后训练会占用训练名额和实际集群时间。完成后基座仍在，子版本需要手动上线。对同一基座重复提交相同方法不会获得第二次加成。

## 4. 上线后的 KV 与吞吐

生成模型默认按训练上下文的一半估计平均活跃序列。参照 [PagedAttention 论文第 4 页](https://arxiv.org/pdf/2309.06180#page=4)，多头注意力下单条序列的 KV 字节数近似为 2 × 层数 × 隐藏宽度 × 活跃长度 × 每元素字节数。最前面的 2 分别对应键和值。GQA 让查询共享 KV，MLA 改用压缩表示。这里分别简化为标准缓存的 1/4 和 1/10，两项不相乘。混合压缩注意力再保留最近 2,048 个位置，较早的 KV 按四分之一存储。这些都是游戏采用的固定比例。

下表每行只改变指定优化。模型为 7B Dense，16K 上下文、平均活跃 8K，部署在 8 张 A100 80 GB 上。所有行都使用分块注意力。数据来自[推理函数](../src/lab/engine.ts)，对照实验忽略历史季度和研发前置。

| 相对上一行的变化 | 单序列 KV，GB | 每副本批大小 | 集群词元/秒 |
| --- | ---: | ---: | ---: |
| 标准多头 | 4.429 | 9 | 1,663 |
| GQA | 1.107 | 12 | 4,376 |
| MLA 代替 GQA | 0.443 | 12 | 6,182 |
| 增加 PagedAttention | 0.443 | 64 | 15,038 |
| 增加 INT8 权重量化 | 0.443 | 64 | 17,805 |

GQA、MLA、条件记忆等会随训练配方保存。升级运行时可以让已发布模型使用 INT8 权重、推测解码与分页缓存。分页减少碎片，INT8 减少权重读取量，两者都不会直接改变单条序列的理论 KV 体积。

模拟器枚举整组副本数量，比较能放下的批大小与分片通信损失。每个配置取计算上限和显存带宽上限的较小值，再考虑同步、推测解码、额外思考和路由。选择交付吞吐最高的方案。整季服务容量取词元/秒 × 90 × 86,400 × 0.72，最后一项按游戏设定预留维护与峰谷余量。训练和推理共享同一组卡。每百万词元硬件费用只按自有卡电费或整季云租折算，未计闲置、折旧、团队和获客。

### 从现有版本蒸馏

[蒸馏](../src/game/distillation.ts)在编码器和生成模型上分别参考 [DistilBERT](https://arxiv.org/abs/1910.01108) 和 [MiniLLM](https://arxiv.org/abs/2306.08543) 的公开时间。在自有模型中选择教师，学生使用教师激活参数的 ½ 或 ¼。模型保留来源记录，训练会额外计入教师前向计算。版本评分使用游戏内插值。学生不能再次充当蒸馏教师。

## 5. 科技树资料索引

[38 项技术](../src/lab/catalog.ts)的参考季度表示游戏采用的研究窗口，可能对应代表性论文、规模化实现或公开产品。个别方法在这些节点以前已经出现。新建公司默认采用史实研发。选择超前研发后，自研最多可提前 8 季，每提前一季多花 15% 科研点。晚于参考季度时每季少花 5%，最低为原价的 60%。经营端的灵感奖励另计。

| 分支 | 方法与一手资料 |
| --- | --- |
| 架构起点 | [Transformer](https://arxiv.org/abs/1706.03762)、[自回归预训练](https://openai.com/index/language-unsupervised/)、[掩码建模](https://arxiv.org/abs/1810.04805)、[SwiGLU](https://arxiv.org/abs/2002.05202)、[RoPE](https://arxiv.org/abs/2104.09864) |
| 专家路由 | [稀疏门控](https://arxiv.org/abs/1701.06538)、[GShard 的规模化实践](https://arxiv.org/abs/2006.16668)、[细粒度专家与共享专家](https://arxiv.org/abs/2401.06066) |
| 注意力 | [GQA](https://arxiv.org/abs/2305.13245)、[MLA](https://arxiv.org/abs/2405.04434)、[稀疏注意力](https://api-docs.deepseek.com/zh-cn/news/news250929/)、[混合压缩注意力](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/blob/main/DeepSeek_V4.pdf) |
| 训练系统 | [激活重计算](https://arxiv.org/abs/1604.06174)、[混合精度](https://arxiv.org/abs/1710.03740)、[分布式通信](https://arxiv.org/abs/1802.05799)、[GPipe](https://arxiv.org/abs/1811.06965)、[ZeRO](https://arxiv.org/abs/1910.02054)、[FP8](https://arxiv.org/abs/2209.05433) |
| 计算与服务 | [FlashAttention](https://arxiv.org/abs/2205.14135)、[INT8](https://arxiv.org/abs/2208.07339)、[推测解码](https://arxiv.org/abs/2211.17192)、[PagedAttention](https://arxiv.org/abs/2309.06180) |
| 数据工程 | [子词词表](https://arxiv.org/abs/1508.07909)、[网页语料](https://openai.com/index/better-language-models/)、[多语种采样](https://arxiv.org/abs/1911.02116)、[代码训练](https://arxiv.org/abs/2107.03374)、[去重](https://arxiv.org/abs/2107.06499) |
| 数据配方 | [计算最优配比](https://arxiv.org/abs/2203.15556)、[自生成指令](https://arxiv.org/abs/2212.10560)、[分阶段退火](https://arxiv.org/abs/2407.21783)、[条件记忆](https://arxiv.org/abs/2601.07372) |
| 下游与偏好 | [下游微调](https://arxiv.org/abs/1801.06146)、[检索增强](https://arxiv.org/abs/2005.11401)、[指令微调](https://arxiv.org/abs/2109.01652)、[RLHF](https://arxiv.org/abs/2203.02155)、[DPO](https://arxiv.org/abs/2305.18290) |
| 推理 | [思维链](https://arxiv.org/abs/2201.11903)、[过程验证](https://arxiv.org/abs/2305.20050)、[GRPO](https://arxiv.org/abs/2402.03300)、[推理时扩展](https://arxiv.org/abs/2408.03314) |

## 6. 开发与复核

[接口定义](../src/lab/types.ts)约定金额为人民币元，参数与训练词元以十亿为单位，服务容量以实际词元数为单位。GPU 和主机内存有显式上限，零卡或非法输入不会产生有效训练进度和服务容量。报价函数支持提前查看后世卡的首季基础价格，训练与部署仍会检查上市时间。

在仓库根目录安装依赖后，运行实验室测试。

```sh
npx tsx --test tests/lab.test.ts
LAB_SWEEP=1 npx tsx --test tests/lab.test.ts
```

第二条命令遍历 28 种加速器、10 种模型规模、3 条架构路线、3 套技术和 1 至 128 颗芯片，按各平台组数过滤后共 236,880 组输入。测试检查每卡显存、副本占用、数值有效性和扩容后的吞吐变化。另有百万卡计数边界、开局与终局配方、多种优化、云租计费和架构快照等单独测试。详见[测试源码](../tests/lab.test.ts)。
