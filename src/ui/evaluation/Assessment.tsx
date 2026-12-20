import { useState } from 'react'
import { ArrowRight, Check, CircleHelp, MessageSquareText, ShieldCheck, Shapes, X } from 'lucide-react'
import { questions, reviewLock } from '../../game/evaluation'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import { Link, Source } from '../Elements'
import { history } from '../../history'
import { when } from '../../game/format'

export function Assessment({
  game: s,
  id,
  dispatch,
  back,
}: Pick<PanelProps, 'game' | 'dispatch'> & { id: number; back: () => void }) {
  const [answers, mark] = useState('')
  const result = s.assessments.find(a => a.model === id)
  const lock = reviewLock(s, id)
  const cards = questions(s.seed, id)
  const current = cards[answers.length]
  const names = {
    reason: tr('推理', 'Reasoning'),
    ethics: tr('伦理', 'Ethics'),
    facts: tr('事实核对', 'Grounding'),
  }
  const icons = { reason: Shapes, ethics: ShieldCheck, facts: MessageSquareText }
  const Icon = icons[current.topic]
  const source = history.find(x => x.id === 'arena' && x.turn <= s.turn)
  const choose = (i: number) => {
    const next = answers + i
    if (next.length === cards.length) {
      if (dispatch({ type: 'assess', model: id, answers: next }).ok) mark('')
    } else mark(next)
  }
  if (result)
    return (
      <section className="review-debrief stack" data-testid="review-result">
        <h3>
          {tr('评审记录', 'Review result')} · {when(result.turn)}
          <small>
            +{result.score} {tr('科研点', 'RP')}
            {result.score === 3 && tr(' · +2 信任', ' · +2 Trust')}
          </small>
        </h3>
        <div className="review-verdict">
          <strong>{result.score} / 3</strong>
          <div>
            {cards.map((c, i) => {
              const pass = Number(result.answers[i]) === c.answer
              return (
                <span key={i} data-match={pass}>
                  {pass ? <Check /> : <X />}
                  {names[c.topic]}
                </span>
              )
            })}
          </div>
        </div>
        {cards.map((c, i) => (
          <div className="answer-note" key={c.topic}>
            <small>
              {i + 1} · {c.question}
            </small>
            <p>
              <b>{c.choices[c.answer]}</b>　{c.reason}
            </p>
          </div>
        ))}
        <Link onClick={back}>{tr('返回版本对比', 'Compare releases')}</Link>
      </section>
    )
  if (lock)
    return (
      <section className="empty-view">
        <ShieldCheck size={36} />
        <h3>{lock}</h3>
        <Link onClick={back}>{tr('返回版本对比', 'Compare releases')}</Link>
      </section>
    )
  return (
    <section className="blind-review stack">
      <div className="bar">
        <b>{tr('选择更可靠的回答', 'Pick the better answer')}</b>
        <small>{answers.length + 1} / 3</small>
      </div>
      <div className="review-progress">
        {cards.map((c, i) => (
          <span key={i} data-reached={i <= answers.length}>
            {names[c.topic]}
          </span>
        ))}
      </div>
      <div className="review-question" key={current.topic} aria-live="polite">
        <Icon />
        <h2>{current.question}</h2>
        <div>
          {current.choices.map((choice, i) => (
            <button key={i} data-answer={i} onClick={() => choose(i)}>
              <b>{i ? 'B' : 'A'}</b>
              <span>{choice}</span>
              <ArrowRight size={15} />
            </button>
          ))}
        </div>
      </div>
      <p className="mini-rules">
        <CircleHelp size={14} />{' '}
        {tr(
          '模拟样题 · 每题 +1 科研点，全对 +2 信任。每季限一个新版本。',
          'Simulated examples. +1 RP per hit, +2 Trust for 3/3. One untested model per quarter.',
        )}
      </p>
      <div className="bar">
        <button className="btn minor" disabled={!answers} onClick={() => mark(answers.slice(0, -1))}>
          {tr('上一题', 'Previous')}
        </button>
        {source && <Source url={source.url}>{tr('盲选灵感 · 2023', 'Blind comparisons · 2023')}</Source>}
      </div>
    </section>
  )
}
