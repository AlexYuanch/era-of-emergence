import { advances } from './advances'
import type { Milestone } from './index'

/** Dates describe public milestones. Campaigns, unlocks, costs and outcomes belong to the simulation. */
export type Topic = 'compute' | 'storage' | 'data' | 'ethics' | 'court' | 'experiment' | 'platform'

type Copy = { title: string; body: string; actor: string }
const records: Milestone[] = []
export const industryEn: Record<string, Copy> = {}

function entry(
  topic: Topic,
  id: string,
  date: string,
  actor: string | [string, string],
  title: string,
  headline: string,
  body: string,
  summary: string,
  link: string,
) {
  const [zh, en] = typeof actor === 'string' ? [actor, actor] : actor
  const paper = !link.startsWith('https://')
  const url = paper ? 'https://arxiv.org/abs/' + link : link
  const turn = (Number(date.slice(0, 4)) - 2017) * 4 + Math.floor((Number(date.slice(5, 7)) - 1) / 3) - 1
  // These are background reports for playable systems, never a second automatic market shock.
  const impact =
    topic === 'court' || topic === 'ethics' ? 'regulation' : topic === 'experiment' ? 'quality' : 'efficiency'
  const kind = paper ? 'research' : topic === 'court' || topic === 'ethics' ? 'policy' : 'industry'
  records.push({ id, date, turn, actor: zh, title, body, url, topic, kind, strength: 1, impact })
  industryEn[id] = { actor: en, title: headline, body: summary }
}

const tpuNotes = 'https://docs.cloud.google.com/tpu/docs/release-notes'
const cloud = 'https://cloud.google.com/blog/products/'
const nv = 'https://www.nvidia.com/en-us/geforce/news/'
const amd = 'https://www.amd.com/en/products/accelerators/instinct/'

entry(
  'compute',
  'p3-v100',
  '2017-10-25',
  'AWS',
  'V100 进入公有云',
  'V100 arrives in the cloud',
  'P3 实例提供最多八张 V100。训练团队可以按需租用支持张量核心的设备。',
  'P3 instances put up to eight V100 GPUs with Tensor Cores on a cloud server.',
  'https://aws.amazon.com/about-aws/whats-new/2017/10/introducing-amazon-ec2-p3-instances/',
)
entry(
  'compute',
  'tpu-v2',
  '2018-02-12',
  'Google',
  'Cloud TPU v2 开放测试',
  'Cloud TPU v2 opens in beta',
  '一块云端板卡含四颗芯片，合计 64 GB 高带宽内存。按芯片比较时不能照搬整板算力。',
  'A four-chip board packs 64 GB of high-bandwidth memory. A board rating covers all four chips.',
  cloud + 'gcp/cloud-tpu-machine-learning-accelerators-now-available-in-beta',
)
entry(
  'ethics',
  'datasheets',
  '2018-03-23',
  'Gebru et al.',
  '给数据集配一张说明书',
  'Datasheets for datasets',
  '研究者建议记录数据的采集过程、构成、用途与限制，便于追溯来源。',
  'Researchers propose documenting how data was collected, what it contains and where it can be used.',
  '1803.09010',
)
entry(
  'experiment',
  'glue',
  '2018-04-20',
  'Wang et al.',
  'GLUE 引入多任务评测',
  'GLUE brings tasks together',
  '用一组语言理解任务观察模型迁移能力，单项冠军也可能偏科。',
  'A shared suite tests transfer across language tasks. A single high score can hide weak spots.',
  '1804.07461',
)
entry(
  'ethics',
  'model-cards',
  '2018-10-05',
  'Mitchell et al.',
  '模型卡披露适用边界',
  'Model cards document intended use',
  '模型卡建议公布适用场景、局限与分组表现，帮助使用者判断风险。',
  'Model cards describe intended uses, limitations and performance across groups.',
  '1810.03993',
)
entry(
  'compute',
  'tpu-v3',
  '2018-10-10',
  'Google',
  'Cloud TPU v3 开放测试',
  'Cloud TPU v3 enters beta',
  '云端开始提供 v2 与 v3 两种选择。v3 的单芯片高带宽内存增至 32 GiB。',
  'Cloud customers can pick v2 or v3. Each v3 chip has 32 GiB of high-bandwidth memory.',
  tpuNotes,
)
entry(
  'storage',
  'lustre',
  '2018-11-28',
  'AWS',
  '托管并行文件系统上线',
  'Managed parallel storage launches',
  'FSx for Lustre 将并行文件系统接入对象存储，为大批训练任务提供共享数据。',
  'FSx for Lustre links a parallel file system to object storage for data-intensive workloads.',
  'https://aws.amazon.com/blogs/aws/new-amazon-fsx-for-lustre/',
)
entry(
  'experiment',
  'xlm',
  '2019-01-22',
  'Meta',
  'XLM 跨语言预训练',
  'XLM transfers across languages',
  '研究比较单语文本与平行语料两条路线，探索跨语言知识迁移。',
  'XLM explores cross-lingual transfer using monolingual and parallel corpora.',
  '1901.07291',
)
entry(
  'compute',
  'ascend-910',
  '2019-08-23',
  'Huawei',
  '昇腾 910 发布',
  'Ascend 910 launches',
  '面向训练的 NPU 与配套计算框架一同亮相。发布规格为 FP16 峰值 256 TFLOP/s。',
  'The training NPU debuts alongside a computing framework, with a stated FP16 peak of 256 TFLOP/s.',
  'https://www.mindspore.cn/news/en/172',
)
entry(
  'experiment',
  'distilbert',
  '2019-10-02',
  'Sanh et al.',
  'DistilBERT 尝试蒸馏小模型',
  'DistilBERT distills a smaller model',
  '将大模型的知识迁移到小模型，压低推理成本和部署门槛。',
  'Knowledge distillation transfers a larger encoder’s behavior into a smaller, cheaper model.',
  '1910.01108',
)
entry(
  'data',
  'c4',
  '2019-10-23',
  'Google',
  'C4 从爬取文本中筛选语料',
  'C4 cleans a large web crawl',
  'T5 论文介绍从网页抓取中清洗出大规模英文语料的流程。清洗和使用授权是两项工作。',
  'The T5 paper describes filtering web crawls into a large English corpus. Usage rights still need review.',
  '1910.10683',
)
entry(
  'storage',
  'azure-cluster',
  '2020-05-19',
  'Microsoft',
  '专用超算为大模型供电',
  'A dedicated AI supercomputer',
  '微软披露为 OpenAI 建造的云上超算。上万张卡让网络和并行供数成为关键。',
  'Microsoft details a cloud supercomputer for OpenAI. With 10,000 GPUs, networking and data delivery matter.',
  'https://blogs.microsoft.com/blog/2020/05/19/microsoft-build-2020-empowering-developers-to-deliver-impact-today-and-tomorrow/',
)
entry(
  'experiment',
  'mmlu',
  '2020-09-07',
  'Hendrycks et al.',
  'MMLU 横跨 57 项任务',
  'MMLU spans 57 tasks',
  '评测覆盖数学、历史、计算机等学科，同时考察知识与解题能力。',
  'The test probes knowledge and problem solving in fields from mathematics to history.',
  '2009.03300',
)
entry(
  'compute',
  'a100-80',
  '2020-11-16',
  'NVIDIA',
  'A100 扩至 80 GB',
  'A100 doubles memory to 80 GB',
  '新版本把单卡容量从 40 GB 提升至 80 GB。更大的模型可以减少分片。',
  'The new 80 GB version doubles the original 40 GB capacity, allowing larger models to use fewer shards.',
  'https://nvidianews.nvidia.com/news/nvidia-doubles-down-announces-a100-80gb-gpu-supercharging-worlds-most-powerful-gpu-for-ai-supercomputing',
)
entry(
  'experiment',
  'prompt-tuning',
  '2021-04-18',
  'Google',
  '软提示适配冻结模型',
  'Soft prompts adapt frozen models',
  '保留模型权重，通过反向传播学习连续提示向量，降低每个任务的适配开销。',
  'Learn a short continuous prompt through backpropagation while keeping model weights fixed.',
  '2104.08691',
)
entry(
  'data',
  'data-dedup',
  '2021-07-14',
  'Lee et al.',
  '重复文本会被模型背下',
  'Duplicate text can surface verbatim',
  '研究者在网页语料中发现大量重复长串。去重可减少逐字复述和评测集重叠。',
  'Repeated passages turn up throughout web corpora. Deduplication reduces memorization and overlap with tests.',
  '2107.06499',
)
entry(
  'ethics',
  'truthfulqa',
  '2021-09-08',
  'Lin et al.',
  'TruthfulQA 测试流行谬误',
  'TruthfulQA tests common falsehoods',
  '研究者用容易诱发错误的提问，检验模型是否照搬语料里的误解。',
  'Questions built around common misconceptions test whether models repeat falsehoods.',
  '2109.07958',
)
entry(
  'experiment',
  'cot-paper',
  '2022-01-28',
  'Google',
  '思维链示范让推理分步',
  'Examples show intermediate reasoning',
  '研究者在提示中加入分步推理示例，观察到部分大型模型在复杂任务上表现提升。',
  'Worked examples with intermediate steps improve several large models on complex tasks.',
  '2201.11903',
)
entry(
  'compute',
  'tpu-v4',
  '2022-05-11',
  'Google',
  'TPU v4 集群开放预览',
  'TPU v4 Pods enter preview',
  '云平台开放第四代 TPU 集群预览，面向大规模训练。',
  'Fourth-generation TPU Pods enter cloud preview for large-scale training.',
  cloud + 'compute/google-unveils-worlds-largest-publicly-available-ml-cluster',
)
entry(
  'compute',
  'rtx4090',
  '2022-10-12',
  'NVIDIA',
  'RTX 4090 上市',
  'RTX 4090 goes on sale',
  '消费卡进入新一代。24 GB 显存适合小规模验证，多卡互联仍需单独核算。',
  'A new consumer GPU offers 24 GB for experiments. Multi-card jobs still need a link budget.',
  nv + 'geforce-rtx-4090-out-now/',
)
entry(
  'ethics',
  'helm',
  '2022-11-16',
  'Stanford',
  'HELM 同时检查偏见与效率',
  'HELM broadens model evaluation',
  '评测框架覆盖准确性、鲁棒性、公平性、偏见与效率等维度。',
  'The framework covers accuracy, robustness, fairness, bias, efficiency and more.',
  '2211.09110',
)
entry(
  'ethics',
  'chat-outage',
  '2023-03-24',
  'OpenAI',
  '聊天标题泄露事件复盘',
  'A chat history incident',
  '厂商复盘 3 月 20 日故障，部分用户曾看到他人的对话标题，部分订阅信息也可能暴露。',
  'The provider reports that a March 20 bug exposed other users’ chat titles and may have revealed some subscription data.',
  'https://openai.com/index/march-20-chatgpt-outage/',
)
entry(
  'ethics',
  'italy-privacy',
  '2023-03-31',
  ['意大利数据保护局', 'Italian DPA'],
  '意大利公布临时限制措施',
  'Italy announces temporary limits',
  '监管机构公布对 ChatGPT 处理意大利用户个人数据的临时限制，涉及透明度与年龄核验等问题。',
  'The regulator announces a temporary restriction on processing Italian users’ personal data, raising transparency and age-check concerns.',
  'https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9870847',
)
entry(
  'experiment',
  'qlora',
  '2023-05-23',
  'Dettmers et al.',
  'QLoRA 降低微调门槛',
  'QLoRA reduces tuning memory',
  '冻结 4 位量化的基座权重，将梯度传给低秩适配器，减少微调显存占用。',
  'Gradients flow through a frozen four-bit base into low-rank adapters, saving memory during fine-tuning.',
  '2305.14314',
)
entry(
  'data',
  'refinedweb',
  '2023-06-01',
  'TII',
  'RefinedWeb 侧重过滤与去重',
  'RefinedWeb filters and deduplicates',
  '研究者在大规模网页数据上测试过滤和去重，并发布可供研究的子集。',
  'Researchers study filtering and deduplication on web-scale text and release a subset.',
  '2306.01116',
)
entry(
  'experiment',
  'flash2',
  '2023-07-17',
  'Dao',
  'FlashAttention-2 重分配工作量',
  'FlashAttention-2 rebalances work',
  '重新划分线程块和线程束的工作，减少非矩阵计算，提高注意力算子的并行效率。',
  'Repartitioning work across blocks and warps reduces non-matrix operations and improves parallelism.',
  '2307.08691',
)
entry(
  'court',
  'authors-suit',
  '2023-09-20',
  ['美国作家协会', 'Authors Guild'],
  '作家协会公布训练版权诉讼',
  'Authors announce a copyright suit',
  '协会和 17 名作家宣布起诉 OpenAI，主张作品被擅自用于训练。这是原告的指控。',
  'The guild and 17 writers announce a suit against OpenAI alleging unauthorized use of their books for training.',
  'https://authorsguild.org/news/ag-and-authors-file-class-action-suit-against-openai/',
)
entry(
  'compute',
  'ascend-cloud',
  '2023-09-21',
  'Huawei',
  '昇腾 AI 云服务上线',
  'Ascend AI cloud goes live',
  '发布方宣布昇腾 AI 云服务上线。云上 NPU 为开发者提供另一种适配路径。',
  'The provider announces its Ascend AI cloud service, opening another route to NPU workloads.',
  'https://www.huawei.com/cn/news/2023/9/ascend-aicloud-service',
)
entry(
  'compute',
  'tpu-v5e',
  '2023-11-08',
  'Google',
  'TPU v5e 正式可用',
  'TPU v5e reaches general availability',
  'v5e 面向性价比敏感的训练与推理。单芯片内存较小，分片方案很重要。',
  'The new accelerator targets cost-sensitive training and inference. Small per-chip memory puts a premium on sharding.',
  cloud + 'compute/announcing-cloud-tpu-v5e-in-ga',
)
entry(
  'compute',
  'h200-announce',
  '2023-11-13',
  'NVIDIA',
  'H200 公布，等待供货',
  'H200 announced ahead of delivery',
  'H200 搭载 141 GB HBM3e。厂商预计相关系统于 2024 年第二季度开始交付。',
  'H200 carries 141 GB of HBM3e. The vendor expects systems to start shipping in Q2 2024.',
  'https://nvidianews.nvidia.com/news/nvidia-supercharges-hopper-the-worlds-leading-ai-computing-platform',
)
entry(
  'compute',
  'mi300x',
  '2023-12-06',
  'AMD',
  'MI300X 配备 192 GB 显存',
  'MI300X ships with 192 GB',
  '192 GB HBM3 与 5.3 TB/s 峰值带宽为大模型部署提供另一条 GPU 路线。',
  '192 GB of HBM3 and 5.3 TB/s of peak bandwidth give teams another GPU option for deployment.',
  amd + 'mi300/mi300x.html',
)
entry(
  'court',
  'times-complaint',
  '2023-12-27',
  ['纽约南区联邦法院', 'S.D.N.Y.'],
  '报社就训练与输出提起诉讼',
  'A newspaper sues over training and output',
  '《纽约时报》起诉微软与 OpenAI，诉状指称训练使用和部分逐字输出侵犯版权。此节点为起诉。',
  'The New York Times files a complaint against Microsoft and OpenAI, alleging infringement in training and some verbatim outputs.',
  'https://www.courthousenews.com/wp-content/uploads/2023/12/new-york-times-microsoft-open-ai-complaint.pdf',
)
entry(
  'compute',
  'tpu-v5p',
  '2024-04-09',
  'Google',
  'TPU v5p 正式可用',
  'TPU v5p reaches general availability',
  '面向大规模训练，单芯片高带宽内存扩至 95 GiB。',
  'The training-focused chip offers 95 GiB of high-bandwidth memory.',
  cloud + 'compute/whats-new-with-google-clouds-ai-hypercomputer-architecture',
)
entry(
  'experiment',
  'graphrag',
  '2024-04-24',
  'Microsoft',
  'GraphRAG 从局部走向全局',
  'GraphRAG connects local and global views',
  '先构造实体图和社区摘要，再综合局部答案，用于回答跨文档的全局问题。',
  'An entity graph and community summaries support questions spanning an entire collection.',
  '2404.16130',
)
entry(
  'data',
  'fineweb',
  '2024-06-25',
  'Penedo et al.',
  'FineWeb 披露 15 万亿词元配方',
  'FineWeb details a 15T-token corpus',
  '论文记录如何从 96 期网页抓取中筛选、清洗和去重英文文本。',
  'The paper describes filtering and deduplicating English text across 96 web snapshots.',
  '2406.17557',
)
entry(
  'compute',
  'tpu-v6e',
  '2024-12-11',
  'Google',
  '第六代 TPU 正式可用',
  'Sixth-generation TPU goes live',
  'v6e 将单芯片带宽提高至约 1.64 TB/s，面向训练与推理。',
  'The v6e chip offers about 1.64 TB/s of memory bandwidth for training and inference.',
  cloud + 'compute/trillium-tpu-is-ga',
)
entry(
  'storage',
  'stargate',
  '2025-01-21',
  'OpenAI',
  '大型算力基建计划公布',
  'A large infrastructure plan',
  '多方宣布在美国建设 AI 基础设施的投资计划。承诺的建设规模与实际投产容量分开计算。',
  'Partners announce a US AI infrastructure investment plan. Planned capacity takes time to come online.',
  'https://openai.com/index/announcing-the-stargate-project/',
)
entry(
  'compute',
  'rtx5090',
  '2025-01-30',
  'NVIDIA',
  'RTX 5090 零售开卖',
  'RTX 5090 reaches stores',
  '消费级旗舰更新至 32 GB GDDR7。显存增长，同时要预留更高的供电余量。',
  'The consumer flagship moves to 32 GB of GDDR7. Power headroom matters alongside memory capacity.',
  nv + 'rtx-5090-5080-out-now/',
)
entry(
  'experiment',
  's1-scaling',
  '2025-01-31',
  's1',
  's1 尝试控制推理预算',
  's1 controls reasoning budgets',
  '研究者用精选样本微调，再控制测试时的思考长度，观察推理开销与成绩的变化。',
  'Researchers combine curated fine-tuning examples with controls on how much test-time compute a model uses.',
  '2501.19393',
)
entry(
  'data',
  'common-pile',
  '2025-06-05',
  'Common Pile',
  '8 TB 公版与开放许可文本',
  '8 TB of public-domain and licensed text',
  'Common Pile 汇集公版和开放许可文本，并研究这一路线的训练效果。',
  'The Common Pile gathers public-domain and openly licensed texts and tests their use for training.',
  '2506.05209',
)
entry(
  'compute',
  'mi355x',
  '2025-06-12',
  'AMD',
  'MI355X 扩到 288 GB',
  'MI355X reaches 288 GB',
  '新一代 GPU 搭载 288 GB HBM3e，峰值内存带宽为 8 TB/s。',
  'The new GPU offers 288 GB of HBM3e and 8 TB/s peak memory bandwidth.',
  amd + 'mi350/mi355x.html',
)
entry(
  'compute',
  'cloudmatrix',
  '2025-06-15',
  'Huawei',
  '384 颗 NPU 组成超节点',
  '384 NPUs form a supernode',
  '技术论文描述用 384 颗昇腾 910C 连接计算与内存资源，并在推理中分离不同负载。',
  'A technical paper describes pooling resources across 384 Ascend 910C NPUs and disaggregating inference workloads.',
  '2506.12708',
)
entry(
  'court',
  'kadrey-order',
  '2025-06-25',
  ['加州北区联邦法院', 'N.D. Cal.'],
  '作者诉平台案的简易判决',
  'A summary judgment in an authors’ case',
  '在本案记录下，法院支持 Meta 关于涉案训练复制的合理使用抗辩，指出原告未充分举证市场损害。裁定范围有限。',
  'On this record the court accepts Meta’s fair-use defense for the training copies in dispute, citing insufficient evidence of market harm.',
  'https://law.justia.com/cases/federal/district-courts/california/candce/3%3A2023cv03417/415175/598/',
)
entry(
  'ethics',
  'eu-gpai',
  '2025-08-02',
  ['欧盟委员会', 'European Commission'],
  '通用模型义务开始适用',
  'General-purpose AI rules start to apply',
  '欧盟通用模型相关义务开始适用，包括版权政策及训练内容摘要。已投放模型有过渡安排。',
  'EU obligations include a copyright policy and training-content summary. Models already on the market have a transition period.',
  'https://digital-strategy.ec.europa.eu/en/factpages/general-purpose-ai-obligations-under-ai-act',
)
entry(
  'compute',
  'gb300-cluster',
  '2025-10-09',
  'Microsoft',
  '新一代液冷集群亮相',
  'A new liquid-cooled cluster',
  '云平台展示 GB300 NVL72 集群，将高速互联、供电和液冷纳入机架级设计。',
  'A GB300 NVL72 cluster brings high-speed links, power and liquid cooling together at rack scale.',
  'https://blogs.nvidia.com/blog/microsoft-azure-worlds-first-gb300-nvl72-supercomputing-cluster-openai/',
)
entry(
  'experiment',
  'ocr-compression',
  '2025-10-21',
  'DeepSeek',
  'DeepSeek-OCR 探索光学压缩',
  'DeepSeek-OCR explores optical compression',
  '论文探索用二维视觉表示压缩文档上下文，比较压缩率与文本还原精度。',
  'The paper studies a trade-off between document compression and text reconstruction using visual tokens.',
  '2510.18234',
)
entry(
  'compute',
  'tpu7x-preview',
  '2025-11-24',
  'Google',
  'TPU7x 开放预览',
  'TPU7x enters preview',
  '发布日志列出 TPU7x 预览，面向大规模训练与推理。游戏采购等待正式开放。',
  'The cloud log lists a preview for large-scale training and inference. In-game rental awaits general availability.',
  tpuNotes,
)
entry(
  'compute',
  'tpu7x',
  '2026-03-31',
  'Google',
  'TPU7x 正式可用',
  'TPU7x reaches general availability',
  '云平台发布日志将第七代 TPU7x 标为正式可用，单芯片高带宽内存达 192 GiB。',
  'The cloud release log marks TPU7x generally available, with 192 GiB of high-bandwidth memory per chip.',
  tpuNotes,
)
entry(
  'court',
  'bartz-final',
  '2026-07-20',
  ['案件和解管理人', 'Settlement administrator'],
  '图书版权案和解获最终批准',
  'Book copyright settlement approved',
  '法院最终批准作者与 Anthropic 的集体诉讼和解。该节点仅涉及和解覆盖的作品和诉求。',
  'The court grants final approval to the authors’ class settlement with Anthropic. Its scope is limited to covered works and claims.',
  'https://www.anthropiccopyrightsettlement.com/',
)
entry(
  'compute',
  'rubin',
  '2026-12-01',
  'NVIDIA',
  '新一代 GPU 进入公有云',
  'A new GPU generation reaches the cloud',
  '厂商宣布采用 Vera Rubin 的云实例正式可用，HBM4 与新互联共同提升机架吞吐。',
  'The vendor announces general availability for Vera Rubin cloud instances, pairing HBM4 with faster interconnects.',
  'https://blogs.nvidia.com/blog/aws-vera-rubin-general-availability-amazon-ec2-agentic-physical-ai/',
)

entry(
  'compute',
  'rtx2080ti',
  '2018-09-27',
  'NVIDIA',
  'RTX 2080 Ti 非公版上市',
  'Custom RTX 2080 Ti cards arrive',
  '多家厂商推出面向个人工作站的图形卡，Turing 代的张量核心进入消费级设备。',
  'Board partners offer a range of consumer GPUs with Turing Tensor Cores.',
  'https://www.nvidia.com/en-us/geforce/news/geforce-rtx-2080-ti-custom-card-roundup/',
)
entry(
  'compute',
  'rtx3090',
  '2020-09-24',
  'NVIDIA',
  'RTX 3090 上市',
  'RTX 3090 goes on sale',
  '这款消费级显卡配备 24 GB 显存，小团队能在单机容纳更大的实验。',
  'The consumer GPU offers 24 GB of device memory for larger experiments on a single workstation.',
  'https://www.nvidia.com/en-us/geforce/news/gfecnt/202009/introducing-rtx-30-series-graphics-cards/',
)
entry(
  'ethics',
  'crows-pairs',
  '2020-09-30',
  ['研究团队', 'Research team'],
  '成对句子测社会偏见',
  'Sentence pairs probe bias',
  'CrowS-Pairs 比较带有不同群体描述的成对句子，分析掩码语言模型的刻板印象偏好。',
  'CrowS-Pairs compares paired sentences to probe social stereotypes in masked language models.',
  '2010.00133',
)
entry(
  'compute',
  'blackwell-cloud',
  '2025-02-04',
  'NVIDIA',
  'Blackwell 机架进入公有云',
  'Blackwell racks reach the cloud',
  '云平台提供 GB200 NVL72 实例，机架级互联与散热成为扩容的关键。',
  'A provider offers GB200 NVL72 instances, making rack-level links and cooling part of cluster design.',
  'https://blogs.nvidia.com/blog/blackwell-coreweave-gb200-nvl72-instances-cloud/',
)
entry(
  'court',
  'cn-originality',
  '2025-07-18',
  ['最高人民法院知识产权法庭', 'SPC Intellectual Property Court'],
  '生成图片的独创性如何认定？',
  'How original is a generated image?',
  '法庭网站转载两起案件的报道。创作过程与人类投入的证据不同，认定也不同。',
  'The court site republishes a report contrasting two cases involving different evidence of human creative choices.',
  'https://ipc.court.gov.cn/zh-cn/news/view-4513.html',
)
entry(
  'court',
  'cn-ai-cases',
  '2026-09-07',
  ['最高人民法院', 'Supreme People’s Court of China'],
  '涉人工智能纠纷审理意见发布',
  'Guidance on AI disputes',
  '最高法发布意见，强调区分应用场景、损害与风险，依法认定责任，防范算法歧视。',
  'The guidance addresses liability in different settings, potential harms and algorithmic discrimination.',
  'https://www.court.gov.cn/zixun/xiangqing/511101.html',
)

entry(
  'storage',
  'rsc',
  '2022-01-24',
  'Meta',
  '研究超级集群亮相',
  'Research SuperCluster unveiled',
  '团队介绍面向多语种等研究的 AI 超级计算集群 RSC。',
  'The AI Research SuperCluster targets multilingual models and other research.',
  'https://about.fb.com/news/2022/01/introducing-metas-next-gen-ai-supercomputer/',
)
entry(
  'storage',
  'east-west',
  '2022-02-17',
  ['国家发展改革委', 'China’s NDRC'],
  '“东数西算”枢纽布局公布',
  'Computing hubs span China',
  '发改委介绍八个算力枢纽和十个数据中心集群的规划，涉及跨区域传输与能源利用。',
  'The agency describes plans for eight computing hubs and ten data center clusters, including interregional links and energy use.',
  'https://www.ndrc.gov.cn/xxgk/jd/jd/202202/t20220217_1315795_ext.html',
)
entry(
  'compute',
  'p5-h100',
  '2023-07-26',
  'AWS',
  'P5 实例正式可用',
  'P5 instances generally available',
  '云平台推出搭载 H100 的 P5 实例，面向大规模训练和高性能计算。',
  'Cloud P5 instances with H100 GPUs become available for large training runs and high-performance computing.',
  'https://aws.amazon.com/about-aws/whats-new/2023/07/amazon-ec2-p5-instances-generative-ai-hpc-generally-available/',
)
entry(
  'data',
  'data-partners',
  '2023-11-09',
  'OpenAI',
  '模型开发商启动数据合作计划',
  'A data partnership program opens',
  '计划与机构合作构建公开和私有训练数据集，吸纳尚未充分覆盖的内容。',
  'The program seeks organizational partners to build public and private training datasets.',
  'https://openai.com/index/data-partnerships/',
)
entry(
  'storage',
  'meta-infra',
  '2024-03-12',
  'Meta',
  '两套大型训练集群公开设计',
  'Two large cluster designs',
  '工程团队介绍用于 Llama 3 训练的集群设计。每套含 24,576 颗 H100，存储同时服务训练读取与检查点写入。',
  'The Llama 3 cluster designs use 24,576 H100s each. Storage handles both training reads and checkpoint writes.',
  'https://engineering.fb.com/2024/03/12/data-center-engineering/building-metas-genai-infrastructure/',
)
entry(
  'ethics',
  'cn-ai-ethics',
  '2026-05-19',
  ['全国网安标委', 'China’s TC260'],
  '人工智能应用伦理安全指引发布',
  'AI application ethics guidance',
  '《人工智能应用伦理安全指引 1.0》覆盖应用开发、服务提供和实际使用等环节。',
  'The guidance covers ethics and safety in application development, service provision and use.',
  'https://www.cac.gov.cn/2026-05/22/c_1781191242686496.htm',
)
entry(
  'compute',
  'trn1',
  '2022-10-10',
  'AWS',
  'Trainium 训练实例开放',
  'Trainium training instances launch',
  '云平台开放搭载第一代 Trainium 的 Trn1 实例，提供专用芯片训练路径。',
  'Trn1 instances make a dedicated training processor available in the cloud.',
  'https://aws.amazon.com/about-aws/whats-new/2022/10/ec2-trn1-instances-high-performance-cost-effective-deep-learning-training/',
)
entry(
  'compute',
  'trn2',
  '2024-12-03',
  'AWS',
  'Trn2 实例正式可用',
  'Trn2 becomes generally available',
  '第二代 Trainium 引入更快的片间互联和更大容量的高带宽内存。',
  'Second-generation Trainium increases both the interconnect speed and the capacity of high-bandwidth memory.',
  'https://aws.amazon.com/about-aws/whats-new/2024/12/amazon-ec2-trn2-instances-available/',
)
entry(
  'compute',
  'trn3',
  '2025-12-02',
  'AWS',
  'Trn3 超级服务器开放',
  'Trn3 UltraServers arrive',
  '第三代 Trainium 的单芯片 HBM3e 达 144 GB，支持密集模型和专家并行。',
  'Trainium3 offers 144 GB of HBM3e per chip for dense and expert-parallel workloads.',
  'https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-ec2-trn3-ultraservers/',
)
entry(
  'compute',
  'tpu8',
  '2026-04-22',
  'Google',
  '第八代 TPU 分成训练和推理两条线',
  'TPU 8t and 8i specialize',
  '8t 面向大规模预训练，8i 面向采样与实时推理。本条记录架构披露。',
  'The architecture announcement distinguishes 8t for pretraining from 8i for sampling and real-time inference.',
  'https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive?hl=en',
)
entry(
  'compute',
  'ascend-950-show',
  '2026-07-17',
  'Huawei',
  '昇腾 950 超节点真机亮相',
  'Atlas 950 SuperPoD shown in Shanghai',
  '厂商在上海展示面向大型训练和高并发推理的超节点，强调互联和统一内存编址。',
  'A public demonstration highlights interconnect and unified memory addressing for training and high-concurrency inference.',
  'https://www.huawei.com/cn/news/2026/7/atlas-950-superpod',
)
entry(
  'compute',
  'helios',
  '2026-07-23',
  'AMD',
  'Helios 机架方案发布',
  'Helios rack platform unveiled',
  '厂商发布面向前沿模型的机架级方案，把加速器、互联和内存带宽放在一起设计。',
  'The rack-scale platform combines accelerators, networking and memory bandwidth for frontier workloads.',
  'https://newsroom.amd.com/news/aai-2026-helios-update/',
)
entry(
  'compute',
  'tpu8-expand',
  '2026-11-10',
  'Google',
  '第八代 TPU 增加两款系统',
  'Two more eighth-generation TPU systems',
  '8i Max 强调大上下文场景，8tx 面向保密推理。此处记录系统公布时间。',
  'The announcement positions 8i Max for large contexts and 8tx for confidential inference.',
  'https://cloud.google.com/blog/topics/ai-infrastructure/tpu-8tx-and-tpu-8i-max?hl=en',
)
entry(
  'experiment',
  'minillm',
  '2023-06-14',
  'Gu et al.',
  'MiniLLM 研究生成模型蒸馏',
  'MiniLLM studies generative distillation',
  '研究让小模型参与生成训练序列，再从教师模型获得反馈。',
  'A smaller model helps generate sequences during training and learns from feedback supplied by its teacher.',
  '2306.08543',
)
for (const row of advances) entry(...row)

export const industry = records.sort((a, b) => a.date.localeCompare(b.date))
