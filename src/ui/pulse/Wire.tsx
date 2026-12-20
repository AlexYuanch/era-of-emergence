import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Radio } from 'lucide-react'
import { useEffect, useState } from 'react'
import { activeEvents, actorName, alias, effectText, events, impactNames } from '../../game/world'
import { tr } from '../../i18n'
import type { PanelProps } from '../contracts'
import './wire.css'

type Props = Pick<PanelProps, 'game' | 'open'> & { paused: boolean }

export function Wire({ game: s, open, paused }: Props) {
  const [index, setIndex] = useState(0)
  const [stopped, setStopped] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  useEffect(() => setIndex(0), [s.turn])

  const stories = events(s.turn)
  const item = stories[index] ?? stories[0]
  if (!item) return null
  const advance = (step: number) => setIndex(i => (i + step + stories.length) % stories.length)
  const applied = activeEvents(s.turn).some(e => e.id === item.id)
  const kind = applied ? tr('影响', 'Impact') : item.topic ? tr('背景', 'Context') : tr('同类', 'Related')
  const impact = applied
    ? effectText(item, s)
    : item.topic
      ? tr('背景资料', 'Background')
      : tr('同类不叠加', 'Not stacked')
  const summary =
    applied && ['open', 'regulation', 'supply'].includes(item.impact)
      ? impactNames[item.impact]
      : impact.replace(tr('已缓解 · ', 'Reduced · '), '')
  const headline = alias(item.title)
  const source = actorName(item.actor, item.turn)
  const label = tr('行业快讯', 'Industry news')
  const previous = tr('上一条快讯', 'Previous story')
  const next = tr('下一条快讯', 'Next story')
  const toggle = stopped ? tr('继续轮播', 'Resume headlines') : tr('暂停轮播', 'Pause headlines')
  const detail = [headline, source, item.date, impact].join(' · ')

  return (
    <section className="wire wire-feed" aria-label={label} data-paused={paused || stopped || hidden}>
      <div className="wire-head">
        <Radio size={16} />
        <span className="wire-name">{tr('行业快讯', 'News wire')}</span>
        <span className="wire-kind">{kind}</span>
        <small>
          {index + 1}/{stories.length}
        </small>
        {stories.length > 1 && (
          <>
            <button aria-label={previous} title={previous} onClick={() => advance(-1)}>
              <ChevronLeft size={16} />
            </button>
            <button
              className="wire-toggle"
              aria-label={toggle}
              title={toggle}
              onClick={() => setStopped(!stopped)}
            >
              {stopped ? <Play size={10} fill="currentColor" /> : <Pause size={10} fill="currentColor" />}
              {/* The countdown is the clock. Reduced motion disables it along with autoplay. */}
              <svg className="wire-clock" width="22" height="22" viewBox="0 0 22 22" aria-hidden>
                <circle cx="11" cy="11" r="9.5" />
                <circle
                  key={item.id}
                  cx="11"
                  cy="11"
                  r="9.5"
                  pathLength="100"
                  onAnimationEnd={() => advance(1)}
                />
              </svg>
            </button>
            <button aria-label={next} title={next} onClick={() => advance(1)}>
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
      <button
        className="wire-story"
        data-story={item.id}
        aria-label={detail}
        title={detail}
        onClick={() => open('news', undefined, `story:${item.id}`)}
      >
        <strong key={item.id}>{headline}</strong>
        <span className="wire-meta">
          <time dateTime={item.date}>{item.date.slice(5).replace('-', '.')}</time>
          <span>{source}</span>
          <em data-impact={applied}>{summary}</em>
          <ArrowUpRight size={14} />
        </span>
      </button>
    </section>
  )
}
