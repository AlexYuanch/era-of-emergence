import test from 'node:test'
import assert from 'node:assert/strict'
import { history } from '../src/history'
import { historyEn } from '../src/i18n/history.en'

test('英文年表 · 覆盖原表的每个 ID，且无额外记录', () => {
  const ids = history.map(event => event.id)
  assert.deepEqual(Object.keys(historyEn).sort(), ids.sort())
})

test('英文年表 · 每条记录仅含标题、正文和发布方，均非空且无中文', () => {
  for (const [id, entry] of Object.entries(historyEn)) {
    assert.deepEqual(Object.keys(entry).sort(), ['actor', 'body', 'title'], id)
    for (const [key, value] of Object.entries(entry)) {
      const field = `${id}.${key}`
      assert.equal(typeof value, 'string', field)
      assert.ok(value.trim().length > 0, field)
      assert.equal(value, value.trim(), field)
      assert.doesNotMatch(value, /[\p{Script=Han}，。！？、；：「」『』《》（）【】]/u, field)
    }
  }
})

test('英文年表 · 沿用原表已有的英文发布方名称，化名由界面处理', () => {
  for (const { id, actor } of history) {
    if (!/\p{Script=Han}/u.test(actor)) assert.equal(historyEn[id].actor, actor, id)
  }
})
