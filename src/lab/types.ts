import type { CorpusId } from './data'
/** 回合从 2017 Q2 = 0 开始。金额均为人民币元。 */
export type Family = 'GPU' | 'TPU' | 'NPU' | 'Trn'
export interface GPU {
  family?: Family
  /** Standard rental slice for special-purpose accelerators, expressed in chips. */
  slice?: number
  cloudOnly?: boolean
  milestone?: string
  fp8?: number
  id: string
  name: string
  turn: number
  /** 此游戏配置下的单卡显存 GB、显存带宽 GB/s、稠密峰值 TFLOP/s。 */
  vram: number
  bandwidth: number
  tf: number
  precision: 'FP32' | 'FP16' | 'BF16'
  /** 单机总双向互联 GB/s 的近似标称值。 */
  link: number
  watts: number
  /** 主机、机房摊入单卡的游戏初始采购价和云每小时单价，不含主机内存。 */
  price: number
  hourly: number
}

export type Branch = 'architecture' | 'systems' | 'data' | 'alignment'
export interface Tech {
  id: string
  name: string
  branch: Branch
  /** 论文或路线流行的参考季度。最多可提前八季自研。 */
  turn: number
  cost: number
  requires: string[]
  /** 具体机制与收益。 */
  summary: string
}

export interface Lab {
  gpu: string
  count: number
  /** 每卡配套主机内存 GB，推荐 16 / 32 / 64 / 128 / 256 / 512。 */
  ram: number
  tech: string[]
  /** 包括创始人的研究与工程人员数，默认 1。 */
  team?: number
  /** 为 true 时整组按季度租用，电费已包含。 */
  cloud?: boolean
  /** 可选，当季 turn。用于硬件折价与校验，未给出时按新发价。 */
  turn?: number
}

export type Route = 'encoder' | 'dense' | 'moe'
export type DataMix = 'web' | 'curated' | 'synthetic'
export type Parallel = 'dp' | 'shard' | 'zero'

export interface Plan {
  route: Route
  /** 总参数量 B，训练 tokens B，单序列上下文长度。MoE 填总参。 */
  params: number
  tokens: number
  context: number
  data: DataMix
  source?: CorpusId
  parallel: Parallel
}

export interface Quote {
  /** 整组一次性采购价、整季云租价（任选其一）、每季满载和空闲电费（自有）。 */
  purchase: number
  rental: number
  fullPower: number
  idlePower: number
}

export interface Estimate {
  ok: boolean
  errors: string[]
  warnings: string[]
  /** 激活参数 B，tokens / 激活参数，训练 FLOPs。 */
  active: number
  ratio: number
  flops: number
  /** 训练精度、每卡所需显存和内存 GB、计算利用率 0~1、整组有效 TFLOP/s。 */
  precision: string
  vram: number
  ram: number
  utilization: number
  tf: number
  /** 90 天为一季，进度比例允许 > 1，非法计划为 0。 */
  days: number
  quarters: number
  progress: number
  /** 全量训练的一次性数据支出、电费、云租、合计。云以 90 天整季计费。 */
  dataCost: number
  powerCost: number
  rentalCost: number
  totalCost: number
}

/** 已训练模型（可 JSON 序列化）。分数 0~100，均为模拟值。 */
export interface Model extends Plan {
  active: number
  quality: number
  reasoning: number
  coding: number
  safety: number
  tech: string[]
}

export interface Serving {
  ok: boolean
  errors: string[]
  warnings: string[]
  /** 推理精度、平均活跃上下文、单个序列的 KV GB、每卡峰值显存 GB、每副本批大小。 */
  precision: string
  context: number
  kv: number
  vram: number
  batch: number
  /** 选择的部署拓扑。memory 指显存读取带宽；可容纳的批大小另受显存约束。 */
  replicas: number
  cardsPerReplica: number
  bottleneck: 'memory' | 'compute' | 'invalid'
  /** 整组独占时有效吞吐、整季 token 容量和满载边际成本（元/百万 token）。 */
  tps: number
  capacity: number
  perMillion: number
}
