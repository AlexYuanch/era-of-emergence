import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ACCELERATORS,
  TECHS,
  MAX_CARDS,
  MAX_RAM,
  START_PLAN,
  canResearch,
  researchCost,
  quote,
  estimate,
  evaluate,
  serve,
} from '../src/lab'
import type { Lab, Plan } from '../src/lab'

const all = TECHS.map(t => t.id)
const starter = (patch: Partial<Lab> = {}): Lab => ({
  gpu: '1080ti',
  count: 1,
  ram: 16,
  turn: 0,
  tech: [],
  ...patch,
})
const lab = (patch: Partial<Lab> = {}): Lab => ({
  gpu: 'a100',
  count: 8,
  ram: 64,
  team: 10,
  turn: 26,
  tech: ['ddp', 'mixed', 'rope'],
  ...patch,
})
const recipe = (patch: Partial<Plan> = {}): Plan => ({
  ...START_PLAN,
  params: 7,
  tokens: 140,
  context: 4096,
  parallel: 'shard',
  ...patch,
})
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`)
function finiteRecord(result: object) {
  for (const [name, v] of Object.entries(result)) {
    if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${name} = ${v}`)
  }
}

test('科研 · 唯一标识，前置依赖无环，全部可按季度自研', () => {
  assert.equal(new Set(all).size, TECHS.length)
  assert.equal(new Set(ACCELERATORS.map(g => g.id)).size, ACCELERATORS.length)
  assert.equal(new Set(TECHS.map(t => t.branch)).size, 4)
  const known: string[] = []
  for (let turn = 0; turn <= 38; turn++) {
    for (const t of TECHS) {
      assert.ok(t.summary.length && t.cost > 0)
      if (canResearch(t, turn, known)) {
        assert.ok(t.requires.every(id => known.includes(id)))
        known.push(t.id)
        assert.equal(canResearch(t, turn, known), false)
      }
    }
  }
  assert.equal(known.length, TECHS.length)
  const mla = TECHS.find(t => t.id === 'mla')!
  assert.equal(canResearch(mla, mla.turn - 9, mla.requires), false)
  assert.equal(canResearch(mla, mla.turn - 8, mla.requires), true)
  assert.equal(canResearch(mla, mla.turn - 1, mla.requires, true), false)
  assert.equal(canResearch(mla, mla.turn, mla.requires, true), true)
  assert.equal(canResearch(mla, mla.turn, ['gqa']), false)
  assert.equal(researchCost(mla, mla.turn), mla.cost)
  assert.equal(researchCost(mla, mla.turn - 8), Math.ceil(mla.cost * 2.2))
  assert.equal(researchCost(mla, mla.turn + 10), Math.ceil(mla.cost * 0.6))
})

test('科研 · 50 万开局可当季训练并部署，工期与算力、吞吐单位一致', () => {
  const l = starter()
  const q = quote(l)
  const e = estimate(l, START_PLAN)
  assert.ok(e.ok && e.days > 2 && e.days < 5)
  assert.equal(e.quarters, 1)
  assert.equal(e.dataCost, 2960)
  assert.equal(e.ratio, 20)
  assert.ok(e.vram < 11 && e.ram <= 16)
  assert.ok(q.purchase + e.totalCost < 50_000)
  close(e.flops / (e.tf * 1e12 * 86400), e.days)
  close(e.days * e.progress, 90)
  const m = evaluate(l, START_PLAN)
  assert.equal(m.quality, 14)
  const s = serve(l, m)
  assert.ok(s.ok && s.tps > 0 && s.vram <= 11 && s.kv > 0)
  assert.equal(s.capacity, Math.floor(s.tps * 90 * 86400 * 0.72))
  close((s.perMillion * s.capacity) / 1e6, q.fullPower)
})

test('科研 · 上市前禁止训练或部署，老设备折价，电费与卡数同步', () => {
  const m = evaluate(starter(), START_PLAN)
  for (const g of ACCELERATORS) {
    const fresh = starter({ gpu: g.id, turn: g.turn, ram: 32, count: g.slice ?? 1, cloud: !!g.cloudOnly })
    const future = { ...fresh, turn: g.turn - 1 }
    if (g.turn > 0) {
      assert.equal(estimate(future, START_PLAN).ok, false)
      assert.equal(serve(future, m).ok, false)
    }
    assert.ok(estimate(fresh, START_PLAN).ok)
    assert.ok(serve(fresh, m).ok)
    const quoteNew = quote(fresh)
    const quoteOld = quote({ ...fresh, turn: 38 })
    if (g.cloudOnly) assert.equal(quoteNew.purchase, 0)
    else if (g.turn < 38) assert.ok(quoteOld.purchase < quoteNew.purchase)
    if (g.turn < 38) assert.ok(quoteOld.rental < quoteNew.rental)
    assert.ok(quoteNew.fullPower > quoteNew.idlePower && quoteNew.idlePower > 0)
    const expanded = quote({ ...fresh, count: fresh.count * 4 })
    assert.equal(expanded.purchase, quoteNew.purchase * 4)
    assert.ok(Math.abs(expanded.fullPower - quoteNew.fullPower * 4) <= 2)
  }
})

test('科研 · 非法集群和缺卡不产生服务、负成本或训练进度', () => {
  const model = evaluate(starter(), START_PLAN)
  const invalid: Partial<Lab>[] = [
    { gpu: 'made-up' },
    { count: 0 },
    { count: 0.5 },
    { count: -4 },
    { count: MAX_CARDS + 1 },
    { count: NaN },
    { count: Infinity },
    { count: Number.MAX_SAFE_INTEGER },
    { ram: 0 },
    { ram: NaN },
    { ram: Infinity },
    { ram: MAX_RAM + 1 },
    { turn: NaN },
  ]
  for (const patch of invalid) {
    const rig = starter(patch)
    const e = estimate(rig, START_PLAN)
    const s = serve(rig, model)
    assert.deepEqual(Object.values(quote(rig)), [0, 0, 0, 0])
    assert.ok(!e.ok && !s.ok && e.errors.length && s.errors.length)
    assert.ok(e.progress === 0 && s.capacity === 0 && s.tps === 0)
    finiteRecord(s)
    finiteRecord(e)
  }
})

test('科研 · 非法配方不产生可部署模型或非有限数值', () => {
  for (const n of [NaN, Infinity, -1, 0, 1e20]) {
    for (const field of ['params', 'tokens', 'context']) {
      const p = { ...START_PLAN, [field]: n }
      const l = starter()
      const e = estimate(l, p)
      const m = evaluate(l, p)
      const s = serve(l, m)
      assert.ok(!e.ok && !s.ok && m.quality === 0)
      finiteRecord(e)
      finiteRecord(m)
      finiteRecord(s)
    }
  }
  assert.ok(serve(starter(), evaluate(starter(), { ...START_PLAN, params: 0.0800007 })).ok)
})

test('科研 · 百万卡边界维持有限报价，服务容量使用安全整数', () => {
  const l = lab({ gpu: 'b300', turn: 38, count: MAX_CARDS, ram: MAX_RAM, tech: all })
  const p = recipe({ params: 0.001, tokens: 0.01, context: 64, route: 'encoder' })
  const q = quote(l)
  const e = estimate(l, p)
  const s = serve(l, evaluate(l, p))
  assert.ok(e.ok && s.ok)
  assert.ok(Object.values(q).every(n => Number.isSafeInteger(n) && n > 0))
  assert.equal(s.capacity, Number.MAX_SAFE_INTEGER)
  assert.ok(s.warnings.some(w => w.includes('计数上限')))
  finiteRecord(e)
  finiteRecord(s)
})

test('科研 · 技术门槛和单卡分片错误各有清晰提示', () => {
  const l = starter()
  for (const [patch, hint] of [
    [{ route: 'moe' }, 'MoE'],
    [{ data: 'synthetic' }, '合成'],
    [{ context: 8192 }, '旋转位置编码'],
    [{ parallel: 'shard' }, '两张'],
    [{ parallel: 'zero' }, 'ZeRO'],
  ] as const) {
    const e = estimate(l, { ...START_PLAN, ...patch })
    assert.ok(!e.ok && e.errors.some(message => message.includes(hint)))
  }
})

test('科研 · 数据并行不拼显存，权重分片与 ZeRO 可跨越单卡上限', () => {
  const l = lab({ count: 32, tech: ['ddp', 'zero', 'checkpoint', 'flash'] })
  const p = recipe({ params: 48, tokens: 960, context: 1024 })
  const dp = estimate(l, { ...p, parallel: 'dp' })
  const shard = estimate(l, p)
  const zero = estimate(l, { ...p, parallel: 'zero' })
  const pipeline = estimate({ ...l, tech: [...l.tech, 'pipeline'] }, p)
  assert.ok(!dp.ok && !shard.ok && zero.ok && pipeline.ok)
  assert.ok(dp.vram > shard.vram && shard.vram > zero.vram)
  assert.ok(shard.errors.some(message => message.includes('流水线')))
})

test('科研 · 主机内存、供数与重计算影响实际训练', () => {
  const l = starter({ ram: 32 })
  const p = { ...START_PLAN, params: 0.38, tokens: 10, context: 2048 }
  const noRecompute = estimate(l, p)
  const withRecompute = estimate({ ...l, tech: ['checkpoint'] }, p)
  assert.ok(!noRecompute.ok && withRecompute.ok)
  close(withRecompute.flops, noRecompute.flops * 1.23)
  const low = estimate(starter({ ram: 9 }), START_PLAN)
  const tight = estimate(starter({ ram: 10 }), START_PLAN)
  const roomy = estimate(starter({ ram: 32 }), START_PLAN)
  assert.ok(!low.ok && low.errors.some(s => s.includes('主机内存')))
  assert.ok(tight.ok && roomy.ok && tight.days > roomy.days)
  assert.ok(quote(starter({ ram: 32 })).purchase > quote(starter()).purchase)
})

test('科研 · 算法节省的是激活与通信，卡再快也不会直接改变模型评估', () => {
  const p = recipe({ context: 16384 })
  const a = lab()
  const b = lab({ tech: [...a.tech, 'flash'] })
  const c = lab({ tech: [...b.tech, 'fp8'] })
  const h = { ...c, gpu: 'h100' }
  assert.ok(!estimate(a, p).ok && estimate(b, p).ok)
  assert.equal(estimate(c, p).precision, 'BF16')
  assert.equal(estimate(h, p).precision, 'FP8')
  assert.ok(estimate(h, p).days < estimate(c, p).days)
  assert.deepEqual(evaluate(c, p), evaluate(h, p))
  assert.ok(estimate(lab({ tech: ['ddp'] }), recipe()).days < estimate(lab({ tech: [] }), recipe()).days)
})

test('科研 · 云租按整季，自有卡按实际满载工时，数据只计一次', () => {
  const rig = lab()
  const p = recipe({ tokens: 420 })
  const own = estimate(rig, p)
  const rent = estimate({ ...rig, cloud: true }, p)
  assert.ok(own.ok && rent.ok && own.quarters > 1)
  assert.equal(own.dataCost, rent.dataCost)
  assert.equal(own.rentalCost, 0)
  assert.equal(rent.powerCost, 0)
  assert.equal(rent.totalCost, rent.dataCost + quote(rig).rental * rent.quarters)
  assert.equal(own.totalCost, own.dataCost + Math.ceil((quote(rig).fullPower * own.days) / 90))
  const s = serve({ ...rig, cloud: true }, evaluate(rig, p))
  close((s.perMillion * s.capacity) / 1e6, quote(rig).rental)
})

test('科研 · MoE 按激活参数算训练，所有专家占用显存，低覆盖有代价', () => {
  const l = lab({ tech: ['moe', 'flash'] })
  const p = recipe({ route: 'moe', context: 2048 })
  const sparse = estimate(l, p)
  const dense = estimate(l, { ...p, route: 'dense' })
  const finer = estimate({ ...l, tech: ['moe', 'experts', 'flash'] }, p)
  close(sparse.active, p.params * 0.3)
  close(finer.active, p.params * 0.16)
  assert.ok(sparse.ok && finer.ok && dense.ok)
  assert.ok(finer.flops < sparse.flops && sparse.flops < dense.flops)
  assert.ok(finer.vram >= (p.params * 16) / l.count)
  const tiny = { ...p, tokens: 2 }
  assert.ok(estimate(l, tiny).warnings.some(w => w.includes('欠训')))
  assert.ok(evaluate(l, tiny).quality < evaluate(l, p).quality)
})

test('科研 · 数据质量、验证器、偏好训练改变成本和不同能力', () => {
  const l = lab({ tech: ['synthetic', 'filter', 'code', 'sft', 'scale'] })
  const web = recipe()
  const curated = recipe({ data: 'curated' })
  const synthetic = recipe({ data: 'synthetic' })
  const verified = { ...l, tech: [...l.tech, 'verify', 'rlhf'] }
  assert.ok(estimate(l, curated).dataCost > estimate(l, web).dataCost)
  assert.ok(evaluate(l, curated).quality > evaluate(l, web).quality)
  assert.ok(evaluate(l, synthetic).reasoning > evaluate(l, web).reasoning)
  assert.ok(evaluate(verified, synthetic).safety > evaluate(l, synthetic).safety)
  const ratings = [1, 5, 10, 20, 40, 80, 81, 160, 320].map(
    ratio => evaluate(l, { ...web, tokens: ratio * web.params }).quality,
  )
  assert.deepEqual(
    ratings,
    [...ratings].sort((x, y) => x - y),
  )
})

test('科研 · KV 按 GQA、MLA 与长序列压缩依次减少，旧模型架构保持不变', () => {
  const l = lab({ tech: ['rope', 'flash'] })
  const p = recipe({ context: 16384 })
  const model = evaluate(l, p)
  const plain = serve(l, model)
  const gqa = serve(l, evaluate({ ...l, tech: [...l.tech, 'gqa'] }, p))
  const mla = serve(l, evaluate({ ...l, tech: [...l.tech, 'gqa', 'mla'] }, p))
  const dual = serve(l, evaluate({ ...l, tech: [...l.tech, 'gqa', 'mla', 'compress'] }, p))
  close(gqa.kv, plain.kv / 4)
  close(mla.kv, plain.kv / 10)
  close(dual.kv, (mla.kv * (2048 + (8192 - 2048) / 4)) / 8192)
  assert.ok(plain.tps < gqa.tps && gqa.tps < mla.tps && mla.tps < dual.tps)
  l.tech.push('mla', 'gqa', 'compress', 'paging', 'quant')
  assert.deepEqual(model.tech, ['rope', 'flash'])
  const retrofit = serve(l, model)
  close(retrofit.kv, plain.kv)
  assert.equal(retrofit.precision, 'INT8')
  assert.ok(retrofit.batch > plain.batch && retrofit.tps > plain.tps)
  const encoder = serve(l, evaluate(l, { ...p, route: 'encoder' }))
  assert.ok(encoder.ok && encoder.kv === 0)
})

test('科研 · 条件记忆依赖真实每卡主机内存，发布后不能偷偷替换模型结构', () => {
  const lo = lab({ turn: 36, ram: 32, tech: ['engram', 'flash'] })
  const hi = { ...lo, ram: 64 }
  const p = recipe({ params: 3, tokens: 60 })
  const a = evaluate(lo, p)
  const b = evaluate(hi, p)
  assert.ok(!a.tech.includes('engram') && b.tech.includes('engram'))
  assert.equal(b.quality, a.quality + 2)
  assert.ok(serve(lo, a).ok && serve(hi, b).ok && !serve(lo, b).ok)
  assert.ok(!estimate(lo, b).ok && estimate(hi, b).ok)
  assert.ok(estimate(lo, p).warnings.some(w => w.includes('条件记忆')))
})

test('科研 · 终局长上下文训练与服务可行，缩减到单张消费卡会停服', () => {
  const l = lab({ turn: 38, ram: 128, tech: all, count: 2048, gpu: 'b300', team: 39 })
  const p = recipe({
    params: 400,
    tokens: 12000,
    context: 65536,
    data: 'curated',
    parallel: 'zero',
    route: 'moe',
  })
  const e = estimate(l, p)
  const m = evaluate(l, p)
  const s = serve(l, m)
  assert.ok(e.ok && e.days > 20 && e.days < 40)
  assert.ok(m.quality > 94 && m.quality < 100)
  assert.ok(s.ok && s.capacity > 1e12 && s.vram <= 270)
  const stranded = serve({ ...l, count: 1, gpu: '4090' }, m)
  assert.ok(!stranded.ok && stranded.capacity === 0)
})

test('科研 · 非整齐卡组可拆出合适副本，并报告推理瓶颈', () => {
  const l = lab({ gpu: '3090', count: 23, tech: ['quant', 'paging'] })
  const p = recipe({ params: 45, tokens: 1200 })
  const m = evaluate(l, p)
  const s = serve(l, m)
  assert.equal(s.bottleneck, 'memory')
  assert.equal(s.replicas, 2)
  assert.equal(s.cardsPerReplica, 11)
  assert.equal(serve(l, evaluate(l, { ...p, route: 'encoder' })).bottleneck, 'compute')
  const two = serve({ ...l, count: 2 }, m)
  assert.equal(two.bottleneck, 'invalid')
  assert.equal(two.replicas, 0)
  assert.equal(two.cardsPerReplica, 0)
})

test('科研 · 推测解码缓解带宽限制，计算饱和时回退', () => {
  const base = starter({ turn: 31, tech: ['quant', 'paging'] })
  const accelerated = { ...base, tech: [...base.tech, 'speculate'] }
  const plain = evaluate(base, START_PLAN)
  const grouped = evaluate({ ...base, tech: [...base.tech, 'gqa'] }, START_PLAN)
  const slow = serve(base, plain)
  assert.equal(slow.bottleneck, 'memory')
  close(serve(accelerated, plain).tps, slow.tps * 1.23)
  const fast = serve(base, grouped)
  assert.equal(fast.bottleneck, 'compute')
  const fallback = serve(accelerated, grouped)
  close(fallback.tps, fast.tps)
  assert.ok(fallback.warnings.some(w => w.includes('常规解码')))
})

test('科研 · 全型号、自回归和双向模型、不同规模的资源上限与扩容单调性', () => {
  const full = process.env.LAB_SWEEP === '1'
  const samples = [
    [0.001, 64],
    [0.08, 512],
    [0.3, 2048],
    [1.5, 2048],
    [7, 4096],
    [33, 8192],
    [70, 16384],
    [150, 32768],
    [405, 65536],
    [1600, 131072],
  ]
  const setups = [['rope', 'moe', 'zero'], all.filter(t => t !== 'paging' && t !== 'quant'), all]
  const sizes = full
    ? Array.from({ length: 128 }, (_, i) => i + 1)
    : [1, 2, 3, 4, 8, 9, 16, 23, 32, 64, 127, 128]
  for (const g of ACCELERATORS)
    for (const [params, context] of samples) {
      for (const route of ['encoder', 'dense', 'moe'] as const)
        for (const tech of setups) {
          const p = recipe({ route, params, context, tokens: params * 20, data: 'curated', parallel: 'zero' })
          let previousTrain = 0
          let previousTPS = 0
          for (const count of sizes) {
            if (count % (g.slice ?? 1)) continue
            const l = lab({ gpu: g.id, ram: 256, count, cloud: !!g.cloudOnly, team: 35, turn: 38, tech })
            const e = estimate(l, p)
            const m = evaluate(l, p)
            const s = serve(l, m)
            assert.ok(!e.ok || e.vram <= g.vram)
            assert.ok(!s.ok || (s.vram <= g.vram && s.replicas * s.cardsPerReplica <= count))
            assert.ok(s.tps >= previousTPS && e.tf >= previousTrain)
            assert.ok(
              [e.tf, e.vram, e.ram, s.tps, s.vram, m.quality].every(v => Number.isFinite(v) && v >= 0),
            )
            previousTrain = e.tf
            previousTPS = s.tps
          }
        }
    }
})
