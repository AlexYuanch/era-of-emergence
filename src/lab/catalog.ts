import { tr } from '../i18n'
import type { GPU, Tech, Lab, Plan, Quote } from './types'

// 数值模型的有效范围。游戏内的采购预算、供给限制可进一步缩小可选范围。
export const MAX_CARDS = 1_048_576
export const MAX_RAM = 8192

export const START_PLAN: Plan = {
  route: 'dense',
  params: 0.08,
  tokens: 1.6,
  context: 512,
  data: 'web',
  parallel: 'dp',
}

/**
 * TFLOP/s 统一按稠密、不计结构化稀疏的峰值。消费级 Tensor Core 取 FP32 累加。
 * turn 表示游戏可采购季度，价格和电价只用于游戏。资料与型号细分见 docs/lab.md。
 */
export const GPUS: GPU[] = [
  {
    id: '1080ti',
    name: 'GTX 1080 Ti',
    turn: 0,
    vram: 11,
    bandwidth: 484,
    tf: 11.3,
    precision: 'FP32',
    link: 32,
    watts: 250,
    price: 9400,
    hourly: 1.4,
  },
  {
    id: 'p100',
    name: 'Tesla P100 SXM2',
    turn: 0,
    vram: 16,
    bandwidth: 732,
    tf: 21.2,
    precision: 'FP16',
    link: 160,
    watts: 300,
    price: 42600,
    hourly: 5.6,
  },
  {
    id: 'v100',
    milestone: 'p3-v100',
    name: 'Tesla V100 SXM2',
    turn: 2,
    vram: 16,
    bandwidth: 900,
    tf: 125,
    precision: 'FP16',
    link: 300,
    watts: 300,
    price: 89000,
    hourly: 12,
  },
  {
    id: '2080ti',
    milestone: 'rtx2080ti',
    name: 'RTX 2080 Ti',
    turn: 5,
    vram: 11,
    bandwidth: 616,
    tf: 53.8,
    precision: 'FP16',
    link: 100,
    watts: 250,
    price: 15400,
    hourly: 2.4,
  },
  {
    id: '3090',
    milestone: 'rtx3090',
    name: 'RTX 3090',
    turn: 13,
    vram: 24,
    bandwidth: 936,
    tf: 71,
    precision: 'BF16',
    link: 112.5,
    watts: 350,
    price: 22600,
    hourly: 3.6,
  },
  {
    id: 'a100',
    milestone: 'a100-80',
    name: 'A100 SXM4',
    turn: 14,
    vram: 80,
    bandwidth: 2039,
    tf: 312,
    precision: 'BF16',
    link: 600,
    watts: 400,
    price: 142000,
    hourly: 17,
  },
  {
    id: '4090',
    milestone: 'rtx4090',
    name: 'RTX 4090',
    turn: 22,
    vram: 24,
    bandwidth: 1008,
    tf: 165.2,
    precision: 'BF16',
    link: 64,
    watts: 450,
    price: 26900,
    hourly: 4.2,
  },
  {
    id: 'h100',
    milestone: 'h100',
    name: 'H100 SXM',
    turn: 23,
    vram: 80,
    bandwidth: 3350,
    tf: 989.5,
    precision: 'BF16',
    link: 900,
    watts: 700,
    price: 272000,
    hourly: 29,
  },
  {
    id: 'h200',
    milestone: 'h200-announce',
    name: 'H200 SXM',
    turn: 28,
    vram: 141,
    bandwidth: 4800,
    tf: 989.5,
    precision: 'BF16',
    link: 900,
    watts: 700,
    price: 335000,
    hourly: 34,
  },
  {
    id: 'b200',
    milestone: 'blackwell-cloud',
    name: 'B200 SXM',
    turn: 31,
    vram: 180,
    bandwidth: 8000,
    tf: 2250,
    precision: 'BF16',
    link: 1800,
    watts: 1000,
    price: 489000,
    hourly: 47,
  },
  {
    id: 'b300',
    milestone: 'gb300-cluster',
    name: 'B300 SXM',
    turn: 34,
    vram: 270,
    bandwidth: 7700,
    tf: 2250,
    precision: 'BF16',
    link: 1800,
    watts: 1100,
    price: 575000,
    hourly: 56,
  },
]

// The v1 save field "gpu" is a device ID. The catalog separates GPUs from cloud TPUs and NPUs.
// The simulation uses per-chip values. Price, power budget and porting friction are game parameters.
function chip(
  id: string,
  name: string,
  turn: number,
  vram: number,
  bandwidth: number,
  tf: number,
  link: number,
  watts: number,
  price: number,
  hourly: number,
  options: Partial<GPU> = {},
): GPU {
  return {
    id,
    name,
    turn,
    vram,
    bandwidth,
    tf,
    precision: 'BF16',
    link,
    watts,
    price,
    hourly,
    milestone: id,
    ...options,
  }
}
function tpu(
  id: string,
  name: string,
  turn: number,
  vram: number,
  bandwidth: number,
  tf: number,
  link: number,
  watts: number,
  hourly: number,
  slice: number,
) {
  return chip(id, name, turn, vram, bandwidth, tf, link, watts, 0, hourly, {
    family: 'TPU',
    cloudOnly: true,
    slice,
    fp8: id === 'tpu7x' ? 2 : undefined,
  })
}
GPUS.push(
  chip('mi300x', 'MI300X', 26, 192, 5300, 1300, 896, 750, 298000, 31, { fp8: 2 }),
  chip('rtx5090', 'RTX 5090', 31, 32, 1792, 209.5, 128, 575, 36500, 6, { fp8: 2 }),
  chip('mi355x', 'MI355X', 33, 288, 8000, 2500, 1152, 1400, 522000, 54, { fp8: 2 }),
  chip('rubin', 'Rubin', 38, 288, 22000, 4000, 3600, 1800, 0, 86, { cloudOnly: true, slice: 8, fp8: 4.375 }),
)
GPUS.sort((a, b) => a.turn - b.turn)
export const ACCELERATORS: GPU[] = [
  ...GPUS,
  tpu('tpu-v2', 'TPU v2', 3, 16, 600, 45, 125, 240, 6.8, 4),
  tpu('tpu-v3', 'TPU v3', 6, 32, 900, 123, 200, 450, 10, 4),
  tpu('tpu-v4', 'TPU v4', 20, 32, 1200, 275, 600, 275, 12, 4),
  tpu('tpu-v5e', 'TPU v5e', 26, 16, 819, 197, 400, 200, 6, 1),
  tpu('tpu-v5p', 'TPU v5p', 28, 95, 2765, 459, 1200, 500, 17, 4),
  tpu('tpu-v6e', 'TPU v6e', 30, 32, 1638, 918, 800, 450, 14, 1),
  tpu('tpu7x', 'TPU 7x', 35, 192, 7380, 2307, 1200, 950, 38, 4),
  chip('trn1', 'Trainium', 22, 32, 820, 190, 384, 300, 0, 7, { family: 'Trn', cloudOnly: true, slice: 16 }),
  chip('trn2', 'Trainium2', 30, 96, 2900, 667, 1280, 650, 0, 16, {
    family: 'Trn',
    cloudOnly: true,
    slice: 16,
    fp8: 1299 / 667,
  }),
  chip('trn3', 'Trainium3', 34, 144, 4900, 671, 2560, 850, 0, 23, {
    family: 'Trn',
    cloudOnly: true,
    slice: 16,
    fp8: 2517 / 671,
  }),
  chip('ascend-910', 'Ascend 910', 9, 32, 1200, 256, 240, 310, 123000, 15, {
    family: 'NPU',
    precision: 'FP16',
  }),
  chip('ascend-910b', 'Ascend 910B', 25, 64, 1600, 320, 392, 400, 146000, 16, {
    family: 'NPU',
    milestone: 'ascend-cloud',
  }),
  chip('ascend-910c', 'Ascend 910C', 32, 128, 3200, 780, 392, 800, 244000, 25, {
    family: 'NPU',
    milestone: 'cloudmatrix',
  }),
].sort((a, b) => a.turn - b.turn)
export const familyOf = (g: GPU) => g.family ?? 'GPU'
export function deviceLock(g: GPU, count: number, cloud: boolean) {
  if (!count) return ''
  if (g.cloudOnly && !cloud) return tr('此型号仅开放云租', 'This chip is cloud-only')
  if (g.slice && count % g.slice !== 0)
    return tr('按 ' + g.slice + ' 颗一组租用', 'Rent in groups of ' + g.slice + ' chips')
  return ''
}

export const TECHS: Tech[] = [
  {
    id: 'causal',
    branch: 'architecture',
    get name() {
      return tr('自回归预训练', 'Autoregressive pretraining')
    },
    turn: 4,
    cost: 9,
    requires: [],
    get summary() {
      return tr(
        '用下一个词元作监督。Dense 与 MoE 综合能力 +3，代码 +2。',
        'Predict the next token. Dense and MoE models gain +3 capability and +2 coding.',
      )
    },
  },
  {
    id: 'masked',
    branch: 'architecture',
    get name() {
      return tr('掩码语言建模', 'Masked LM')
    },
    turn: 6,
    cost: 10,
    requires: [],
    get summary() {
      return tr(
        '双向建模补全掩码。Encoder 综合能力 +5，检索式服务更高效。',
        'Predict masked tokens from left and right context. Encoders gain +5 capability and serve retrieval requests faster.',
      )
    },
  },
  {
    id: 'swiglu',
    branch: 'architecture',
    get name() {
      return tr('SwiGLU 门控', 'SwiGLU gating')
    },
    turn: 11,
    cost: 18,
    requires: ['causal'],
    get summary() {
      return tr(
        '以门控前馈层提升参数效率。综合能力 +2，推理能力另 +1。',
        'Gated feedforward layers improve parameter efficiency. +2 capability and +1 reasoning.',
      )
    },
  },
  {
    id: 'moe',
    branch: 'architecture',
    get name() {
      return tr('稀疏专家 MoE', 'Sparse MoE')
    },
    turn: 13,
    cost: 24,
    requires: ['causal', 'ddp'],
    get summary() {
      return tr(
        '解锁 MoE。每个词元激活 30% 参数，显存仍须容纳全部专家。',
        'Unlocks MoE. Each token activates 30% of parameters, but all experts must fit in GPU memory.',
      )
    },
  },
  {
    id: 'rope',
    branch: 'architecture',
    get name() {
      return tr('旋转位置编码', 'RoPE')
    },
    turn: 16,
    cost: 19,
    requires: [],
    get summary() {
      return tr(
        '改善长距离依赖，解锁超过 4,096 的训练上下文。',
        'Rotary position embeddings improve long-range modeling and unlock training contexts beyond 4,096 tokens.',
      )
    },
  },
  {
    id: 'gqa',
    branch: 'architecture',
    get name() {
      return tr('分组查询 GQA', 'GQA')
    },
    turn: 24,
    cost: 27,
    requires: ['rope'],
    get summary() {
      return tr(
        '每四组查询共享一组键值。新生成模型的 KV 缓存缩至 1/4。',
        'Four query heads share one key-value head. New generative models need only 1/4 of the usual KV cache.',
      )
    },
  },
  {
    id: 'experts',
    branch: 'architecture',
    get name() {
      return tr('细粒度专家', 'Fine-grained experts')
    },
    turn: 27,
    cost: 34,
    requires: ['moe', 'swiglu'],
    get summary() {
      return tr(
        'MoE 激活比降至 16%，共享专家改善路由，降低跨卡传输损失。',
        'MoE activation drops to 16%. Shared experts improve routing and reduce cross-GPU communication overhead.',
      )
    },
  },
  {
    id: 'mla',
    branch: 'architecture',
    get name() {
      return tr('潜在注意力 MLA', 'MLA')
    },
    turn: 28,
    cost: 37,
    requires: ['gqa', 'flash'],
    get summary() {
      return tr(
        '联合压缩键值。新生成模型的 KV 缓存缩至标准多头的 1/10，取代 GQA。',
        'New generative models replace GQA with joint KV compression. The cache shrinks to 1/10 of a standard multi-head cache.',
      )
    },
  },
  {
    id: 'sparse',
    branch: 'architecture',
    get name() {
      return tr('稀疏注意力', 'Sparse attention')
    },
    turn: 33,
    cost: 45,
    requires: ['mla'],
    get summary() {
      return tr(
        '对超过 4K 的序列筛选高相关块，长上下文注意力开销和读取量下降。',
        'Beyond 4K tokens, attention selects the most relevant blocks to reduce computation and memory reads.',
      )
    },
  },
  {
    id: 'compress',
    branch: 'architecture',
    get name() {
      return tr('混合压缩注意力', 'Hybrid KV compression')
    },
    turn: 36,
    cost: 53,
    requires: ['sparse'],
    get summary() {
      return tr(
        '保留最近 2,048 个词元，较早的 KV 缓存再缩至 1/4。需训练新生成模型。',
        'Train a new generative model to keep the latest 2,048 tokens intact and compress older KV entries to 1/4 of their size.',
      )
    },
  },

  {
    id: 'checkpoint',
    branch: 'systems',
    get name() {
      return tr('激活重计算', 'Activation checkpointing')
    },
    turn: 0,
    cost: 8,
    requires: [],
    get summary() {
      return tr(
        '显存紧张时自动以额外 23% 计算换取约 65% 激活节省。',
        'When VRAM runs low, recompute activations automatically. Save about 65% of activation memory for 23% more compute.',
      )
    },
  },
  {
    id: 'mixed',
    branch: 'systems',
    get name() {
      return tr('自动混合精度', 'Mixed precision')
    },
    turn: 2,
    cost: 10,
    requires: [],
    get summary() {
      return tr(
        '适配半精度算子与损失缩放，提升支持 FP16 或 BF16 的卡的利用率。',
        'Half-precision kernels and loss scaling improve utilization on GPUs that support FP16 or BF16.',
      )
    },
  },
  {
    id: 'ddp',
    branch: 'systems',
    get name() {
      return tr('梯度通信重叠', 'Gradient sync overlap')
    },
    turn: 3,
    cost: 10,
    requires: [],
    get summary() {
      return tr(
        '反向传播时重叠通信，减少多卡同步损失，尤其利好慢互联。',
        'Overlap gradient transfers with backpropagation to reduce GPU sync delays, especially on slow links.',
      )
    },
  },
  {
    id: 'pipeline',
    branch: 'systems',
    get name() {
      return tr('流水线并行', 'Pipeline parallelism')
    },
    turn: 6,
    cost: 17,
    requires: ['ddp'],
    get summary() {
      return tr(
        '模型分片可跨越 8 卡，使用微批填充流水线，降低分片训练开销。',
        'Shard a model across more than 8 GPUs. Microbatches keep the pipeline busy and reduce training overhead.',
      )
    },
  },
  {
    id: 'zero',
    branch: 'systems',
    get name() {
      return tr('ZeRO 状态分片', 'ZeRO sharding')
    },
    turn: 10,
    cost: 21,
    requires: ['ddp', 'checkpoint'],
    get summary() {
      return tr(
        '解锁 ZeRO，全组分摊权重、梯度和优化器状态。通信与主机内存需求上升。',
        'ZeRO splits weights, gradients and optimizer states across GPUs, increasing traffic and host RAM use.',
      )
    },
  },
  {
    id: 'flash',
    branch: 'systems',
    get name() {
      return tr('FlashAttention', 'FlashAttention')
    },
    turn: 20,
    cost: 25,
    requires: ['mixed'],
    get summary() {
      return tr(
        '分块计算精确注意力，消除完整注意力矩阵的显存占用，提高长序列吞吐。',
        'Tiled attention avoids storing the full matrix in VRAM, speeding up long sequences without approximation.',
      )
    },
  },
  {
    id: 'quant',
    branch: 'systems',
    get name() {
      return tr('INT8 权重量化', 'INT8 quantization')
    },
    turn: 21,
    cost: 24,
    requires: ['mixed'],
    get summary() {
      return tr(
        '部署时压缩权重至约 1.06 字节/参数，减少显存与带宽占用，无需重训。',
        'Compress weights to about 1.06 bytes per parameter at deployment to save VRAM and bandwidth without retraining.',
      )
    },
  },
  {
    id: 'fp8',
    branch: 'systems',
    get name() {
      return tr('FP8 训练', 'FP8 training')
    },
    turn: 21,
    cost: 31,
    requires: ['mixed', 'checkpoint'],
    get summary() {
      return tr(
        '兼容芯片可启用 FP8 混合训练。增益随型号变化，计入缩放开销。',
        'Use mixed FP8 on supported chips. Gains depend on hardware and include scaling overhead.',
      )
    },
  },
  {
    id: 'speculate',
    branch: 'systems',
    get name() {
      return tr('推测解码', 'Speculative decoding')
    },
    turn: 22,
    cost: 34,
    requires: ['quant'],
    get summary() {
      return tr(
        '小模型起草、大模型验证。带宽受限时生成吞吐最多提升 23%，额外预留 8% 权重显存。',
        'A small model drafts tokens for a larger one to verify. Gain up to 23% throughput when bandwidth is tight. Weights use 8% more VRAM.',
      )
    },
  },
  {
    id: 'paging',
    branch: 'systems',
    get name() {
      return tr('PagedAttention', 'PagedAttention')
    },
    turn: 25,
    cost: 28,
    requires: ['flash'],
    get summary() {
      return tr(
        '动态分配 KV 块减少碎片，允许更高并发批次，旧模型也可获益。',
        'Allocate KV blocks on demand to reduce fragmentation and serve larger batches, even on existing models.',
      )
    },
  },

  {
    id: 'bpe',
    branch: 'data',
    get name() {
      return tr('子词词表', 'Subword vocabulary')
    },
    turn: 0,
    cost: 8,
    requires: [],
    get summary() {
      return tr(
        '定制领域分词器。综合能力 +2，语料处理成本下降 12%。',
        'A domain-specific tokenizer adds +2 capability and cuts data processing costs by 12%.',
      )
    },
  },
  {
    id: 'filter',
    branch: 'data',
    get name() {
      return tr('语料清洗', 'Corpus cleaning')
    },
    turn: 7,
    cost: 13,
    requires: ['bpe'],
    get summary() {
      return tr(
        '过滤低质量网页。网页语料能力 +3，其余 +1，安全 +4。',
        'Filter out low-quality web pages. +3 capability on web data and +1 on other data. +4 safety across all mixes.',
      )
    },
  },
  {
    id: 'multilingual',
    branch: 'data',
    get name() {
      return tr('多语种采样', 'Multilingual sampling')
    },
    turn: 10,
    cost: 18,
    requires: ['bpe'],
    get summary() {
      return tr(
        '温度采样平衡语种。综合能力 +2，Encoder 额外 +2。',
        'Temperature sampling balances languages. +2 capability for all models and an extra +2 for encoders.',
      )
    },
  },
  {
    id: 'code',
    branch: 'data',
    get name() {
      return tr('可执行代码语料', 'Code with tests')
    },
    turn: 17,
    cost: 21,
    requires: ['filter'],
    get summary() {
      return tr(
        '引入代码和单元测试。生成模型代码 +10，综合能力 +2。',
        'Train on executable code and unit tests. Generative models gain +10 coding and +2 capability.',
      )
    },
  },
  {
    id: 'dedup',
    branch: 'data',
    get name() {
      return tr('近似去重', 'Fuzzy deduplication')
    },
    turn: 17,
    cost: 21,
    requires: ['filter'],
    get summary() {
      return tr(
        '减少复读与泄漏。综合能力 +2，安全 +3，数据支出下降 15%。',
        'Remove near duplicates to reduce repetition and data leakage. +2 capability, +3 safety and 15% lower data costs.',
      )
    },
  },
  {
    id: 'scale',
    branch: 'data',
    get name() {
      return tr('计算最优配比', 'Optimal scaling')
    },
    turn: 19,
    cost: 22,
    requires: ['filter'],
    get summary() {
      return tr(
        '小规模消融优选配方。每激活参数达到 10 个词元时，综合能力加成升至 +3。',
        'Run small ablations to tune model and data size. At 10 tokens per active parameter, the capability bonus reaches +3.',
      )
    },
  },
  {
    id: 'synthetic',
    branch: 'data',
    get name() {
      return tr('合成指令数据', 'Synthetic instructions')
    },
    turn: 22,
    cost: 27,
    requires: ['dedup', 'sft'],
    get summary() {
      return tr(
        '解锁合成混合语料。提高推理与代码能力，缺少验证器时安全性受损。',
        'Unlocks the synthetic mix. Improves reasoning and coding but lowers safety without a process verifier.',
      )
    },
  },
  {
    id: 'curriculum',
    branch: 'data',
    get name() {
      return tr('分阶段退火', 'Staged annealing')
    },
    turn: 29,
    cost: 35,
    requires: ['scale', 'dedup'],
    get summary() {
      return tr(
        '训练后段增配高质量样本。精选与合成语料综合能力 +3，网页 +1。',
        'Use more high-quality samples late in training. +3 capability on curated or synthetic data and +1 on web data.',
      )
    },
  },
  {
    id: 'engram',
    branch: 'data',
    get name() {
      return tr('条件记忆 Engram', 'Engram')
    },
    turn: 35,
    cost: 46,
    requires: ['bpe', 'curriculum'],
    get summary() {
      return tr(
        '每卡主机内存至少 64 GB 时，为新模型预取查找表。综合能力 +2，推理另 +2。',
        'At 64 GB of host RAM per GPU or more, new models prefetch lookup tables. +2 capability and +2 reasoning.',
      )
    },
  },

  {
    id: 'finetune',
    branch: 'alignment',
    get name() {
      return tr('下游任务微调', 'Task fine-tuning')
    },
    turn: 3,
    cost: 9,
    requires: [],
    get summary() {
      return tr(
        '少量标注数据适配具体任务。Encoder 综合能力 +4，其余 +1。',
        'Adapt models to a task with a few labeled examples. +4 capability for encoders and +1 for other models.',
      )
    },
  },
  {
    id: 'retrieve',
    branch: 'alignment',
    get name() {
      return tr('检索增强 RAG', 'RAG')
    },
    turn: 12,
    cost: 17,
    requires: ['finetune'],
    get summary() {
      return tr(
        '以检索证据约束答案。Encoder 综合能力 +4，其余 +1，安全 +5。',
        'Ground answers in retrieved evidence. +4 capability for encoders, +1 for other models and +5 safety for all.',
      )
    },
  },
  {
    id: 'sft',
    branch: 'alignment',
    get name() {
      return tr('指令微调 SFT', 'Instruction SFT')
    },
    turn: 17,
    cost: 20,
    requires: ['finetune'],
    get summary() {
      return tr(
        '学习遵循指令。生成模型综合能力 +3，全路线安全 +6。',
        'Teach models to follow instructions. Generative models gain +3 capability. All models gain +6 safety.',
      )
    },
  },
  {
    id: 'cot',
    branch: 'alignment',
    get name() {
      return tr('思维链示范', 'Chain of thought')
    },
    turn: 19,
    cost: 22,
    requires: ['sft'],
    get summary() {
      return tr(
        '提供多步推导样例。生成模型推理能力 +9，综合能力 +2。',
        'Demonstrate multistep solutions. Generative models gain +9 reasoning and +2 capability.',
      )
    },
  },
  {
    id: 'rlhf',
    branch: 'alignment',
    get name() {
      return tr('人类反馈 RLHF', 'RLHF')
    },
    turn: 19,
    cost: 27,
    requires: ['sft'],
    get summary() {
      return tr(
        '学习人类偏好。生成模型综合能力 +2，安全 +15。',
        'Learn from human preferences. Generative models gain +2 capability and +15 safety.',
      )
    },
  },
  {
    id: 'dpo',
    branch: 'alignment',
    get name() {
      return tr('直接偏好优化', 'DPO')
    },
    turn: 24,
    cost: 26,
    requires: ['sft'],
    get summary() {
      return tr(
        '直接比较回答对，安全 +9。独立采用时综合能力 +2，已有 RLHF 时 +1。',
        'Compare response pairs directly. +9 safety and +2 capability. With RLHF, generative models gain +1 capability instead.',
      )
    },
  },
  {
    id: 'verify',
    branch: 'alignment',
    get name() {
      return tr('过程验证器', 'Process verifier')
    },
    turn: 24,
    cost: 31,
    requires: ['cot', 'code'],
    get summary() {
      return tr(
        '筛查错误中间步骤。推理 +5，安全 +5，消除合成语料安全惩罚。',
        'Catch errors in intermediate steps. +5 reasoning, +5 safety and no safety penalty for synthetic data.',
      )
    },
  },
  {
    id: 'grpo',
    branch: 'alignment',
    get name() {
      return tr('组相对策略优化', 'GRPO')
    },
    turn: 27,
    cost: 40,
    requires: ['verify'],
    get summary() {
      return tr(
        '生成模型按组内相对奖励优化。推理 +7，代码 +4，综合能力 +3。',
        'Use relative rewards within response groups. Generative models gain +7 reasoning, +4 coding and +3 capability.',
      )
    },
  },
  {
    id: 'reasoning',
    branch: 'alignment',
    get name() {
      return tr('推理时扩展', 'Test-time scaling')
    },
    turn: 29,
    cost: 43,
    requires: ['verify', 'grpo'],
    get summary() {
      return tr(
        '为复杂问题追加验证与采样。生成模型综合能力 +3，推理 +5，交付吞吐下降 20%。',
        'Sample and verify more answers on hard tasks. Generative models gain +3 capability and +5 reasoning. Throughput falls 20%.',
      )
    },
  },
]

export function researchCost(tech: Tech, turn: number): number {
  const lead = tech.turn - turn
  const percent = lead > 0 ? 100 + lead * 15 : Math.max(60, 100 + lead * 5)
  return Math.ceil((tech.cost * percent) / 100)
}

// Keep the original sandbox default for callers that do not pass a campaign mode.
export function canResearch(tech: Tech, turn: number, known: string[], historical = false): boolean {
  return (
    Number.isSafeInteger(turn) &&
    turn >= 0 &&
    !known.includes(tech.id) &&
    tech.turn <= turn + (historical ? 0 : 8) &&
    tech.requires.every(id => known.includes(id))
  )
}

export function quote(lab: Lab): Quote {
  const gpu = ACCELERATORS.find(row => row.id === lab.gpu)
  if (
    !gpu ||
    !Number.isSafeInteger(lab.count) ||
    lab.count <= 0 ||
    lab.count > MAX_CARDS ||
    !Number.isSafeInteger(lab.ram) ||
    lab.ram < 1 ||
    lab.ram > MAX_RAM ||
    (lab.turn !== undefined && (!Number.isSafeInteger(lab.turn) || lab.turn < 0))
  ) {
    return { purchase: 0, rental: 0, fullPower: 0, idlePower: 0 }
  }
  const age = Math.max(0, (lab.turn ?? gpu.turn) - gpu.turn)
  const purchase = gpu.cloudOnly
    ? 0
    : Math.round((gpu.price + 34 * lab.ram) * Math.max(0.45, 0.975 ** age) * lab.count)
  const rental = Math.round((gpu.hourly + 0.003 * lab.ram) * Math.max(0.5, 0.98 ** age) * 90 * 24 * lab.count)
  const fullPower = Math.round(
    (gpu.watts * 1.35 + 40 + lab.ram * 0.18) * 0.001 * 90 * 24 * 0.9 * 1.35 * lab.count,
  )
  return { purchase, rental, fullPower, idlePower: Math.round(fullPower * 0.24) }
}
