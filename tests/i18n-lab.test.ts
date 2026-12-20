import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { act, createGame } from '../src/game/engine'
import { getLocale, setLocale } from '../src/i18n'
import { estimate, evaluate, serve, START_PLAN, TECHS, type Lab } from '../src/lab'
import { describe, edges, nodes } from '../src/ui/research/tree'

const initial = getLocale()
afterEach(() => setLocale(initial))
const han = /\p{Script=Han}/u
const node = (id: string) => nodes.find(n => n.tech.id === id)!

test('实验室双语 · 已引用的 38 个节点和前置随语言切换，结构与数值保持一致', () => {
  setLocale('zh')
  const refs = TECHS.slice()
  const original = refs.map(t => ({ ...t, requires: [...t.requires] }))
  assert.equal(refs.length, 38)
  assert.equal(nodes.length, refs.length)
  assert.equal(edges.length, refs.flatMap(t => t.requires).length)
  setLocale('en')
  for (const [i, t] of refs.entries()) {
    const zh = original[i]
    assert.equal(TECHS[i], t)
    assert.equal(node(t.id).tech, t)
    assert.deepEqual(
      node(t.id).previous.map(p => p.id),
      zh.requires,
    )
    assert.deepEqual({ ...t, name: zh.name, summary: zh.summary }, zh)
    assert.match(t.name, /[A-Za-z]/)
    assert.match(t.summary, /[A-Za-z]/)
    assert.doesNotMatch(t.name + t.summary, han)
    assert.match(zh.summary, han)
    assert.notEqual(t.summary, zh.summary)
    if (han.test(zh.name)) assert.notEqual(t.name, zh.name)
  }
  assert.equal(node('mla').previous[0].name, 'GQA')
  setLocale('zh')
  assert.equal(node('mla').previous[0].name, '分组查询 GQA')
  assert.deepEqual(refs, original)
})

test('实验室双语 · 硬件、训练、部署的报错和提示随语言重算，结果数值相同', () => {
  const lab: Lab = { gpu: '1080ti', count: 1, ram: 32, tech: [], turn: 0 }
  const snapshot = () => {
    const plan = { ...START_PLAN, route: 'moe', data: 'synthetic', parallel: 'zero', context: 8192 } as const
    const model = evaluate(lab, { ...START_PLAN, params: 7 })
    const quantized = { ...lab, tech: ['quant', 'paging', 'gqa', 'speculate'] }
    return [
      estimate({ ...lab, gpu: 'b300', count: 0, ram: 0 }, plan),
      estimate({ ...lab, tech: ['checkpoint'] }, { ...START_PLAN, params: 0.38, tokens: 10, context: 2048 }),
      serve({ ...lab, ram: 7 }, model),
      serve(quantized, evaluate(quantized, START_PLAN)),
    ]
  }
  setLocale('zh')
  const original = snapshot()
  setLocale('en')
  const results = snapshot()
  for (const [i, result] of results.entries()) {
    const { errors, warnings } = original[i]
    assert.deepEqual({ ...result, errors, warnings }, original[i])
    assert.equal(result.errors.length, errors.length)
    assert.equal(result.warnings.length, warnings.length)
    assert.ok(errors.length + warnings.length > 0)
    for (const text of [...errors, ...warnings]) assert.match(text, han)
    for (const text of [...result.errors, ...result.warnings]) {
      assert.match(text, /[A-Za-z]/)
      assert.doesNotMatch(text, han)
    }
  }
  const errors = results[0].errors.join(' ')
  for (const id of ['moe', 'zero', 'synthetic', 'rope']) assert.ok(errors.includes(node(id).tech.name))
  assert.match(results[1].warnings.join(' '), /23%/)
  assert.match(results[2].errors.join(' '), /8 GB/)
  setLocale('zh')
  assert.deepEqual(snapshot(), original)
})

test('科技树双语 · 四种样式键稳定，禁用原因和状态切换，实际扣点与报价一致', () => {
  const start = createGame()
  const research = { type: 'research', id: 'checkpoint' } as const
  for (const locale of ['zh', 'en'] as const) {
    setLocale(locale)
    const result = act(start, research)
    assert.equal(result.ok, true)
    const game = result.game
    assert.deepEqual([game.points, game.ap, game.tech], [7, 2, ['checkpoint']])
    assert.equal(act(game, research).game, game)
    const entries = [
      describe(start, node('checkpoint')),
      describe({ ...start, turn: node('pipeline').tech.turn }, node('pipeline')),
      describe(game, node('bpe')),
      describe(game, node('checkpoint')),
    ]
    const keys = ['可研', '锁定', '待研', '已学']
    assert.deepEqual(
      entries.map(e => e.statusKey),
      keys,
    )
    assert.deepEqual(
      entries.map(e => e.status),
      locale === 'en' ? ['Ready', 'Locked', 'Pending', 'Researched'] : keys,
    )
    assert.equal(entries[0].cost, start.points - game.points)
    assert.ok(entries[1].reason.includes(node('ddp').tech.name))
    assert.match(entries[2].reason, locale === 'en' ? /1 more RP/ : /还差 1 科研点/)
    const exhausted = describe({ ...start, ap: 0 }, node('bpe'))
    assert.match(exhausted.reason, locale === 'en' ? /AP/ : /行动点/)

    const catchup = createGame()
    catchup.turn = 11
    catchup.age.grade = 'catchup'
    catchup.high.cards = 4
    const entry = describe(catchup, node('ddp'))
    assert.deepEqual([entry.base, entry.boost?.[1], entry.catching, entry.cost], [6, true, true, 3])
    const discounted = act(catchup, { type: 'research', id: 'ddp' })
    assert.equal(discounted.ok, true)
    assert.deepEqual([discounted.game.points, discounted.game.ap], [12, 2])
  }
})
