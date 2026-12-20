import { ArrowRight, Check, ChevronRight } from 'lucide-react'
import { tr } from '../../i18n'
import { ages, charters, gradeEffects, gradeTitles } from '../../game/ages'
import { rewards } from '../../game/decisions'
import { alias, activeEvents, effectText, events } from '../../game/world'
import { deltaMoney, when, yuan } from '../../game/format'
import { Link } from '../Elements'
import type { PanelProps } from '../contracts'
import type { Charter } from '../../game/types'

export default function Decision({ game: s, dispatch, open, close }: PanelProps) {
  const l = s.ledger.at(-1)
  const era = ages[s.age.index]
  const event = s.decision
  const release = s.models.at(-1)
  const ready = release?.turn === s.turn - 1 && release.id !== s.live
  if (s.age.index > 0 && !s.age.charter)
    return (
      <div className="workspace pad stack">
        <div className="eyebrow active">
          {tr('时代', 'Age')} {era.numeral} · {gradeTitles[s.age.grade]}
        </div>
        <h2>
          {tr('进入', 'Enter the ')}
          {era.name}
        </h2>
        <p>
          {era.motto} {gradeEffects[s.age.grade]}
        </p>
        <hr />
        <h3>
          {tr('选择本时代方针', 'Choose a policy')}
          <small>
            {tr('选定后持续到', 'In effect through')} {when(era.end)}
          </small>
        </h3>
        {(Object.keys(charters) as Charter[]).map(id => (
          <button
            key={id}
            data-charter={id}
            className="decision-option"
            onClick={() => dispatch({ type: 'charter', charter: id })}
          >
            <div>
              <strong>{charters[id].name}</strong>
              <p>{charters[id].desc}</p>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
        <Link onClick={() => open('race')}>{tr('查看时代与胜利路线', 'View ages and victories')}</Link>
      </div>
    )
  const news = activeEvents(s.turn)
  const count = events(s.turn).length
  return (
    <div className="workspace pad stack">
      {l && (
        <div className="brief">
          <div className="bar wrap">
            <div className="bar">
              <strong>
                {when(l.turn)} {tr('已结算', 'results')}
              </strong>
              <Link onClick={() => open('report')}>{tr('明细', 'Details')}</Link>
            </div>
            <div className="bar wrap">
              <span>
                {tr('营收', 'Revenue')} {yuan(l.income)}
              </span>
              <span>
                {tr('经营结余', 'Profit')} {deltaMoney(l.profit)}
              </span>
            </div>
          </div>
          {l.notes.map(n => (
            <div className="brief-note" key={n}>
              <Check size={15} />
              {n}
            </div>
          ))}
          {s.live !== null && <p>{l.feedback}</p>}
        </div>
      )}
      {event && (
        <div className="stack tight">
          <div className="eyebrow active">{tr('突发事件 · 经营情景', 'Business decision')}</div>
          <h2>{event.title}</h2>
          <p>{event.body}</p>
          {event.choices.map((c, i) => {
            const lock =
              (c.cost ?? 0) > s.cash
                ? tr('现金不足', 'Not enough cash')
                : (c.effort ?? 0) > s.ap
                  ? tr('行动点不足', 'Not enough AP')
                  : (c.points ?? 0) + s.points < 0
                    ? tr('科研点不足', 'Not enough RP')
                    : ''
            return (
              <button
                className="decision-option"
                data-choice={i}
                key={event.id + i}
                disabled={!!lock}
                onClick={() => dispatch({ type: 'choice', option: i })}
              >
                <div>
                  <strong>{c.name}</strong>
                  <p>
                    {rewards(c)}
                    {lock ? ' · ' + lock : ''}
                  </p>
                </div>
                <ChevronRight size={17} />
              </button>
            )
          })}
        </div>
      )}
      <div className="stack tight">
        <h3>
          {tr('本季行业动态', 'Industry news')}
          <Link onClick={() => open('news')}>{tr(`全部 ${count} 条`, `View all (${count})`)}</Link>
        </h3>
        {news.slice(0, event ? 1 : 3).map(m => (
          <button key={m.id} className="brief-headline" onClick={() => open('news')}>
            <span>{alias(m.title)}</span>
            <em>{effectText(m, s)}</em>
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button
          className={'btn ' + (ready ? 'secondary' : 'primary')}
          data-testid="dismiss-report"
          onClick={close}
        >
          {event ? tr('稍后处理', 'Decide later') : tr('返回园区', 'Back to campus')}
        </button>
        {ready && (
          <button
            className="btn primary"
            data-testid="launch-product"
            onClick={() => open('product')}
            style={{ maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}
          >
            <span>
              {tr('发布', 'Launch')} {release.name}
            </span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
