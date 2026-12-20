import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { rivalValue } from '../src/finance'
import { act, createGame } from '../src/game/engine'
import type { Game, Release } from '../src/game/types'
import {
  activeEvents,
  actorName,
  alias,
  archiveMatch,
  benchmark,
  competitors,
  defenseStage,
  effectText,
  effects,
  events,
  protectedBy,
} from '../src/game/world'
import { history, type Milestone } from '../src/history'
import { setLocale } from '../src/i18n'
import { localizeEvent } from '../src/i18n/history'
import { START_PLAN } from '../src/lab'
import { Response } from '../src/ui/news/Response'

const event = (id: string) => history.find(e => e.id === id)!
const rival = (turn: number, actor: string) => competitors(turn).find(r => r.actor === actor)!
const markup = (game: Game, item: Milestone) =>
  renderToStaticMarkup(
    createElement(Response, {
      item,
      game,
      dispatch: a => act(game, a),
      open: () => {},
      close: () => {},
    }),
  )

test('开局只展示当时的研究活动，系列、公司和技术按公开节点出现', () => {
  assert.deepEqual(
    competitors(0).map(x => x.actor),
    ['OpenAI', 'Google'],
  )
  assert.equal(rival(0, 'Google').family, 'Transformer')
  assert.equal(rival(3, 'OpenAI').family, 'AI')
  assert.equal(rival(4, 'OpenAI').family, 'GTP')
  assert.equal(actorName('Meta', 17), 'Faceblok AI')
  assert.equal(actorName('Meta', 18), 'Mtea')
  assert.equal(rival(9, 'Meta').family, 'RoBRETa')
  assert.equal(rival(15, 'Anthropic'), undefined)
  assert.equal(rival(16, 'Anthropic').family, 'AI')
  assert.equal(rival(22, 'Anthropic').family, 'Constitutional AI')
  assert.equal(rival(23, 'Anthropic').family, 'Cdelau')
  assert.equal(rival(20, 'Zhipu'), undefined)
  assert.deepEqual(
    rival(21, 'Zhipu').records.map(e => e.id),
    ['glm', 'glm-130b'],
  )
  for (const [actor, turn] of [
    ['Alibaba', 25],
    ['Mistral', 25],
    ['Moonshot', 26],
    ['DeepSeek', 26],
  ] as const) {
    assert.equal(rival(turn - 1, actor), undefined)
    assert.ok(rival(turn, actor))
  }
  assert.equal(rival(26, 'Google').family, 'Gemni')
  assert.equal(rival(28, 'DeepSeek').family, 'DeekSeep-V2')
  assert.match(rival(28, 'DeepSeek').style, /MLA/)
  for (let turn = 0; turn <= 38; turn++)
    for (const r of competitors(turn)) {
      assert.ok(r.records.every(e => e.turn <= turn))
      if (turn < 26) assert.doesNotMatch(r.family, /Gemni|Miki|DeekSeep/)
      if (turn < 28) assert.doesNotMatch(r.style, /MLA/)
    }
})

test('中英文原文均可通过化名、变体、技术名和日期检索', () => {
  try {
    for (const locale of ['zh', 'en'] as const) {
      setLocale(locale)
      for (const [id, q] of [
        ['gpt-4o', 'gTp 4O'],
        ['chatglm2', 'GML'],
        ['kimi-k2', 'Miki'],
        ['claude-3', 'CDELAU'],
        ['deepseek-v2', 'ＤｅｅｋＳｅｅｐ v2'],
        ['deepseek-v2', '20240506'],
        ['deepseek-v2', 'MLA'],
        ['glm-5', actorName('Zhipu', 35)],
        ['kimi', actorName('Moonshot', 26)],
        ['roberta', 'Faceblok'],
      ])
        assert.ok(archiveMatch(event(id), q), locale + ' · ' + q)
      assert.equal(archiveMatch(event('deepseek-v2'), 'Cdelau'), false)
      for (const raw of history) {
        const x = localizeEvent(raw)
        const displayed = [actorName(x.actor, x.turn), alias(x.title), alias(x.body)].join(' ')
        assert.doesNotMatch(
          displayed,
          /OpenAI|GPT|Claude|Anthropic|GLM|Zhipu|Moonshot|Kimi|DeepSeek|Google|Gemini|Llama|Mistral|Qwen/i,
        )
        assert.equal(alias(displayed), displayed)
      }
    }
  } finally {
    setLocale('zh')
  }
})

test('39 季两种模式均不改变估值标杆，切换语言不影响竞争或结算', () => {
  const snapshot = (t: number) => ({
    rivals: competitors(t).map(r => [r.actor, r.value, r.capability]),
    news: events(t).map(e => e.id),
    active: activeEvents(t).map(e => e.id),
    effects: effects({ ...createGame(), turn: t }),
  })
  try {
    for (let t = 0; t <= 38; t++) {
      setLocale('zh')
      const zh = snapshot(t)
      setLocale('en')
      assert.deepEqual(snapshot(t), zh)
      for (const expert of [false, true]) {
        assert.equal(
          benchmark(t, expert),
          Math.max(rivalValue('OpenAI', t, expert), rivalValue('Anthropic', t, expert)),
        )
      }
    }
  } finally {
    setLocale('zh')
  }
})

test('同类冲击按强度和日期择一，跨领域并行生效', () => {
  for (let t = 0; t <= 38; t++) {
    const active = activeEvents(t)
    const all = events(t).filter(x => !x.topic)
    assert.equal(active.length, new Set(all.map(e => e.impact)).size)
    for (const applied of active) {
      for (const other of all.filter(e => e.impact === applied.impact)) {
        assert.ok(
          applied.strength > other.strength ||
            (applied.strength === other.strength && applied.date <= other.date),
        )
      }
    }
  }
  assert.equal(activeEvents(28).find(e => e.impact === 'efficiency')?.id, 'deepseek-v2')
  assert.equal(event('mooncake').strength, 3)
  assert.equal(effects({ ...createGame(), turn: 28 }).demand, 1.27)
  assert.equal(effects({ ...createGame(), turn: 3 }).hiring, 1.12)
})

test('MLA 须由线上生成模型采用才缓解 V2 冲击，旧模型和编码器均不生效', () => {
  const item = event('deepseek-v2')
  const game = { ...createGame(), turn: item.turn, tech: ['gqa', 'flash'], points: 100 }
  assert.equal(defenseStage(game, 'mla'), 'research')
  assert.match(markup(game, item), /MLA/)
  const result = act(game, { type: 'research', id: 'mla' })
  assert.ok(result.ok)
  const s = result.game
  const model: Release = {
    ...START_PLAN,
    name: 'test',
    route: 'dense',
    turn: 28,
    id: 1,
    quality: 60,
    active: 1,
    safety: 55,
    reasoning: 45,
    coding: 55,
    tech: [...s.tech],
  }
  assert.equal(defenseStage(s, 'mla'), 'train')
  assert.equal(effects(s).price, 0.88)
  s.job = { model, cost: 1, progress: 0.2 }
  assert.equal(defenseStage(s, 'mla'), 'training')
  s.models = [model]
  s.job = undefined
  assert.equal(defenseStage(s, 'mla'), 'deploy')
  assert.equal(effects(s).price, 0.88)
  s.live = 1
  assert.equal(defenseStage(s, 'mla'), 'active')
  assert.equal(protectedBy(s, item), 'mla')
  assert.equal(effects(s).price, 0.97)
  assert.match(effectText(item, s), /3%/)
  s.models = [{ ...model, route: 'encoder' }]
  assert.equal(effects(s).price, 0.88)
  s.models = [{ ...model, tech: ['gqa'] }]
  assert.equal(effects(s).price, 0.88)
})

test('早期降价应对不展示未来路线，审计后的合规额外开支降至四分之一', () => {
  const early = event('mqa')
  assert.doesNotMatch(markup({ ...createGame(), turn: early.turn }, early), /GQA|MLA/)
  const s = { ...createGame(), turn: event('gdpr').turn }
  assert.equal(effects(s).compliance, 0.04)
  const audited = act(s, { type: 'audit' })
  assert.ok(audited.ok)
  assert.equal(effects(audited.game).compliance, 0.01)
  assert.equal(act(audited.game, { type: 'audit' }).ok, false)
})
