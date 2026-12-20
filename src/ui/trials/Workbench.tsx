import { FeedbackGraph } from './FeedbackGraph'
import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Clock3, FlaskConical, Lightbulb, RotateCcw } from 'lucide-react'
import { tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { when } from '../../game/format'
import {
  boardFor,
  experimentIds,
  experimentLock,
  experimentRP,
  experimentSource,
  firstAttempt,
  isExperiment,
  isSolved,
  type ExperimentId,
} from '../../game/experiments'
import { alias } from '../../game/world'
import { relatedTech } from '../../history/references'
import { isTrial } from '../../game/trials'
import { Command, Link, Source } from '../Elements'
import type { PanelProps } from '../contracts'
import { Models } from './Models'
import { lessons } from './lessons'
import './experiments.css'

type Props = PanelProps & { toPlan: (id: ExperimentId) => void }
export function Workbench(p: Props) {
  const { game: s, section } = p
  const unlocked = experimentIds.filter(id => experimentSource(id).turn <= s.turn)
  const credits = s.experiments.map(e => e.id)
  const direct = section?.startsWith('experiment:') ? section.slice(11) : ''
  const [id, setId] = useState<ExperimentId>(() =>
    isExperiment(direct) && unlocked.includes(direct)
      ? direct
      : (unlocked.findLast(k => !credits.includes(k)) ?? unlocked.at(-1)!),
  )
  const [drafts, setDrafts] = useState<Partial<Record<ExperimentId, number>>>({})
  const answer = drafts[id] ?? s.experiments.find(e => e.id === id)?.answer ?? firstAttempt(id)
  const change = (value: number) => setDrafts(d => ({ ...d, [id]: value }))
  const index = unlocked.indexOf(id)
  const next = experimentIds[unlocked.length]
  const titles = lessons()
  return (
    <div className="spread lab-workbench">
      <section className="stack">
        <div className="lab-picker">
          <button
            aria-label={tr('上个实验', 'Previous experiment')}
            disabled={!index}
            onClick={() => setId(unlocked[index - 1])}
          >
            <ChevronLeft />
          </button>
          <select
            data-testid="choose-experiment"
            aria-label={tr('实验选择', 'Choose experiment')}
            value={id}
            onChange={event => {
              const key = event.target.value
              if (isExperiment(key) && unlocked.includes(key)) setId(key)
            }}
          >
            {unlocked.map(key => (
              <option key={key} value={key}>
                {credits.includes(key) ? '✓ ' : ''}
                {titles[key].title}
              </option>
            ))}
          </select>
          <button
            aria-label={tr('下个实验', 'Next experiment')}
            disabled={index + 1 === unlocked.length}
            onClick={() => setId(unlocked[index + 1])}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="lab-calendar" role="group" aria-label={tr('实验进度', 'Progress')}>
          {experimentIds.map((key, i) => {
            const active = i < unlocked.length
            const name = when(experimentSource(key).turn) + (active ? ' · ' + titles[key].title : '')
            return (
              <button
                disabled={!active}
                title={name}
                aria-label={name}
                key={key}
                aria-pressed={id === key}
                data-complete={credits.includes(key)}
                onClick={() => setId(key)}
              >
                <i />
              </button>
            )
          })}
        </div>
        <Exercise key={id} {...p} id={id} answer={answer} change={change} />
      </section>
      <aside className="summary stack">
        <div className="bar wrap">
          <h3>
            <span>
              <FlaskConical size={17} />
              {tr('实验手册', 'Lab notebook')}
            </span>
          </h3>
          <small>
            {credits.length} / {experimentIds.length}
          </small>
        </div>
        <FeedbackGraph id={id} board={boardFor(id, s.seed)} answer={answer} />
        <Notes id={id} {...p} />
        <div className="lab-history">
          {credits.length > 0 && <h4>{tr('已完成', 'Completed')}</h4>}
          {s.experiments
            .slice(-3)
            .reverse()
            .map(e => (
              <button key={e.id} onClick={() => setId(e.id)}>
                <Check />
                {titles[e.id].title}
                <small>{when(e.turn)}</small>
              </button>
            ))}
        </div>
        {next && (
          <small className="lab-coming">
            <Clock3 />
            {tr('下一项实验', 'Next experiment')} · {when(experimentSource(next).turn)}
          </small>
        )}
      </aside>
    </div>
  )
}

function Exercise({
  id,
  game: s,
  dispatch,
  answer,
  change,
}: Props & { id: ExperimentId; answer: number; change: (value: number) => void }) {
  const credit = s.experiments.find(e => e.id === id)
  const [tip, toggle] = useState(false)
  const board = boardFor(id, s.seed)
  const passed = isSolved(id, board, answer)
  const lock = experimentLock(s, id, answer)
  const { goal, hint } = lessons()[id]
  return (
    <>
      <p className="lab-task">{goal}</p>
      <div className="lab-interaction" data-testid="experiment-board" data-passed={passed}>
        <Models id={id} board={board} answer={answer} change={change} />
      </div>
      <div className="lab-tools">
        <button type="button" onClick={() => toggle(!tip)} aria-expanded={tip}>
          <Lightbulb />
          {tr('提示', 'Hint')}
        </button>
        <span aria-live="polite">
          {passed && (
            <>
              <Check />
              {tr('目标达成', 'Target met')}
            </>
          )}
        </span>
        <button type="button" onClick={() => change(firstAttempt(id))}>
          <RotateCcw />
          {tr('重置', 'Reset')}
        </button>
      </div>
      {tip && <p className="lab-hint">{hint}</p>}
      {credit ? (
        <div className="lab-stamp" role="status">
          <Check />
          {tr('完成于 ', 'Completed ')}
          {when(credit.turn)}{' '}
          <b>
            +{experimentRP} {tr('科研点', 'RP')}
          </b>
        </div>
      ) : (
        <Command
          game={s}
          testid="submit-experiment"
          cost={0}
          reason={lock}
          onClick={() => dispatch({ type: 'experiment', id, answer })}
        >
          {tr('记录结果', 'Record result')} · +{experimentRP} {tr('科研点', 'RP')} · 0 {tr('行动点', 'AP')}
        </Command>
      )}
    </>
  )
}

function Notes({ id, game: s, open, toPlan }: Props & { id: ExperimentId }) {
  const story = localizeEvent(experimentSource(id))
  const tech = relatedTech(id)
  return (
    <>
      <article key={id} className="trial-proof">
        <small>
          {when(story.turn)} · {story.date}
        </small>
        <Source url={story.url}>{alias(story.title)}</Source>
        <p>{alias(story.body)}</p>
      </article>
      <p>
        {tr(
          '图中参数为教学示例。每季可记录一项新实验。',
          'Illustrative values. Record one new experiment per quarter.',
        )}
      </p>
      <div className="bar wrap">
        {tech && (
          <Link onClick={() => open('research', undefined, `tech:${tech}`)}>
            {tr('对应技术', 'Research')}
          </Link>
        )}
        {id === 'common-pile' && !s.job && (
          <Link onClick={() => open('train', undefined, 'corpus:common-pile')}>
            {tr('带入配方', 'Use in recipe')}
          </Link>
        )}
        {isTrial(id) ? (
          <Link onClick={() => toPlan(id)}>{tr('技术试点', 'Try a plan')}</Link>
        ) : (
          <Link onClick={() => open('news', undefined, 'atlas')}>{tr('史实图谱', 'History map')}</Link>
        )}
      </div>
    </>
  )
}
