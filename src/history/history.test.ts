import test from 'node:test'
import assert from 'node:assert/strict'
import { history } from './index'

const records = new Map(history.map(e => [e.id, e]))

test('行业史 · 39 个季度连续覆盖，日期按公历归属，不受本地时区影响', () => {
  assert.equal(records.size, history.length)
  assert.equal(history[0].id, 'transformer')
  assert.equal(history[0].date, '2017-06-12')
  const turns = new Set<number>()
  let previous = ''
  for (const e of history) {
    assert.match(e.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(e.date >= previous, e.id)
    previous = e.date
    const date = new Date(e.date + 'T00:00:00Z')
    assert.equal(date.toISOString().slice(0, 10), e.date)
    const months = (date.getUTCFullYear() - 2017) * 12 + date.getUTCMonth() - 3
    assert.equal(e.turn, Math.floor(months / 3), e.id)
    turns.add(e.turn)
  }
  assert.deepEqual(
    [...turns],
    Array.from({ length: 39 }, (_, i) => i),
  )
})

test('行业史 · 史实有公开来源，游戏影响有独立分级', () => {
  for (const e of history) {
    assert.ok(e.actor.trim() && e.title.trim() && e.body.trim(), e.id)
    assert.ok([1, 2, 3].includes(e.strength), e.id)
    if (e.simulated) continue
    assert.ok(e.date <= '2026-12-20', e.id)
    const url = new URL(e.url)
    assert.equal(url.protocol, 'https:', e.id)
    assert.equal(url.username + url.password, '', e.id)
    assert.doesNotMatch(url.search, /(?:utm_|trk=|token=|access_key=)/i)
  }
  assert.deepEqual([...new Set(history.map(e => e.impact))].sort(), [
    'capital',
    'demand',
    'efficiency',
    'open',
    'quality',
    'regulation',
    'supply',
    'talent',
  ])
})

test('行业史 · 五条模型路线保留各代发布，区分模型公开与后续技术报告', () => {
  const checkpoints = {
    OpenAI: ['gpt', 'gpt-2', 'gpt-3', 'chatgpt', 'gpt-4', 'gpt-4o', 'o1', 'gpt-5', 'gpt-6', 'gpt-63'],
    Zhipu: ['glm-130b', 'chatglm', 'chatglm2', 'chatglm3', 'glm-4', 'glm-45', 'glm-5', 'glm-54'],
    Moonshot: ['kimi', 'kimi-2m', 'kimi-k15', 'kimi-k2', 'kimi-k25', 'kimi-k26', 'kimi-k3', 'kimi-k31'],
    Anthropic: [
      'claude',
      'claude-2',
      'claude-3',
      'claude-35',
      'claude-37',
      'claude-4',
      'opus-5',
      'sonnet-55',
    ],
    DeepSeek: [
      'deepseek-67b',
      'deepseek-v2',
      'deepseek-v25',
      'deepseek-v3',
      'deepseek-r1',
      'deepseek-v31',
      'deepseek-v32',
      'deepseek-v4',
      'deepseek-v41',
    ],
  }
  for (const [actor, ids] of Object.entries(checkpoints)) {
    let date = ''
    for (const id of ids) {
      const e = records.get(id)
      assert.ok(e, id)
      assert.equal(e.actor, actor, id)
      assert.equal(e.kind, 'model', id)
      assert.ok(e.date > date, id)
      date = e.date
    }
  }
  assert.equal(records.get('deepseek-v2')?.date, '2024-05-06')
  assert.equal(records.get('claude-35')?.date, '2024-06-20')
  assert.equal(records.get('deepseek-v3')?.date, '2024-12-26')
  assert.equal(records.get('deepseek-r1')?.date, '2025-01-20')
})

test('行业史 · KV 共享、分页、压缩、分层和前缀复用都能触发效率竞争', () => {
  for (const id of [
    'mqa',
    'gqa',
    'pagedattention',
    'deepseek-v2',
    'mooncake',
    'deepseek-disk-cache',
    'gpt-6-cache',
  ]) {
    assert.equal(records.get(id)?.impact, 'efficiency', id)
  }
})
