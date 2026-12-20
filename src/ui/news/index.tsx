import { Applications } from './Applications'
import { Unlocks } from './Unlocks'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { history, type Milestone } from '../../history'
import {
  activeEvents,
  actorName,
  alias,
  archiveMatch,
  competitors,
  effectText,
  events,
  frontier,
  impactNames,
  topicNames,
} from '../../game/world'
import { outlook, finance } from '../../game/business'
import { decimal, FINAL_TURN, when, year, yuan } from '../../game/format'
import { Hint, KeyStat, Link, Pick, Source, Tabs } from '../Elements'
import type { PanelProps } from '../contracts'
import { valuationMarks, marketMarks } from '../../finance'
import { labels, tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { timelineOf } from '../../history/paths'
import { matchesCategory } from '../../history/atlas'
import { Atlas } from './Atlas'
import { Response } from './Response'
import './news.css'

const kinds = labels(
  { model: '模型', research: '研究', policy: '政策', industry: '产业' },
  { model: 'Model', research: 'Research', policy: 'Policy', industry: 'Industry' },
)
type Track = () => void
type FeedProps = PanelProps & { active: Milestone[]; track?: Track; traceTheme?: (id: string) => void }
type HeadlineProps = FeedProps & { item: Milestone; expanded?: boolean; focus?: boolean }

function Headline(props: HeadlineProps) {
  const { game: s, item, active, expanded, focus, track } = props
  const [visible, setVisible] = useState(!!expanded)
  const article = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!focus) return
    // The parent opens the dialog and resets its scroll position after mount.
    const frame = requestAnimationFrame(() => {
      article.current?.scrollIntoView({
        block: window.matchMedia('(max-height:540px)').matches ? 'start' : 'center',
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [focus])
  const current = !item.topic && item.turn === s.turn ? active.find(e => e.impact === item.impact) : undefined
  const applies = current?.id === item.id
  return (
    <article ref={article} className="headline">
      <button className="headline-toggle" onClick={() => setVisible(!visible)} aria-expanded={visible}>
        <span className="headline-date">
          {item.date}
          <small>
            {actorName(item.actor, item.turn)} · {kinds[item.kind]}
          </small>
        </span>
        <span className="headline-content">
          <b>{alias(item.title)}</b>
          <em className={applies ? 'accent' : ''}>
            {item.topic ? (
              topicNames[item.topic]
            ) : (
              <>
                {tr(item.strength + ' 级', 'Level ' + item.strength)} ·{' '}
                {applies ? effectText(item, s) : impactNames[item.impact]}
              </>
            )}
            {current && !applies && tr(' · 不叠加', ' · No stacking')}
          </em>
        </span>
        <ChevronRight size={15} />
      </button>
      {visible && (
        <div className="headline-body">
          <p>{alias(item.body)}</p>
          {applies && <Response {...props} />}
          {current && !applies && (
            <p className="dim">
              {tr(
                '本季同类冲击按「' + alias(current.title) + '」结算。',
                'This quarter uses “' + alias(current.title) + '” for this effect.',
              )}
            </p>
          )}
          <div className="row-left">
            {track && item.turn <= s.turn && (
              <Link onClick={track}>{tr('查看厂商轨迹', 'Rival history')}</Link>
            )}
            {item.turn <= s.turn && <Applications open={props.open} id={item.id} />}
            {item.turn <= s.turn && props.traceTheme && timelineOf(item.id) && (
              <Link onClick={() => props.traceTheme?.(item.id)}>
                <span data-evolution={item.id}>{tr('技术演进', 'Evolution')}</span>
              </Link>
            )}
            <Source url={item.url}>{tr('公开来源', 'Source')}</Source>
          </div>
        </div>
      )}
    </article>
  )
}

type ArchiveProps = FeedProps & { trackFor: (id: string) => Track | undefined }
function Archive(props: ArchiveProps) {
  const { game: s, trackFor } = props
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  const [epoch, setEpoch] = useState(0)
  const [all, setAll] = useState(false)
  const [limit, setLimit] = useState(15)
  const cutoff = all ? FINAL_TURN : s.turn
  const available = history.filter(x => x.turn <= cutoff)
  const items = available
    .filter(x => (!epoch || year(x.turn) === epoch) && matchesCategory(x, kind) && archiveMatch(x, query))
    .reverse()
  return (
    <div className="pad stack">
      <div className="row archive-filters">
        <label className="field">
          <span>{tr('查找事件或技术', 'Find an event or technology')}</span>
          <input
            type="search"
            value={query}
            placeholder={tr('输入厂商化名、模型或技术', 'Company alias, model or technology')}
            onChange={e => {
              setQuery(e.target.value)
              setLimit(15)
            }}
          />
        </label>
        <Pick
          label={tr('年份', 'Year')}
          value={epoch}
          onChange={v => {
            setEpoch(v)
            setLimit(15)
          }}
          options={[
            [0, tr('全部年份', 'All years')],
            ...Array.from({ length: year(cutoff) - 2016 }, (_, i) => [2017 + i, String(2017 + i)] as const),
          ]}
        />
        <Pick
          label={tr('类别', 'Category')}
          value={kind}
          onChange={v => {
            setKind(v)
            setLimit(15)
          }}
          options={[
            ['', tr('全部类别', 'All categories')],
            ...Object.entries({ ...kinds, ...topicNames }).map(([k, t]) => [k, t] as const),
          ]}
        />
      </div>
      <div className="bar wrap">
        <span className="dim">{tr('共 ' + items.length + ' 条记录', 'Results · ' + items.length)}</span>
        {s.turn < FINAL_TURN && (
          <label className="spoilers">
            <input
              type="checkbox"
              checked={all}
              onChange={e => {
                setAll(e.target.checked)
                setEpoch(0)
                setLimit(15)
              }}
            />
            {tr('显示后续历史（含剧透）', 'Show future events (spoilers)')}
          </label>
        )}
      </div>
      {!items.length && (
        <p>
          {tr(
            '没有匹配记录。可尝试技术缩写，或扩大时间范围。',
            'No matches. Try a technical abbreviation or another year.',
          )}
        </p>
      )}
      <div>
        {items.slice(0, limit).map(item => (
          <Headline {...props} key={item.id} item={localizeEvent(item)} track={trackFor(item.id)} />
        ))}
      </div>
      {items.length > limit && (
        <button className="btn secondary" onClick={() => setLimit(n => n + 25)}>
          {tr(
            '加载更多 · 余 ' + (items.length - limit) + ' 条',
            'Load more · ' + (items.length - limit) + ' remaining',
          )}
        </button>
      )}
      <p className="dim">
        {tr(
          '收录至 ' + available.at(-1)?.date + '。点开标题查看来源，史实图谱显示原名。',
          'Records through ' +
            available.at(-1)?.date +
            '. Expand for sources. The History map shows original names.',
        )}
      </p>
    </div>
  )
}

type RivalProps = FeedProps & {
  list: ReturnType<typeof competitors>
  selected: string
  focusId?: string
  select: (actor: string) => void
}
function Rivals(props: RivalProps) {
  const { game: s, open, list, selected, focusId, select } = props
  const target = list.find(x => x.actor === selected) ?? list[0]
  const summary = useRef<HTMLElement>(null)
  const standings = useRef<HTMLElement>(null)
  useEffect(() => {
    if (selected && !focusId)
      summary.current?.firstElementChild?.scrollIntoView({
        block: window.matchMedia('(max-width:830px)').matches ? 'start' : 'nearest',
      })
  }, [selected, focusId])
  const marks = [...valuationMarks, ...(s.expert ? marketMarks : [])].filter(
    m => m.turn <= s.turn && m.actor === target.actor,
  )
  const price = marks.at(-1)
  const records = target.records.slice().reverse()
  return (
    <div className="spread news-rivals">
      <section className="stack" ref={standings}>
        <div className="bar wrap">
          <h3>{tr('竞争格局', 'Rival standings')}</h3>
          <Link onClick={() => open('race')}>{tr('查看胜利进度', 'View victories')}</Link>
        </div>
        <div>
          <div className="rank-row heading">
            <span>{tr('公司 / 系列', 'Company / series')}</span>
            <span>{tr('能力', 'Score')}</span>
            <span>{tr('竞争估值', 'Valuation')}</span>
          </div>
          <div className="rank-row player">
            <b>{s.name}</b>
            <span>{s.high.quality}</span>
            <b>{yuan(finance(s).value)}</b>
          </div>
          {list.map(x => (
            <button
              className="rank-row"
              key={x.actor}
              aria-pressed={target === x}
              onClick={() => select(x.actor)}
            >
              <span>
                <b>{x.name}</b>
                <small>
                  {x.family !== 'AI' && x.family + ' · '}
                  {x.style}
                </small>
              </span>
              <span>{x.capability}</span>
              <b>
                {yuan(x.value)} <ChevronRight size={13} />
              </b>
            </button>
          ))}
        </div>
        <p className="dim">
          {tr(
            '榜单只展示当前已公开的路线。能力为模拟分数。估值优先采用已公开的交易记录，其余按 AI 业务规模模拟。',
            'Only public research to date is shown. Scores are simulated. Valuations use selected public deals or simulated AI business values.',
          )}
        </p>
      </section>
      <aside className="summary stack" ref={summary}>
        <div className="stack tight">
          <div className="bar wrap">
            <span className="eyebrow">{target.style}</span>
            <button
              className="inline-link rival-back"
              onClick={() => standings.current?.scrollIntoView({ block: 'start' })}
            >
              {tr('返回榜单', 'Back to standings')}
            </button>
          </div>
          <h2>
            {target.name}
            {target.family !== 'AI' && ' · ' + target.family}
          </h2>
          {price && (
            <div className="stack tight">
              <p>
                {price.date} · {alias(price.label)} · {yuan(target.value)}
              </p>
              <Source url={price.url}>{tr('估值依据', 'Valuation source')}</Source>
            </div>
          )}
        </div>
        {records.length === 0 ? (
          <p>{tr('暂未收录模型发布。', 'No model releases recorded yet.')}</p>
        ) : (
          <div>
            {records.map((item, i) => (
              <Headline
                {...props}
                item={localizeEvent(item)}
                key={target.actor + item.id + (focusId ?? '')}
                expanded={focusId ? item.id === focusId : i === 0}
                focus={item.id === focusId}
              />
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}

export default function News(p: PanelProps) {
  const { section, game: s, open } = p
  const [tab, setTab] = useState<'quarter' | 'rivals' | 'archive' | 'atlas'>(
    section === 'atlas' ? 'atlas' : 'quarter',
  )
  const [selection, setSelection] = useState({ actor: '', id: '' })
  const [pinned, setPinned] = useState({
    id: section?.startsWith('story:') ? section.slice(6) : '',
    count: 0,
  })
  const [origin, setOrigin] = useState<string>()
  const traceTheme = (id: string) => {
    setOrigin(id)
    setTab('atlas')
  }
  const active = activeEvents(s.turn)
  const all = events(s.turn)
  const fresh = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (section !== 'unlocks' || tab !== 'quarter') return
    const frame = requestAnimationFrame(() => fresh.current?.scrollIntoView({ block: 'center' }))
    return () => cancelAnimationFrame(frame)
  }, [section, tab])
  const ranked = competitors(s.turn, s.expert)
  const trackFor = (id: string) => {
    const rival = ranked.find(r => r.records.some(e => e.id === id))
    if (rival)
      return () => {
        setSelection({ actor: rival.actor, id })
        setTab('rivals')
      }
  }
  const applied = (e: Milestone) => active.some(a => a.id === e.id)
  const f = outlook(s)
  return (
    <div className="workspace news-workspace">
      <Tabs
        label={tr('行业情报', 'Timeline')}
        value={tab}
        onChange={tab => {
          setOrigin(undefined)
          setTab(tab)
        }}
        options={[
          ['quarter', tr('本季动态', 'This quarter')],
          ['rivals', tr('对手轨迹', 'Rivals')],
          ['archive', tr('历史档案', 'Archive')],
          ['atlas', <span data-testid="history-map">{tr('史实图谱', 'History map')}</span>],
        ]}
      />
      {tab === 'atlas' ? (
        <Atlas {...p} origin={origin} />
      ) : tab === 'rivals' ? (
        <Rivals
          {...p}
          active={active}
          list={ranked}
          selected={selection.actor}
          focusId={selection.id}
          select={actor => setSelection({ actor, id: '' })}
        />
      ) : tab === 'archive' ? (
        <Archive {...p} traceTheme={traceTheme} active={active} trackFor={trackFor} />
      ) : (
        <div className="spread">
          <section className="stack">
            <h3>
              {when(s.turn)}
              <small>{tr(all.length + ' 条公开记录', 'Public records · ' + all.length)}</small>
            </h3>
            <div>
              {[...active, ...all.filter(x => !applied(x))].map((item, i) => (
                <Headline
                  {...p}
                  item={item}
                  key={item.id + pinned.count}
                  active={active}
                  traceTheme={traceTheme}
                  track={trackFor(item.id)}
                  expanded={pinned.id ? pinned.id === item.id : i === 0}
                  focus={pinned.id === item.id}
                />
              ))}
            </div>
          </section>
          <aside className="summary stack">
            <h3>
              {tr('对经营的影响', 'Business impact')}
              <small>{tr('本季模拟', 'Simulation')}</small>
            </h3>
            <div ref={fresh} className="unlock-anchor">
              <Unlocks game={s} open={open} />
            </div>
            <div className="grid2">
              <KeyStat
                label={tr('市场能力门槛', 'Market bar')}
                sub={tr('基础前沿 ', 'Frontier ') + decimal(frontier(s.turn))}
              >
                {decimal(f.bar)}
              </KeyStat>
              <KeyStat
                label={tr('线上模型', 'Live model')}
                sub={
                  f.m
                    ? tr('适配差值 ', 'Fit gap ') + (f.gap > 0 ? '+' : '') + decimal(f.gap)
                    : tr('待发布', 'Not live')
                }
              >
                {f.m?.quality ?? '—'}
              </KeyStat>
            </div>
            <div>
              {active.map(e => (
                <button
                  key={e.id}
                  className="impact-link"
                  onClick={() => setPinned({ id: e.id, count: pinned.count + 1 })}
                >
                  <span>{impactNames[e.impact]}</span>
                  <b>{effectText(e, s)}</b>
                  <ChevronRight size={14} />
                </button>
              ))}
            </div>
            <p>
              {tr(
                '点击影响查看应对方法。同类冲击只取最强的一条，强度相同时取最早公开的事件。',
                'Select an effect to see your options. Only the strongest event in each category applies. The earliest breaks a tie.',
              )}
            </p>
            <div className="row-left">
              <button className="btn secondary" onClick={() => open('research')}>
                {tr('调整技术路线', 'Tech tree')}
              </button>
              <button className="btn secondary" onClick={() => open('product')}>
                {tr('调整产品', 'Products')}
              </button>
            </div>
            <div className="bottom">
              <Hint>
                {tr(
                  '经营界面使用化名。史实图谱可对照原名和原文。冲击数值为模拟。',
                  'For real names and sources, open the History map. Business effects are simulated.',
                )}
              </Hint>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
