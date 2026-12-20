import { sourceOf } from './data'
import { tr } from '../i18n'
import { ACCELERATORS, deviceLock, familyOf, MAX_CARDS, MAX_RAM, quote } from './catalog'
import type { Estimate, GPU, Lab, Model, Plan, Serving } from './types'

const DAY = 86400
const QUARTER = 90 * DAY
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const fixed = (n: number, digits = 2) => Number(n.toFixed(digits))
const finite = (n: number) => Number.isFinite(n) && n > 0

function hardware(lab: Lab, errors: string[]) {
  const gpu = ACCELERATORS.find(x => x.id === lab.gpu)
  if (lab.turn !== undefined && (!Number.isSafeInteger(lab.turn) || lab.turn < 0))
    errors.push(tr('季度编号无效。', 'Invalid quarter.'))
  if (!gpu) errors.push(tr('未知的芯片型号。', 'Unknown accelerator.'))
  else if (lab.turn !== undefined && lab.turn < gpu.turn)
    errors.push(tr('该芯片尚未上市。', 'This chip is not available yet.'))
  if (gpu) {
    const lock = deviceLock(gpu, lab.count, !!lab.cloud)
    if (lock) errors.push(lock)
  }
  const valid = Number.isSafeInteger(lab.count) && lab.count >= 1 && lab.count <= MAX_CARDS
  if (lab.count === 0)
    errors.push(tr('请先采购芯片或租用云集群。', 'Buy chips or rent a cloud cluster first.'))
  else if (!valid)
    errors.push(
      tr(`卡数须为 1–${MAX_CARDS} 的整数。`, `Chip count must be a whole number from 1 to ${MAX_CARDS}.`),
    )
  if (!Number.isSafeInteger(lab.ram) || lab.ram < 1 || lab.ram > MAX_RAM) {
    errors.push(
      tr(
        `每卡主机内存须为 1–${MAX_RAM} GB 的整数。`,
        `Set host RAM per chip to 1–${MAX_RAM} GB in whole GB.`,
      ),
    )
  }
  return {
    gpu: gpu ?? ACCELERATORS[0],
    count: valid ? lab.count : 1,
  }
}

function scaleErrors(plan: Plan): string[] {
  const errors: string[] = []
  if (!finite(plan.params) || plan.params < 0.001 || plan.params > 1e4)
    errors.push(tr('参数量须在 0.001–10,000 B 之间。', 'Set model size to 0.001–10,000 B parameters.'))
  if (!finite(plan.tokens) || plan.tokens < 1e-6 || plan.tokens > 1e6)
    errors.push(tr('训练词元须在 0.000001–1,000,000 B 之间。', 'Use 0.000001–1,000,000 B training tokens.'))
  if (!Number.isInteger(plan.context) || plan.context < 64 || plan.context > 131072)
    errors.push(
      tr('上下文须为 64–131,072 的整数。', 'Context length must be a whole number from 64 to 131,072.'),
    )
  return errors
}

/** 由非嵌入参数近似反推隐藏层宽度 D 和层数 L，采用 N ≈ 12LD²。 */
function shape(active: number) {
  const layers = clamp(Math.round(32 * (active / 7) ** 0.25), 6, 128)
  const width = Math.max(128, 128 * Math.round(Math.sqrt((active * 1e9) / (12 * layers)) / 128))
  return { layers, width, heads: Math.max(1, Math.round(width / 128)) }
}

function activeParams(plan: Plan, tech: string[]) {
  if (plan.route !== 'moe') return plan.params
  return fixed(plan.params * (tech.includes('experts') ? 0.16 : 0.3), 6)
}

/** 超过双卡的消费级互联按 PCIe 计算，节点间通信另行折损。 */
function linkSpeed(gpu: GPU, count: number) {
  if (count > 2 && gpu.id === '2080ti') return 32
  if (count > 2 && gpu.id === '3090') return 64
  return gpu.link
}

function attentionSpan(context: number, sparse: boolean) {
  return sparse && context > 4096 ? 4096 + (context - 4096) * 0.22 : context
}

/** 估计一份完整预训练计划。每季资源优先级由外部调度，API 无状态。 */
export function estimate(lab: Lab, plan: Plan): Estimate {
  const errors: string[] = []
  const warnings: string[] = []
  const { gpu, count } = hardware(lab, errors)
  const has = (id: string) => lab.tech.includes(id)
  const moe = plan.route === 'moe'
  const encoder = plan.route === 'encoder'
  const zero = plan.parallel === 'zero'
  const shard = plan.parallel === 'shard'
  if (!['dense', 'encoder', 'moe'].includes(plan.route))
    errors.push(tr('请选择架构。', 'Choose an architecture.'))
  if (!['web', 'curated', 'synthetic'].includes(plan.data))
    errors.push(tr('请选择语料。', 'Choose a training corpus.'))
  const source = sourceOf(plan)
  if (
    plan.source !== undefined &&
    (!source || source.mix !== plan.data || source.turn > (lab.turn ?? Infinity))
  )
    errors.push(tr('语料尚未公开或与配方不匹配。', 'Corpus unavailable or incompatible with this recipe.'))
  if (!['dp', 'shard', 'zero'].includes(plan.parallel))
    errors.push(tr('请选择并行方式。', 'Choose a parallelism strategy.'))
  errors.push(...scaleErrors(plan))
  if (plan.context > 4096 && !has('rope'))
    errors.push(tr('超过 4K 上下文需先研究旋转位置编码。', 'Research RoPE for contexts over 4K tokens.'))
  if (moe && !has('moe')) errors.push(tr('请先研究稀疏专家 MoE。', 'Research Sparse MoE first.'))
  if (zero && !has('zero')) errors.push(tr('请先研究 ZeRO 状态分片。', 'Research ZeRO sharding first.'))
  if ((shard || zero) && count < 2)
    errors.push(
      tr(
        '分片至少需要两张卡，单卡请选择数据并行。',
        'Sharding needs at least 2 chips. Use data parallelism on a single chip.',
      ),
    )
  if (plan.data === 'synthetic' && !has('synthetic'))
    errors.push(tr('请先研究合成指令数据。', 'Research Synthetic instructions first.'))

  // 非法表单仍显示有限值，以便在编辑过程中预览显存与数据需求。
  const params = finite(plan.params) ? clamp(plan.params, 0.001, 1e4) : 0.001
  const tokens = finite(plan.tokens) ? clamp(plan.tokens, 1e-6, 1e6) : 1e-6
  const context = finite(plan.context) ? clamp(plan.context, 64, 131072) : 512
  const active = activeParams({ ...plan, params }, lab.tech)
  const ratio = tokens / active
  const { layers, heads, width } = shape(active)
  const fp8 = has('fp8') && (!!gpu.fp8 || ['4090', 'h100', 'h200', 'b200', 'b300'].includes(gpu.id))
  const precision = fp8 ? (gpu.id === 'trn3' ? 'MXFP8' : 'FP8') : gpu.precision
  const flash = has('flash')
  const span = attentionSpan(context, has('sparse'))
  const pipeline = has('pipeline')
  const modelSplit = Math.min(count, pipeline ? 64 : 8)
  const stateSplit = zero ? count : shard ? modelSplit : 1
  const actSplit = shard ? modelSplit : zero ? Math.min(modelSplit, 8) : 1

  // 权重、梯度、Adam 状态等合计约 16 字节/参数。激活按每个微批一条序列。
  const state = (16 * params) / stateSplit
  const workspace = 0.72 + 0.015 * gpu.vram + (zero ? Math.min(4, (2 * params) / layers) : 0)
  const features = layers * context * width * (precision === 'FP32' ? 48 : fp8 ? 27 : 34)
  const matrix = flash ? 0 : layers * heads * context * span * (precision === 'FP32' ? 7 : 5)
  const activations = (features + matrix) / actSplit / 1e9
  const recompute = has('checkpoint') && workspace + state + activations > gpu.vram
  const vram = workspace + state + activations * (recompute ? 0.35 : 1)
  const staging = 8 + ((zero ? 4 : 2) * params) / stateSplit + Math.max(0, context / 4096 - 1)
  const cache = (plan.data === 'web' ? 1.25 : 1.8) * Math.log2(1 + tokens)
  // 已启动任务把实际架构写入模型快照，换卡不得移除原先启用的查找表。
  const frozenEngram = 'tech' in plan && Array.isArray(plan.tech) && plan.tech.includes('engram')
  const engram = frozenEngram || (has('engram') && lab.ram >= 64)
  const ram = Math.max(engram ? 64 : 0, Math.ceil(staging + cache))
  if (vram > gpu.vram) {
    const tip =
      !flash && matrix > features
        ? tr('缩短上下文或研究 FlashAttention', 'Shorten the context or research FlashAttention')
        : !has('checkpoint') && workspace + state + activations * 0.35 <= gpu.vram
          ? tr('研究激活重计算', 'Research Activation checkpointing')
          : plan.parallel === 'dp'
            ? tr('改用模型分片或缩小参数量', 'Shard the model or use fewer parameters')
            : shard && !pipeline && count >= 8
              ? tr('研究流水线并行或 ZeRO', 'Research Pipeline parallelism or ZeRO sharding')
              : zero && actSplit === 8 && vram - state >= gpu.vram
                ? tr('缩短上下文或改用大显存卡', 'Shorten the context or use chips with more VRAM')
                : shard && modelSplit === 64
                  ? tr('改用 ZeRO 或缩小模型', 'Switch to ZeRO or use a smaller model')
                  : tr('增加卡数或缩小模型', 'Add chips or use a smaller model')
    const required = Math.ceil(vram * 100) / 100
    errors.push(
      tr(
        `单卡显存需 ${required} GB，超过 ${gpu.vram} GB。请${tip}。`,
        `Each chip needs ${required} GB of VRAM but has ${gpu.vram} GB. ${tip}.`,
      ),
    )
  }
  if (lab.ram < ram)
    errors.push(
      tr(
        `每卡主机内存需 ${ram} GB，当前 ${lab.ram} GB。`,
        `Each chip needs ${ram} GB of host RAM but has ${lab.ram} GB.`,
      ),
    )
  if (recompute && vram <= gpu.vram)
    warnings.push(
      tr(
        '已启用激活重计算，避免显存溢出，计算量增加 23%。',
        'Activation checkpointing keeps the run within VRAM at the cost of 23% more compute.',
      ),
    )
  if (ratio < 10)
    warnings.push(
      tr(
        '每激活参数不足 10 个词元，缩小模型或增加训练数据。',
        'Fewer than 10 tokens per active parameter. Use a smaller model or more training data.',
      ),
    )
  if (ratio > 80)
    warnings.push(
      tr(
        '词元配比偏高，继续增加数据的能力收益递减。',
        'At this token-to-parameter ratio, more data brings diminishing returns.',
      ),
    )
  if (moe && tokens / params < 4)
    warnings.push(
      tr(
        '每位专家看到的样本有限，扩充数据可降低路由欠训。',
        'Each expert sees too few examples. Add data to improve router training.',
      ),
    )
  if (plan.data === 'synthetic' && !has('verify'))
    warnings.push(
      tr(
        '合成数据缺少过程验证，模型安全评分下降。',
        'Without process verification, synthetic data lowers the safety score.',
      ),
    )
  if (shard && !pipeline && count > 8)
    warnings.push(
      tr(
        '当前最多 8 卡分一份权重，余卡用于数据并行。',
        'Weights span up to 8 chips per replica. The rest use data parallelism.',
      ),
    )
  if (has('engram') && !engram)
    warnings.push(
      tr('每卡主机内存不足 64 GB，条件记忆未启用。', 'Engram is disabled below 64 GB of host RAM per chip.'),
    )
  const recommended = Math.ceil((staging + cache) * 1.5)
  if (lab.ram >= ram && lab.ram < recommended)
    warnings.push(
      tr('主机数据缓存紧张，增配内存可改善供数。', 'Limited cache space slows data loading. Add host RAM.'),
    )

  // 6ND 主项，另外计入随上下文增长的非参数注意力与路由操作。
  const attention = 12 * layers * width * span * (encoder ? 1 : 0.5)
  const flops = (6 * active * 1e9 + attention) * tokens * 1e9 * (moe ? 1.045 : 1) * (recompute ? 1.23 : 1)
  const team = finite(lab.team ?? 1) ? (lab.team ?? 1) : 1
  const base =
    0.255 +
    Math.min(0.095, Math.log2(team) * 0.018) +
    (has('mixed') && gpu.precision !== 'FP32' ? 0.1 : 0) +
    (flash ? 0.085 : 0)
  const feed = finite(lab.ram) ? clamp(lab.ram / recommended, 0.48, 1) : 0.48
  const traffic =
    Math.min(3, Math.log2(count)) * 0.064 * (300 / linkSpeed(gpu, count)) ** 0.52 +
    Math.max(0, Math.log2(count / 8)) * 0.068
  const sync = traffic * (has('ddp') ? 0.6 : 1) * (zero ? 1.52 : shard ? (pipeline ? 1.1 : 1.4) : 0.85)
  const routeLoss = moe ? (has('experts') ? 0.9 : 0.76) : 1
  const occupancy = Math.min(1, (((0.25 + active) * 512) / count) ** 0.24)
  const platform = familyOf(gpu)
  const runtime =
    platform === 'TPU' ? (moe ? 0.9 : 1.12) : platform === 'NPU' ? (has('ddp') ? 0.96 : 0.82) : 1
  const utilization =
    (runtime * base * feed * routeLoss * occupancy * (fp8 ? 0.82 : 1) * (shard && !pipeline ? 0.88 : 1)) /
    (1 + sync)
  const tf = count * gpu.tf * utilization * (fp8 ? (gpu.fp8 ?? 2) : 1)
  const days = flops / (tf * 1e12 * DAY)
  const quarters = Math.ceil(days / 90)
  const tariff = quote(lab)
  const dataRate = plan.data === 'web' ? 1850 : plan.data === 'curated' ? 16800 : 8600
  const dataCost = Math.ceil(
    tokens * dataRate * (source?.rate ?? 1) * (has('bpe') ? 0.88 : 1) * (has('dedup') ? 0.85 : 1),
  )
  const rentalCost = lab.cloud ? quarters * tariff.rental : 0
  const powerCost = lab.cloud ? 0 : Math.ceil(tariff.fullPower * (days / 90))
  const ok = errors.length === 0
  if (ok && quarters > 4)
    warnings.push(
      tr(
        '独占集群也需要一年以上，优先尝试较小规模或扩容。',
        'Training takes over a year on the full cluster. Try a smaller run or add chips.',
      ),
    )
  return {
    ok,
    errors,
    warnings,
    active,
    ratio,
    flops,
    precision,
    vram,
    ram,
    utilization: ok ? utilization : 0,
    tf: ok ? tf : 0,
    days: ok ? days : 0,
    quarters: ok ? quarters : 0,
    progress: ok ? 90 / days : 0,
    dataCost,
    powerCost: ok ? powerCost : 0,
    rentalCost: ok ? rentalCost : 0,
    totalCost: ok ? dataCost + powerCost + rentalCost : dataCost,
  }
}

/**
 * 分数是游戏的效用刻度，不对应任何真实基准。硬件只改变成本与工期。
 * 单独允许预评估；是否能训练始终由 estimate().ok 决定。
 */
export function evaluate(lab: Lab, plan: Plan): Model {
  // 保存真正参与训练的架构。低内存训练不会给发布后的模型补上条件记忆。
  const tech = lab.tech.filter(id => id !== 'engram' || lab.ram >= 64)
  const has = (id: string) => tech.includes(id)
  if (scaleErrors(plan).length) {
    return {
      ...plan,
      params: 0,
      tokens: 0,
      context: 0,
      active: 0,
      quality: 0,
      reasoning: 0,
      coding: 0,
      safety: 0,
      tech,
    }
  }
  const encoder = plan.route === 'encoder'
  const moe = plan.route === 'moe'
  const active = activeParams(plan, lab.tech)
  const ratio = plan.tokens / active
  const web = plan.data === 'web'
  const synthetic = plan.data === 'synthetic'
  const ability = active * (moe ? (has('experts') ? 2.85 : 1.75) : 1)
  const data = plan.tokens / 20
  // 两者取调和均值，小模型过训仍有微弱收益。低覆盖的稀疏模型受到额外惩罚。
  const scale = (2 * ability * data) / (ability + data)
  const base =
    14 +
    12.4 * Math.log10(scale / 0.08) +
    clamp(Math.log2(data / ability), -5, 5) * 0.6 -
    (moe ? Math.max(0, Math.log2((4 * plan.params) / plan.tokens)) * 1.6 : 0)
  const corpus =
    (web ? 0 : synthetic ? 4 : 5) +
    (has('bpe') ? 2 : 0) +
    (has('filter') ? (web ? 3 : 1) : 0) +
    (has('multilingual') ? (encoder ? 4 : 2) : 0) +
    (has('dedup') ? 2 : 0) +
    (has('scale') ? 3 * Math.min(1, ratio / 10) : 0) +
    (has('engram') ? 2 : 0) +
    (has('curriculum') ? (web ? 1 : 3) : 0)
  const context = clamp(Math.log2(plan.context / 512) * (has('rope') ? 0.85 : 0.38), -1.5, 5)
  const common =
    (has('swiglu') ? 2 : 0) +
    (has('finetune') ? (encoder ? 4 : 1) : 0) +
    (has('retrieve') ? (encoder ? 4 : 1) : 0) +
    (has('dpo') ? (!encoder && has('rlhf') ? 1 : 2) : 0)
  const specialized = encoder
    ? has('masked')
      ? 5
      : 0
    : (has('causal') ? 3 : 0) +
      (has('sft') ? 3 : 0) +
      (has('code') ? 2 : 0) +
      (has('rlhf') ? 2 : 0) +
      (has('cot') ? 2 : 0) +
      (has('grpo') ? 3 : 0) +
      (has('reasoning') ? 3 : 0)
  const source = sourceOf(plan)
  const raw = base + corpus + common + context + specialized + (source?.skill ?? 0)
  const score = (value: number) => fixed(clamp(value, 0, 100), 1)
  // 对高分段压缩，避免所有大模型轻易同分。
  const quality = score(raw <= 88 ? raw : 88 + 12 * (1 - Math.exp(-(raw - 88) / 11)))
  const safety = score(
    21 +
      quality * 0.33 +
      (encoder ? 12 : 0) +
      (has('filter') ? 4 : 0) +
      (has('dedup') ? 3 : 0) +
      (has('sft') ? 6 : 0) +
      (has('retrieve') ? 5 : 0) +
      (has('verify') ? 5 : synthetic ? -9 : 0) +
      (has('rlhf') && !encoder ? 15 : 0) +
      (has('dpo') ? 9 : 0) +
      (plan.data === 'curated' ? 3 : 0) +
      (source?.safety ?? 0),
  )
  const reasoning = score(
    quality * (encoder ? 0.66 : 0.76) +
      (has('swiglu') ? 1 : 0) +
      (has('verify') ? 5 : 0) +
      (synthetic ? 4 : 0) +
      (has('engram') ? 2 : 0) +
      (encoder ? 0 : (has('cot') ? 9 : 0) + (has('grpo') ? 7 : 0) + (has('reasoning') ? 5 : 0)),
  )
  const coding = score(
    quality * (encoder ? 0.5 : 0.83) +
      (synthetic ? 4 : 0) +
      (encoder ? 0 : (has('causal') ? 2 : 0) + (has('code') ? 10 : 0) + (has('grpo') ? 4 : 0)),
  )
  return { ...plan, active, quality, reasoning, coding, safety, tech }
}

/**
 * 选择吞吐最大的可行部署方案。推理优化可热更新，GQA、MLA 等跟随训练快照。
 * 遍历可行的整组副本数，同时校验显存、算力和带宽。
 */
export function serve(lab: Lab, model: Model): Serving {
  const errors: string[] = []
  const warnings: string[] = []
  const { gpu, count } = hardware(lab, errors)
  const has = (id: string) => lab.tech.includes(id)
  const built = (id: string) => model.tech.includes(id)
  const encoder = model.route === 'encoder'
  const moe = model.route === 'moe'
  const paged = !encoder && has('paging')
  const precision = has('quant') ? 'INT8' : gpu.precision
  if (scaleErrors(model).length || !finite(model.active) || model.active > model.params) {
    errors.push(
      tr(
        '模型参数或上下文无效，请检查训练配方。',
        'Invalid model parameters or context length. Check the training plan.',
      ),
    )
    return {
      ok: false,
      errors,
      warnings,
      precision,
      context: 0,
      kv: 0,
      vram: 0,
      batch: 0,
      replicas: 0,
      cardsPerReplica: 0,
      bottleneck: 'invalid',
      tps: 0,
      capacity: 0,
      perMillion: 0,
    }
  }
  const bytes = gpu.precision === 'FP32' ? 4 : 2
  const weights = model.params * (has('quant') ? 1.06 : bytes)
  const { layers, width } = shape(model.active)
  const context = Math.ceil(model.context / 2)
  const span = attentionSpan(context, built('sparse'))
  const kvRatio = built('mla') ? 0.1 : built('gqa') ? 0.25 : 1
  const retained = built('compress') ? Math.min(context, 2048) + Math.max(0, context - 2048) / 4 : context
  const kv = encoder ? 0 : (2 * layers * width * retained * bytes * kvRatio) / 1e9
  const workspace = 0.65 + 0.024 * gpu.vram
  const perSeq = encoder ? (context * width * bytes * 9) / 1e9 : kv * (paged ? 1.045 : 1.46)
  const minVram = workspace + (weights + perSeq) / count
  let best = { tps: 0, batch: 0, vram: minVram, spec: false, replicas: 0, split: 0, memory: false }
  const maxBatch = encoder ? 64 : paged ? 64 : 12
  const specOptions = has('speculate') && !encoder ? [false, true] : [false]
  // 同样数量的副本下，给每份副本分配更多卡总吞吐不会下降。
  // 按 floor(卡数 / 分片数) 相同的区间分组，O(√n) 覆盖非二次幂卡组。
  for (let first = 1; first <= count;) {
    const replicas = Math.floor(count / first)
    const split = Math.floor(count / replicas)
    first = split + 1
    const link = linkSpeed(gpu, split)
    const comm =
      1 / (1 + 0.08 * Math.log2(split) * Math.sqrt(500 / link) + 0.15 * Math.max(0, Math.log2(split / 8)))
    const cards = split * replicas
    for (const spec of specOptions) {
      const footprint = weights * (spec ? 1.08 : 1)
      const batch = Math.min(maxBatch, Math.floor(((gpu.vram - workspace) * split - footprint) / perSeq))
      if (batch < 1) continue
      const vram = workspace + (footprint + batch * perSeq) / split
      const operations = 2 * model.active * 1e9 + 4 * layers * width * span
      // 推测解码合并读取，但草稿与验证会额外消耗算力。计算饱和时自动回退。
      const compute = ((gpu.tf * 1e12 * (encoder ? 0.45 : 0.31)) / operations) * (spec ? 0.92 : 1)
      // 同一批次内专家集合部分重叠，批量越大，权重读取越接近全参。
      const loaded = moe ? 1 - (1 - model.active / model.params) ** batch : 1
      const reads = encoder
        ? weights / (batch * context) + (8 * layers * width * bytes) / 1e9
        : (weights * loaded) / batch + kv * (span / context)
      const bandwidth = ((gpu.bandwidth * (has('flash') ? 0.61 : 0.5)) / reads) * (spec ? 1.23 : 1)
      const tps =
        Math.min(compute, bandwidth) *
        cards *
        comm *
        (encoder && built('masked') ? 1.15 : 1) *
        (!encoder && built('reasoning') ? 0.8 : 1) *
        (moe ? (built('experts') ? 0.91 : 0.81) : 1)
      if (tps > best.tps) best = { tps, batch, vram, spec, replicas, split, memory: bandwidth <= compute }
    }
  }
  if (best.batch === 0) {
    const required = Math.ceil(minVram * 100) / 100
    errors.push(
      tr(
        `单路服务至少需要每卡 ${required} GB 显存，请扩容或压缩权重。`,
        `Serving one request needs at least ${required} GB of memory per chip. Add chips or compress the weights.`,
      ),
    )
  }
  if (lab.ram < 8)
    errors.push(
      tr('部署需要每卡至少 8 GB 主机内存。', 'Deployment requires at least 8 GB of host RAM per chip.'),
    )
  else if (built('engram') && lab.ram < 64)
    errors.push(
      tr(
        '当前模型启用了条件记忆，部署需每卡 64 GB 主机内存。',
        'This model uses Engram and needs 64 GB of host RAM per chip for deployment.',
      ),
    )
  if (best.batch && best.batch <= 3 && !encoder)
    warnings.push(
      tr(
        'KV 或权重占满显存，低并发限制服务吞吐。',
        'The KV cache or weights fill VRAM, limiting concurrency and throughput.',
      ),
    )
  if (has('speculate') && !best.spec && !encoder && best.batch)
    warnings.push(
      tr(
        '草稿模型的开销抵消了加速收益，本次自动采用常规解码。',
        'Using standard decoding because draft model overhead cancels the speedup.',
      ),
    )
  const ok = errors.length === 0
  const tps = ok ? best.tps : 0
  const capacity = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(tps * QUARTER * 0.72))
  if (capacity === Number.MAX_SAFE_INTEGER)
    warnings.push(
      tr('季度词元容量已达到模拟器计数上限。', 'Quarterly token capacity has reached the simulation limit.'),
    )
  const tariff = quote(lab)
  const cost = lab.cloud ? tariff.rental : tariff.fullPower
  return {
    ok,
    errors,
    warnings,
    precision,
    context,
    kv,
    batch: ok ? best.batch : 0,
    vram: best.vram,
    replicas: ok ? best.replicas : 0,
    cardsPerReplica: ok ? best.split : 0,
    bottleneck: ok ? (best.memory ? 'memory' : 'compute') : 'invalid',
    tps,
    capacity,
    perMillion: capacity ? (cost * 1e6) / capacity : 0,
  }
}
