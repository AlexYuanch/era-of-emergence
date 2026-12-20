import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { getLocale, setLocale, type Locale } from '../src/i18n'
import { START_PLAN, TECHS } from '../src/lab'
import {
  ages,
  charters,
  epilogues,
  goals,
  gradeEffects,
  gradeTitles,
  paths,
  projectLock,
  researchInfo,
  stages,
  victories,
  victoryNames,
} from '../src/game/ages'
import { promptFor, rewards } from '../src/game/decisions'
import { act, createGame } from '../src/game/engine'
import { FINAL_TURN, when } from '../src/game/format'
import { benchmark } from '../src/game/world'
import type { Game, Release } from '../src/game/types'
import Decision from '../src/ui/decision'
import Help from '../src/ui/help'

const original = getLocale()
afterEach(() => setLocale(original))
const han = /\p{Script=Han}/u
const locales = ['zh', 'en'] as const
function checkText(locale: Locale, text: string) {
  assert.ok(text.trim())
  assert.equal(han.test(text), locale === 'zh', text)
}
function panel(component: typeof Decision, game: Game) {
  return renderToStaticMarkup(
    createElement(component, { game, dispatch: a => act(game, a), open: () => {}, close: () => {} }),
  )
}

test('四个时代、方针、路线和六个结局随语言来回切换，目标与门槛保持一致', () => {
  const s = createGame()
  function snapshot(locale: Locale) {
    setLocale(locale)
    assert.deepEqual(
      ages.map(a => a.name),
      locale === 'zh'
        ? ['注意力时代', '规模时代', '对话时代', '推理时代']
        : ['Attention Age', 'Scaling Age', 'Chat Age', 'Reasoning Age'],
    )
    const objectives = ages.flatMap((_, i) => goals(s, i))
    const projects = paths.flatMap(k => stages(s)[k])
    assert.equal(objectives.length, 16)
    assert.equal(projects.length, 9)
    assert.equal(Object.keys(epilogues).length, 6)
    const captions = [
      ...ages.map(a => a.motto),
      ...Object.values(gradeTitles),
      ...Object.values(gradeEffects),
      ...Object.values(charters).flatMap(c => [c.name, c.desc]),
      ...objectives.map(g => g.label),
      ...Object.values(victoryNames),
      ...Object.values(epilogues).flatMap(e => [e.title, e.body]),
      ...projects.flatMap(p => [p.title, ...p.gates.map(([label]) => label)]),
    ]
    for (const text of captions) checkText(locale, text)
    const threshold = benchmark(FINAL_TURN, s.expert)
    assert.deepEqual(victories(s, threshold), [])
    assert.deepEqual(victories({ ...s, stages: { science: 3, commerce: 3, ecosystem: 3 } }, threshold + 1), [
      'value',
      ...paths,
    ])
    assert.deepEqual(victories({ ...s, cash: -1 }, threshold + 1), [])
    return {
      goals: objectives.map(({ tab, achieved, index }) => [tab, achieved, index]),
      stages: projects.map(({ cost, duration, turn, gates }) => [
        cost,
        duration,
        turn,
        gates.map(([, ok]) => ok),
      ]),
    }
  }
  const zh = snapshot('zh')
  assert.deepEqual(snapshot('en'), zh)
  assert.deepEqual(snapshot('zh'), zh)
})

test('科技启发、前置列表、时间和工程限制与界面语言一致', () => {
  const s = createGame()
  for (const locale of locales) {
    setLocale(locale)
    const boosts = TECHS.map(t => researchInfo(s, t).boost).filter(Boolean)
    assert.equal(boosts.length, 16)
    for (const boost of boosts) checkText(locale, boost![0])
    const mla = TECHS.find(t => t.id === 'mla')!
    assert.ok(researchInfo(s, mla).locked.includes(when(mla.turn)))
    assert.ok(researchInfo({ ...s, historical: false }, mla).locked.includes(when(mla.turn - 8)))
    const missing = researchInfo({ ...s, turn: mla.turn }, mla)
    assert.deepEqual(
      missing.missing,
      mla.requires.map(id => TECHS.find(t => t.id === id)!.name),
    )
    assert.ok(missing.locked.endsWith(missing.missing.join(locale === 'zh' ? '、' : ', ')))
    checkText(locale, missing.locked)
    checkText(locale, researchInfo({ ...s, tech: ['mla'] }, mla).locked)
    const funded = {
      ...s,
      turn: 11,
      high: { ...s.high, quality: 48 },
      fleet: { ...s.fleet, count: 8 },
      tech: TECHS.slice(0, 10).map(t => t.id),
      cash: 5e6,
    }
    const blocked = [
      projectLock(s, 'science'),
      projectLock({ ...s, turn: 11 }, 'science'),
      projectLock({ ...s, turn: FINAL_TURN }, 'science'),
      projectLock({ ...s, project: { path: 'commerce', remaining: 1 } }, 'science'),
      projectLock({ ...funded, cash: 0 }, 'science'),
      projectLock({ ...funded, ap: 0 }, 'science'),
      projectLock({ ...s, stages: { ...s.stages, science: 3 } }, 'science'),
    ]
    for (const reason of blocked) checkText(locale, reason)
    assert.equal(new Set(blocked).size, 7)
    assert.equal(projectLock(funded, 'science'), '')
  }
})

test('遍历全部事件和选项，两种语言下收益相同，耗尽现金、AP 和 RP 后仍可处理', () => {
  function snapshot(locale: Locale) {
    setLocale(locale)
    const ids = new Set<string>()
    const cases = []
    for (let turn = 0; turn <= FINAL_TURN; turn++) {
      const s = { ...createGame(), turn, income: 1e6 }
      const decision = promptFor(s)
      if (!decision) continue
      ids.add(decision.id)
      checkText(locale, decision.title)
      checkText(locale, decision.body)
      // 事件在季初生成，玩家可以先在别处用光资源，再回来处理。
      const empty = { ...s, decision, ap: 0, cash: 0, points: 0 }
      const choices = decision.choices.map(({ name, ...effects }, option) => {
        checkText(locale, name)
        const description = rewards(decision.choices[option])
        if (locale === 'en') assert.doesNotMatch(description, han)
        const choice = { type: 'choice', option } as const
        const full = act({ ...s, decision }, choice)
        assert.ok(full.ok, full.message)
        assert.ok(full.message.includes(name) && full.message.includes(description))
        const result = act(empty, choice)
        assert.equal(result.ok, !effects.effort && !effects.cost && (effects.points ?? 0) >= 0)
        if (result.ok) assert.equal(result.game.decision, undefined)
        const { ap, cash, points, demandBonus, trust } = full.game
        return { effects, ap, cash, points, demandBonus, trust, free: result.ok }
      })
      assert.ok(
        choices.some(c => c.free),
        decision.id,
      )
      cases.push({ turn, id: decision.id, choices })
    }
    assert.equal(ids.size, 23) // Default seed with no releases. The two-step dispute requires a release.
    return cases
  }
  assert.deepEqual(snapshot('zh'), snapshot('en'))
})

test('source 保留原三项及序号，第四项没有资源门槛或收益，处理后可结算', () => {
  for (const locale of locales) {
    setLocale(locale)
    const game = { ...createGame(), turn: 8 }
    const decision = promptFor(game)!
    assert.equal(decision.id, 'source')
    assert.deepEqual(
      decision.choices.map(({ name, ...effects }) => effects),
      [{ effort: 1, trust: 6 }, { cost: 15000, trust: 5 }, { points: -5, trust: 1 }, {}],
    )
    for (const points of [0, 4]) {
      const low = { ...game, decision, cash: 0, ap: 0, points }
      const html = panel(Decision, low)
      for (const reason of locale === 'zh'
        ? ['行动点不足', '现金不足', '科研点不足']
        : ['Not enough AP', 'Not enough cash', 'Not enough RP']) {
        assert.ok(html.includes(reason), reason)
      }
      assert.equal(html.match(/data-choice="[0-2]" disabled/g)?.length, 3)
      assert.match(html, /data-choice="3">/)
      assert.equal(act(low, { type: 'next' }).ok, false)
      const r = act(low, { type: 'choice', option: 3 })
      assert.ok(r.ok)
      assert.equal(r.game.decision, undefined)
      for (const key of [
        'cash',
        'points',
        'ap',
        'trust',
        'demandBonus',
        'investment',
        'otherIncome',
      ] as const)
        assert.equal(r.game[key], low[key])
      assert.ok(act(r.game, { type: 'next' }).ok)
    }
    assert.ok(act({ ...game, decision, points: 5 }, { type: 'choice', option: 2 }).ok)
  }
})

test('长文本报价按线上模型分支，指南保留指定口号，方针和简报动态切换', () => {
  const model: Release = {
    ...START_PLAN,
    id: 1,
    name: 'FC-01',
    turn: 27,
    tech: ['mla'],
    active: 1,
    quality: 60,
    safety: 50,
    reasoning: 50,
    coding: 50,
  }
  for (const locale of locales) {
    setLocale(locale)
    const s = createGame('Lab')
    const cache = { ...s, turn: 28, models: [model] }
    const plain = promptFor(cache)!.body
    const compressed = promptFor({ ...cache, live: 1 })!.body
    assert.notEqual(plain, compressed)
    assert.equal(plain, promptFor({ ...cache, models: [{ ...model, route: 'encoder' }], live: 1 })!.body)
    for (const body of [plain, compressed]) checkText(locale, body)
    const guide = panel(Help, s)
    const policy = panel(Decision, { ...s, turn: 11, age: { ...s.age, index: 1, grade: 'steady' } })
    const brief = panel(Decision, act(s, { type: 'next' }).game)
    for (const c of Object.values(charters)) assert.ok(policy.includes(c.name) && policy.includes(c.desc))
    if (locale === 'en') {
      assert.ok(
        guide.includes(
          'In 2017, one paper changed the world. You have ¥500,000 and a chance to rewrite history.',
        ),
      )
      assert.ok(guide.includes('From your first GPU to artificial general intelligence.'))
      assert.doesNotMatch(guide + policy, han)
      assert.match(brief, /2017 Q2 results/)
      assert.match(brief, /Decide later/)
    } else {
      assert.match(guide, /从第一张显卡，到通用人工智能。/)
      assert.match(policy, /进入规模时代/)
      assert.match(brief, /2017 Q2 已结算/)
      assert.match(brief, /稍后处理/)
    }
  }
})
