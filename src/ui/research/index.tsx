import { evidenceFor } from '../../history/references'
import { Source } from '../Elements'
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  Cpu,
  Database,
  FlaskConical,
  Layers,
  Lightbulb,
  LocateFixed,
  LockKeyhole,
  MessagesSquare,
  Zap,
} from 'lucide-react'
import type { PanelProps } from '../contracts'
import { ages } from '../../game/ages'
import { researchGain } from '../../game/business'
import { branches, comma, when } from '../../game/format'
import { alias } from '../../game/world'
import { isEn, tr } from '../../i18n'
import type { Tech } from '../../lab'
import {
  ageTops,
  columns,
  describe,
  edges,
  lane,
  nodes,
  nodeWidth,
  nodeHeight,
  routeTo,
  treeHeight,
  type Entry,
} from './tree'
import './panel.css'

const icons = [Layers, Cpu, Database, MessagesSquare]
const pairs = [0, 2]

function preferred(items: Entry[], turn: number) {
  const rank = (t: Entry) => (!t.reason ? 0 : !t.locked ? 1 : !t.known ? 2 : 3)
  return [...items].sort(
    (a, b) => rank(a) - rank(b) || Math.abs(a.tech.turn - turn) - Math.abs(b.tech.turn - turn),
  )[0]
}

function StateMark({ item }: { item: Entry }) {
  if (item.known) return <Check size={15} />
  if (item.locked) return <LockKeyhole size={13} />
  if (item.reason) return <Clock3 size={14} />
  return <span className="eoe-rd-dot" />
}

function Wires({
  start,
  route,
  selected,
  known,
}: {
  start: number
  route: Set<string>
  selected: string
  known: string[]
}) {
  const lines = edges
    .filter(e => e.column === start || e.column === start + 1)
    .map(e => ({ ...e, active: route.has(e.to) || e.from === selected }))
    .sort((a, b) => Number(a.active) - Number(b.active))
  return (
    <svg
      className="eoe-rd-wires"
      aria-hidden="true"
      viewBox={`0 0 ${lane * 2} ${treeHeight}`}
      preserveAspectRatio="none"
    >
      {lines.map(e => (
        <path
          key={e.from + e.to}
          d={e.path}
          data-cross={e.cross}
          data-active={e.active}
          data-known={known.includes(e.to)}
        />
      ))}
    </svg>
  )
}

function Details({
  item,
  game,
  dispatch,
  locate,
}: Pick<PanelProps, 'game' | 'dispatch'> & {
  item: Entry
  locate: (id: string) => void
}) {
  const { tech, boost, catching, cost, base, known, reason, previous, next, age } = item
  const Icon = icons[item.column]
  const reference = evidenceFor(tech.id)
  const lead = tech.turn - game.turn
  const future = lead > (game.historical ? 0 : 8)
  const discounted = base !== cost
  const name = alias(tech.name)
  const priceNote =
    lead > 0
      ? tr(`超前 ${lead} 季`, `${lead} ${lead === 1 ? 'quarter' : 'quarters'} early`)
      : lead < 0
        ? tr('普及折价', 'Adoption discount')
        : tr('当季原价', 'Base cost')
  const link = (other: Tech) => {
    const cross = other.branch !== tech.branch
    const learned = game.tech.includes(other.id)
    const name = alias(other.name)
    return (
      <button
        type="button"
        key={other.id}
        onClick={() => locate(other.id)}
        aria-label={tr(
          `定位${branches[other.branch]}的${name}${learned ? '，已学' : ''}`,
          `Go to ${name} in ${branches[other.branch]}${learned ? ', researched' : ''}`,
        )}
      >
        {learned && <Check size={14} />}
        {cross && <span className="eoe-rd-other">{branches[other.branch]}</span>}
        {name}
        <ChevronRight size={14} />
      </button>
    )
  }
  return (
    <section className="eoe-rd-details" aria-label={tr('技术详情', 'Technology details')}>
      <div className="eoe-rd-meta">
        <Icon size={16} /> {branches[tech.branch]}
        <span>{ages[age].name}</span>
        <span>
          {tr('参考', 'Ref.')} {when(tech.turn)}
        </span>
      </div>
      <div className="eoe-rd-heading" aria-live="polite">
        <h3>{name}</h3>
        <span>
          <StateMark item={item} />
          {item.status}
        </span>
      </div>
      <p className="eoe-rd-benefit">{alias(tech.summary)}</p>
      {reference && tech.turn <= game.turn && (
        <div className="rd-source">
          <Source url={reference.url}>
            {tr('公开资料', 'Source')} · {reference.date}
          </Source>
        </div>
      )}

      {!known && (
        <div className="eoe-rd-cost">
          <div className="eoe-rd-quote">
            <span>
              {future ? tr('参考成本', 'Base cost') : priceNote}
              {lead > 0 && !future && <small>{tr('每季 +15%', '+15% per quarter')}</small>}
              {lead < 0 && <small>{tr('每季 −5%，最低六折', '−5% per qtr, min 60%')}</small>}
            </span>
            <strong>
              {!future && tech.cost !== base && (
                <span>
                  {tr('原价', 'Base')} {tech.cost} →{' '}
                </span>
              )}
              {future ? tech.cost : base} {tr('科研点', 'RP')}
            </strong>
          </div>
          {future && (
            <span className="eoe-rd-lead">
              {game.historical
                ? tr('史实研发 · 参考季度解锁', 'Historical · unlocks in the reference quarter')
                : tr(
                    '最多超前 8 季，每提前一季加价 15%',
                    'Research up to 8 quarters early for +15% per quarter.',
                  )}
            </span>
          )}
          {boost && (
            <div className="eoe-rd-boost" data-met={boost[1]}>
              <Lightbulb size={16} />
              <span>
                {boost[1] ? tr('已启发', 'Boosted') : tr('启发', 'Boost')} · {boost[0]}
              </span>
              <strong>{boost[1] ? '−40%' : tr('可省 40%', 'Save 40%')}</strong>
            </div>
          )}
          {catching && (
            <div className="eoe-rd-quote">
              <span>{tr('技术追赶', 'Catch-up discount')}</span>
              <strong>−25%</strong>
            </div>
          )}
          {!future && discounted && (
            <div className="eoe-rd-quote">
              <span>{tr('折后成本', 'Final cost')}</span>
              <strong>
                {cost} {tr('科研点', 'RP')}
              </strong>
            </div>
          )}
        </div>
      )}

      <div className="eoe-rd-links">
        <div>
          <span>{tr('前置', 'Requires')}</span>
          <div>{previous.length ? previous.map(link) : <span>{tr('无前置要求', 'None')}</span>}</div>
        </div>
        {next.length > 0 && (
          <div>
            <span>{tr('后续', 'Leads to')}</span>
            <div>{next.map(link)}</div>
          </div>
        )}
      </div>

      <div className="eoe-rd-action">
        {known ? (
          <div className="eoe-rd-done">
            <CircleCheck size={18} />
            {tr('已掌握此技术', 'Already researched')}
          </div>
        ) : (
          <>
            {reason && <p>{reason}</p>}
            <button
              type="button"
              disabled={!!reason}
              aria-label={
                reason
                  ? tr(`无法研发${name}，${reason}`, `Cannot research ${name}. ${reason}`)
                  : tr(
                      `研发${name}，消耗 ${cost} 科研点和 1 行动点`,
                      `Research ${name} for ${cost} RP and 1 AP`,
                    )
              }
              onClick={() => dispatch({ type: 'research', id: tech.id })}
            >
              <strong>{tr('研发', 'Research')}</strong>
              {!future && (
                <span>
                  <FlaskConical size={16} />
                  {cost} {tr('科研点', 'RP')}
                </span>
              )}
              <span>
                <Zap size={16} />1 {tr('行动点', 'AP')}
              </span>
            </button>
          </>
        )}
      </div>
    </section>
  )
}

export default function ResearchPanel({ game, dispatch, open, section }: PanelProps) {
  const items = nodes.map(node => describe(game, node))
  const available = items.filter(t => !t.reason)
  const [id, setId] = useState(
    () =>
      items.find(t => section === 'tech:' + t.tech.id)?.tech.id ??
      (!game.turn && !game.tech.length
        ? game.historical
          ? 'bpe'
          : 'causal'
        : preferred(items, game.turn).tech.id),
  )
  const selected = items.find(t => t.tech.id === id)!
  const pair = selected.column < 2 ? 0 : 2
  const route = routeTo(id)
  const scroll = useRef<HTMLDivElement>(null)
  const canvas = useId()
  const dotId = useId()
  const [visibleAge, setVisibleAge] = useState(selected.age)
  const focusNode = useRef(false)
  const initialized = useRef(false)
  const locatedTop = useRef(0)
  const gain = researchGain(game)
  const learned = items.filter(t => t.known).length

  function view(y: number, age: number, alignTop = false) {
    const el = scroll.current!
    el.scrollTop = alignTop
      ? Math.max(ageTops[age], y + nodeHeight / 2 + 10 - el.clientHeight)
      : Math.max(0, y - el.clientHeight * 0.4)
    locatedTop.current = el.scrollTop
    setVisibleAge(age)
  }
  // 弹窗首次显示、切换详情和旋转设备都可能改变树的可见高度。
  // 在布局完成后只滚动科技图，避免 scrollIntoView 带动外层对话框。
  useLayoutEffect(() => {
    const el = scroll.current!
    function reveal() {
      if (!el.clientHeight) return
      const top = selected.y - nodeHeight / 2 - el.scrollTop
      if (!initialized.current || top < 4 || top + nodeHeight > el.clientHeight - 4) {
        view(selected.y, selected.age)
      }
      initialized.current = true
    }
    reveal()
    if (focusNode.current) {
      el.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
      focusNode.current = false
    }
    const track = new ResizeObserver(reveal)
    track.observe(el)
    return () => track.disconnect()
  }, [id])

  function locate(target: string, focus = false) {
    const node = items.find(t => t.tech.id === target)!
    focusNode.current = focus
    setId(target)
    view(node.y, node.age)
  }
  function selectNode(item: Entry) {
    if (id === item.tech.id) view(item.y, item.age)
    setVisibleAge(item.age)
    setId(item.tech.id)
  }
  function cycle() {
    const index = available.findIndex(t => t.tech.id === id)
    const next = available[(index + 1) % available.length]
    if (next) locate(next.tech.id)
  }
  function jumpAge(age: number) {
    const inAge = items.filter(t => t.age === age)
    const samePair = inAge.filter(t => t.column === pair || t.column === pair + 1)
    const narrow = !scroll.current!.querySelector<HTMLElement>('.eoe-rd-pair[data-current="false"]')!
      .offsetWidth
    const target = preferred(narrow && samePair.length ? samePair : inAge, game.turn)
    setId(target.tech.id)
    view(target.y, age, true)
  }
  function jumpGroup(group: Entry[]) {
    const here = group.filter(t => t.age === visibleAge)
    locate(preferred(here.length ? here : group, game.turn).tech.id)
  }
  function trackAge() {
    const el = scroll.current!
    if (el.scrollTop === locatedTop.current) return
    locatedTop.current = -1
    const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    setVisibleAge(
      bottom ? ages.length - 1 : ageTops.findLastIndex(top => top <= el.scrollTop + el.clientHeight * 0.4),
    )
  }
  function navigate(event: KeyboardEvent, item: Entry) {
    const key = event.key
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    const direction = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight'
    const targets = items.filter(n =>
      horizontal
        ? n.column === item.column + direction
        : n.column === item.column && (n.y - item.y) * direction > 0,
    )
    const target = targets.sort((a, b) => Math.abs(a.y - item.y) - Math.abs(b.y - item.y))[0]
    if (target) locate(target.tech.id, true)
  }

  return (
    <div className="eoe-rd-root">
      <div className="eoe-rd-toolbar">
        <div className="eoe-rd-balance">
          <FlaskConical size={19} />
          <strong>{comma(game.points)}</strong>
          <span title={tr('科研点', 'Research points')}>{tr('科研点', 'RP')}</span>
          <button
            type="button"
            title={tr('查看团队与科研产出', 'View team and research output')}
            disabled={game.status !== 'playing'}
            onClick={() => open('staff')}
          >
            +{gain} / {tr('季', 'qtr')} <ArrowUpRight size={14} />
          </button>
        </div>
        <div
          className="eoe-rd-progress"
          role="progressbar"
          aria-live="polite"
          aria-label={tr('已学技术', 'Technologies researched')}
          aria-valuenow={learned}
          aria-valuemax={items.length}
        >
          <span>{tr('已学', 'Researched')}</span> <strong>{learned}</strong> / {items.length}
          <div>
            <span style={{ width: `${(learned / items.length) * 100}%` }} />
          </div>
        </div>
        <button className="rd-trials" data-testid="open-trials" onClick={() => open('trials')}>
          {tr('技术试点', 'Trials')}
          <ArrowUpRight size={15} />
        </button>
        <button
          type="button"
          className="eoe-rd-locate"
          onClick={cycle}
          disabled={!available.length}
          aria-controls={canvas}
          aria-label={tr(
            `定位可研，共 ${available.length} 项`,
            `Find next technology, ${available.length} ready`,
          )}
          title={tr(
            '依次定位本季可立即研发的技术',
            'Cycle through technologies you can research this quarter',
          )}
        >
          <LocateFixed size={17} />
          {!isEn() && <span>定位</span>}
          {tr('可研', 'Ready')} {available.length}
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="eoe-rd-body">
        <section className="eoe-rd-map" aria-label={tr('研发路线', 'Research paths')}>
          <div className="eoe-rd-columns">
            {columns.map((branch, i) => {
              const Icon = icons[i]
              return (
                <button
                  type="button"
                  key={branch}
                  className="eoe-rd-branch"
                  title={tr(`定位${branches[branch]}`, `Go to ${branches[branch]}`)}
                  onClick={() => jumpGroup(items.filter(t => t.column === i))}
                >
                  <Icon size={16} />
                  {branches[branch]}
                </button>
              )
            })}
            {pairs.map(start => (
              <button
                type="button"
                key={start}
                className="eoe-rd-switch"
                aria-pressed={pair === start}
                onClick={() => jumpGroup(items.filter(t => t.column === start || t.column === start + 1))}
              >
                {branches[columns[start]]} / {branches[columns[start + 1]]}
              </button>
            ))}
          </div>
          <div className="eoe-rd-scroll" id={canvas} ref={scroll} onScroll={trackAge}>
            <div className="eoe-rd-canvas" style={{ height: treeHeight }}>
              <svg className="eoe-rd-dots" width="100%" height="100%" aria-hidden="true">
                <pattern id={dotId} width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="8" cy="8" r="0.85" fill="var(--line)" />
                </pattern>
                <rect width="100%" height="100%" fill={`url(#${dotId})`} />
              </svg>
              {/* 时代标题留在无纵线的列内，末次分界的直连线从第一列穿过。 */}
              {ages.slice(1).map((era, i) => (
                <div key={era.start} className="eoe-rd-boundary" style={{ top: ageTops[i + 1] - 28 }}>
                  <span style={{ gridColumn: i === 2 ? 2 : 1 }}>
                    {era.numeral}　{era.name}
                  </span>
                </div>
              ))}
              {pairs.map(start => (
                <div key={start} className="eoe-rd-pair" data-current={pair === start}>
                  <Wires start={start} route={route} selected={id} known={game.tech} />
                  {items
                    .filter(t => t.column === start || t.column === start + 1)
                    .map(item => {
                      const { tech, x, y, status, cost, known, boost } = item
                      const future = tech.turn > game.turn + (game.historical ? 0 : 8)
                      const hint = future
                        ? tr('最早 ', 'From ') + when(tech.turn - (game.historical ? 0 : 8))
                        : cost + tr(' 点', ' RP')
                      const name = alias(tech.name)
                      return (
                        <button
                          type="button"
                          key={tech.id}
                          data-tech={tech.id}
                          data-age={item.age}
                          className="eoe-rd-node"
                          aria-pressed={id === tech.id}
                          tabIndex={id === tech.id ? 0 : -1}
                          data-status={item.statusKey}
                          data-route={route.has(tech.id)}
                          style={{
                            left: `${((x - nodeWidth / 2) * 50) / lane}%`,
                            top: y - nodeHeight / 2,
                            width: `${(nodeWidth * 50) / lane}%`,
                            height: nodeHeight,
                          }}
                          title={name + ' · ' + (item.reason || tr('可立即研发', 'Ready to research'))}
                          aria-label={[branches[tech.branch], name, status, known ? '' : hint]
                            .filter(Boolean)
                            .join(tr('，', ', '))}
                          onKeyDown={event => navigate(event, item)}
                          onClick={() => selectNode(item)}
                        >
                          <strong>{name}</strong>
                          <span>
                            <StateMark item={item} />
                            {!future && status}
                            {!known && <span>{hint}</span>}
                            {!known && boost?.[1] && <Lightbulb size={14} className="eoe-rd-lit" />}
                          </span>
                        </button>
                      )
                    })}
                </div>
              ))}
            </div>
          </div>
          <nav className="eoe-rd-ages" aria-label={tr('定位时代', 'Jump to age')}>
            {ages.map((age, i) => (
              <button
                type="button"
                key={age.start}
                aria-current={visibleAge === i ? 'location' : undefined}
                title={`${age.name} · ${when(age.start)} – ${when(age.end)}`}
                onClick={() => jumpAge(i)}
              >
                <b>{age.numeral}</b>
                {age.name.replace(/(时代| Age)$/, '')}
                {i === game.age.index && (
                  <span aria-label={tr('当前时代', 'Current age')} className="eoe-rd-dot" />
                )}
              </button>
            ))}
          </nav>
        </section>
        <Details item={selected} game={game} dispatch={dispatch} locate={locate} />
      </div>
    </div>
  )
}
