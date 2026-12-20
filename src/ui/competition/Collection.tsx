import { useState } from 'react'
import {
  Award,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Boxes,
  CalendarCheck,
  Check,
  ChevronRight,
  Cpu,
  Crown,
  Diamond,
  Download,
  Eye,
  Feather,
  Filter,
  Flame,
  FlaskConical,
  Gem,
  Globe2,
  GraduationCap,
  HandCoins,
  History,
  Layers,
  Leaf,
  LockKeyhole,
  Medal,
  Network,
  Orbit,
  Radio,
  Ratio,
  Shield,
  Star,
  Swords,
  Target,
  Trophy,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  Wind,
} from 'lucide-react'
import { tr } from '../../i18n'
import { short, when } from '../../game/format'
import { badges, groups, groupTitle, rarity, type Badge } from '../../competition/badges'
import { archive, downloadRecord, forget, recordStats, type RecordItem } from '../../competition/vault'
import { seasonName, seasonInfo, weeklyRule, weeklyRules, type Season } from '../../competition/seasons'
import { replay, type Run } from '../../competition/replay'
import { FrameTitle, Setting, Stars } from './common'
import './collection.css'

const emblems = [
  Cpu,
  FlaskConical,
  Layers,
  Boxes,
  Orbit,
  Network,
  BookOpen,
  Feather,
  Eye,
  Shield,
  Flame,
  Ratio,
  GraduationCap,
  Gem,
  Radio,
  Wind,
  Leaf,
  Globe2,
  HandCoins,
  Wallet,
  Users,
  TrendingUp,
  Diamond,
  Crown,
  Trophy,
  Award,
  Users,
  Shield,
  Network,
  CalendarCheck,
  Star,
  BadgeCheck,
  Swords,
  Flame,
  Shield,
  Leaf,
  Cpu,
  Globe2,
  TrendingUp,
  FlaskConical,
  Network,
  Boxes,
  Diamond,
  Crown,
  Target,
  Wind,
]
function Emblem({ i, on, tier, hidden }: { i: number; on: boolean; tier: number; hidden: boolean }) {
  const Icon = hidden ? LockKeyhole : (emblems[i] ?? Medal)
  return (
    <span className="eo-emblem" data-tier={tier} data-on={on}>
      <svg viewBox="0 0 84 90" fill="none" aria-hidden>
        <path
          d="M42 3L77 23V64L42 85L7 64V23Z"
          fill="var(--medal-face)"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M42 8L72 26V61L42 79L12 61V26Z" stroke="currentColor" opacity=".45" />
        <path d="M10 62L42 80L74 62L42 85Z" fill="currentColor" />
        {tier > 0 && <path d="M28 18L42 10L56 18M28 69L42 77L56 69" stroke="currentColor" strokeWidth="3" />}
        {tier > 1 && <path d="M7 23L15 28V59L7 64M77 23L69 28V59L77 64" fill="currentColor" />}
        {tier === 3 && <path d="M33 8L42 0L51 8L42 16Z" fill="currentColor" />}
      </svg>
      <Icon size={27} />
    </span>
  )
}
export function Hall({ run }: { run: Run }) {
  const book = archive().collection
  const all = badges(run)
  const [category, change] = useState('all')
  const [mode, filter] = useState(false)
  const [selected, pick] = useState('')
  const shown = all.filter(
    b => (category === 'all' || b.group === category) && (!mode || book.unlocked[b.id]),
  )
  const focus = shown.find(b => b.id === selected) ?? shown[0]
  const found = focus ? book.unlocked[focus.id] : undefined
  const hidden = focus?.hidden && !found
  function progress(b: Badge) {
    return book.unlocked[b.id] ? b.target : (book.best[b.id] ?? 0)
  }
  const total = all.filter(b => book.unlocked[b.id]).length
  return (
    <div className="eo-stack">
      <FrameTitle
        code={tr('生涯收藏 · 无属性加成', 'Career collection · Cosmetic only')}
        tools={
          <button className="eo-btn" aria-pressed={mode} onClick={() => filter(!mode)}>
            {mode ? <Check size={16} /> : <Filter size={16} />}
            {tr('只看已解锁', 'Unlocked only')}
          </button>
        }
      >
        {total} <small>/ {all.length}</small> {tr('枚徽章', 'badges')}
      </FrameTitle>
      <div className="eo-toggle eo-cats">
        <button aria-pressed={category === 'all'} onClick={() => change('all')}>
          {tr('全部', 'All')}
        </button>
        {groups.map(g => (
          <button key={g} onClick={() => change(g)} aria-pressed={category === g}>
            {groupTitle(g)}
          </button>
        ))}
      </div>
      <div className="eo-hall">
        <div className="eo-wall">
          {shown.map(b => {
            const on = !!book.unlocked[b.id]
            const secret = b.hidden && !on
            return (
              <button
                key={b.id}
                data-testid={'eo-badge-' + b.id}
                onClick={() => pick(b.id)}
                data-earned={on}
                aria-pressed={focus === b}
              >
                <Emblem i={all.indexOf(b)} on={on} tier={b.tier} hidden={secret} />
                <span>{secret ? '???' : b.name}</span>
                <i>
                  <b style={{ width: (progress(b) / b.target) * 100 + '%' }} />
                </i>
              </button>
            )
          })}
        </div>
        {focus ? (
          <aside className="eo-detail" key={focus.id}>
            <Emblem i={all.indexOf(focus)} on={!!found} tier={focus.tier} hidden={hidden} />
            <div className="eo-stack">
              <small>
                {rarity(focus.tier)} · {found ? tr('已解锁', 'Unlocked') : tr('未解锁', 'Locked')}
              </small>
              <h3>{hidden ? tr('隐藏成就', 'Secret') : focus.name}</h3>
              <p>{hidden ? tr('达成后揭晓', 'Revealed when earned') : focus.desc}</p>
              {found ? (
                <small>
                  {tr('首次达成', 'First earned')} · {when(found.turn)}
                  <br />
                  {new Date(found.time).toLocaleString()}
                </small>
              ) : (
                !hidden && (
                  <b>
                    {short(progress(focus))} / {short(focus.target)}
                  </b>
                )
              )}
            </div>
          </aside>
        ) : (
          <p>{tr('还没有符合条件的徽章。', 'No badges match this filter.')}</p>
        )}
      </div>
      {!!Object.keys(book.weeks).length && (
        <div className="eo-stack">
          <h3>{tr('每周纪念章', 'Weekly keepsakes')}</h3>
          <div className="eo-wrap eo-keepsakes">
            {Object.entries(book.weeks)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([id, n]) => (
                <div className="eo-row" key={id}>
                  <Emblem
                    i={[28, 0, 6, 19, 15, 5][weeklyRules.indexOf(weeklyRule(id))]}
                    tier={Math.min(n, 3) as 1 | 2 | 3}
                    on
                    hidden={false}
                  />
                  <div>
                    <small>{id.slice(5)} · UTC</small>
                    <b>{seasonInfo(id as Season).restriction}</b>
                    <Stars n={n} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function Records({
  run,
  view,
  duel,
}: {
  run: Run
  view: (run: Run, other?: Run) => void
  duel: (r: Run) => void
}) {
  const [confirm, ask] = useState('')
  const [which, pick] = useState('all')
  const stats = recordStats(archive().items)
  const records = archive().items.filter(
    i => which === 'all' || (which === 'duel' ? i.other : i.source === which),
  )
  function open(i: RecordItem) {
    view(replay(i.mine), i.other ? replay(i.other) : undefined)
  }
  return (
    <div className="eo-stack">
      <FrameTitle
        code={tr('仅在本机保存', 'On this device')}
        tools={
          <div className="eo-toggle">
            {(['all', 'player', 'friend', 'duel'] as const).map((k, i) => (
              <button key={k} onClick={() => pick(k)} aria-pressed={which === k}>
                {[tr('全部', 'All'), tr('我的', 'Mine'), tr('好友', 'Friends'), tr('对战', 'Duels')][i]}
              </button>
            ))}
          </div>
        }
      >
        {tr('对局档案', 'Run archive')}
      </FrameTitle>
      {!!stats.completed && (
        <div data-testid="eo-stats-summary" className="eo-history-stats">
          <div>
            <b>{stats.completed}</b>
            <small>{tr('本人完赛', 'Runs finished')}</small>
          </div>
          <div>
            <b>
              {stats.wins} / {stats.draws} / {stats.losses}
            </b>
            <small>{tr('对战胜 / 平 / 负', 'Duels W / D / L')}</small>
          </div>
          <div>
            <b>{stats.longest}</b>
            <small>{tr('最长连胜', 'Best streak')}</small>
          </div>
          <div>
            <b>{stats.stars} / 18</b>
            <small>{tr('剧本星数', 'Scenario stars')}</small>
          </div>
        </div>
      )}
      {run.frames.length > 0 && !run.complete && which !== 'friend' && which !== 'duel' && (
        <button className="eo-current" onClick={() => view(run)}>
          <History />
          {tr('本局回放', 'Current career')} · {run.session.game.name} · {when(run.frames.length - 1)}
          <ArrowRight size={19} />
        </button>
      )}
      {!records.length && (
        <p>
          {tr(
            '完赛或导入好友对局后，可在这里查看详情。',
            'Finish a run or import a friend’s game to see it here.',
          )}
        </p>
      )}
      {records.map(i => {
        const c = i.card
        const compatible = i.mine.trace.expansionAt === 0 && typeof i.mine.trace.historical === 'boolean'
        return (
          <div className="eo-record" key={c.id}>
            <button className="eo-record-name" onClick={() => open(i)}>
              <span>
                {c.name}
                {i.other ? ' vs ' + i.other.trace.company : ''}{' '}
                <small>{i.source === 'friend' ? tr('好友', 'Friend') : seasonName(c.season)}</small>
              </span>
              <small>
                {new Date(c.time).toLocaleDateString()} · <Setting {...c} /> · #{c.seed} · {c.turns} Q
              </small>
            </button>
            <div className="eo-row">
              {i.outcome !== undefined && (
                <strong className={i.outcome > 0 ? 'eo-red' : 'eo-muted'}>
                  {i.outcome > 0 ? tr('胜', 'Win') : i.outcome === 0 ? tr('平', 'Draw') : tr('负', 'Loss')}
                </strong>
              )}
              {c.season !== 'career' && <Stars n={c.stars} />}
              <b>{c.scores.score}</b>
            </div>
            <div className="eo-wrap">
              <button className="eo-btn" onClick={() => open(i)}>
                {tr('回放', 'Replay')}
                <ChevronRight size={15} />
              </button>
              {compatible && (
                <button
                  className="eo-icon"
                  aria-label={tr('对战', 'Duel')}
                  title={tr('对战', 'Duel')}
                  onClick={() => duel(replay(i.mine))}
                >
                  <Swords size={17} />
                </button>
              )}
              <button
                className="eo-icon"
                title={tr('导出', 'Export')}
                aria-label={tr('导出', 'Export')}
                onClick={() => downloadRecord(i.mine)}
              >
                <Download size={17} />
              </button>
              {confirm === c.id ? (
                <>
                  <button
                    className="eo-btn hot"
                    onClick={() => {
                      forget(c.id)
                      ask('')
                    }}
                  >
                    {tr('确认删除', 'Delete')}
                  </button>
                  <button onClick={() => ask('')}>{tr('取消', 'Cancel')}</button>
                </>
              ) : (
                <button
                  className="eo-icon"
                  title={tr('删除', 'Delete')}
                  aria-label={tr('删除', 'Delete')}
                  onClick={() => ask(c.id)}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
