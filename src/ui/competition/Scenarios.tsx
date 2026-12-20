import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Cpu,
  FileUp,
  Flag,
  FlaskConical,
  Globe2,
  LockKeyhole,
  Medal,
  Orbit,
  Swords,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { Source } from '../Elements'
import { tr } from '../../i18n'
import { when, year, yuan } from '../../game/format'
import { ACCELERATORS } from '../../lab'
import { chapters, seasonInfo, seasonName, week, type Season } from '../../competition/seasons'
import { challenger, goalsFor, officialRun, replay, type Opponent, type Run } from '../../competition/replay'
import { archive, loadBackup, logRun, type Match } from '../../competition/vault'
import { inDivision } from '../../competition/ranking'
import { startSeason } from '../../competition/seasons'
import { building, FrameTitle, Objectives, Setting, Stars, type Go } from './common'
import './scenarios.css'

export type Launch = (id: Season, opponent?: Run) => void
function best(id: Season) {
  return archive()
    .items.filter(r => r.card.season === id && r.card.ranked && r.source === 'player')
    .sort((a, b) => b.card.scores.score! - a.card.scores.score!)[0]
}
function Scenario({ id, launch, board }: { id: Season; launch: Launch; board: () => void }) {
  const info = seasonInfo(id)
  const { game: g } = useMemo(() => startSeason(id, 'Nova'), [id])
  const pb = best(id)
  return (
    <div className="eo-scenario" key={id}>
      <div className="eo-intro">
        <div>
          <div className="eo-kicker">
            {when(info.start)} → {when(info.end)}
          </div>
          <h2>{info.title}</h2>
          <p>
            {info.story} {info.url && <Source url={info.url}>{tr('来源', 'Source')}</Source>}
          </p>
        </div>
        <img src={building(id)} alt="" />
      </div>
      <div className="eo-equip">
        <b>{yuan(g.cash)}</b>
        <span>
          <UsersRound size={16} /> {g.team}
        </span>
        <span>
          <FlaskConical size={16} /> {g.points} RP
        </span>
        <span>
          <Cpu size={16} />{' '}
          {g.fleet.count
            ? g.fleet.count + ' × ' + ACCELERATORS.find(x => x.id === g.fleet.gpu)?.name
            : tr('暂无集群', 'No chips')}
        </span>
      </div>
      <div className="eo-row">
        <LockKeyhole size={15} />
        {info.restriction} · {tr('史实研发', 'Historical')}
      </div>
      <Objectives goals={goalsFor(id, [])} />
      <p className="eo-note">
        {tr(
          '截止季须完成主目标且未破产。每个额外目标加一星。',
          'Stay solvent and meet the main goal by the deadline. Each bonus adds one star.',
        )}
      </p>
      <div className="eo-bar">
        <button className="eo-btn primary" data-testid="eo-start" onClick={() => launch(id)}>
          {tr('开始挑战', 'Start challenge')}
          <ArrowRight size={17} />
        </button>
        <button className="eo-row" onClick={board}>
          <Trophy size={17} />
          {pb ? tr('最佳 ', 'Best ') + pb.card.scores.score : tr('查看排行', 'Rankings')}
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
export function Chapters({
  launch,
  board,
  initial,
  remember,
}: {
  launch: Launch
  initial?: Season
  remember: (s: Season) => void
  board: (id: Season) => void
}) {
  const [id, select] = useState<Season>(initial ?? 'attention')
  const stars = chapters.reduce((n, c) => n + (best(c)?.card.stars ?? 0), 0)
  return (
    <div className="eo-episodes">
      <div>
        <FrameTitle code={tr('六段产业史', 'Six turning points')} tools={<Stars n={Math.floor(stars / 6)} />}>
          {tr('改写历史', 'Rewrite history')} <small>{stars} / 18</small>
        </FrameTitle>
        <div className="eo-chapter-list">
          {chapters.map(c => (
            <button
              key={c}
              data-testid={'eo-chapter-' + c}
              aria-pressed={id === c}
              onClick={() => {
                select(c)
                remember(c)
              }}
            >
              <b>{year(seasonInfo(c).start)}</b>
              <span>{seasonInfo(c).title}</span>
              <Stars n={best(c)?.card.stars ?? 0} />
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      </div>
      <Scenario id={id} launch={launch} board={() => board(id)} />
    </div>
  )
}
export function Arena({
  launch,
  restore,
  go,
  board,
  initialWeekly = false,
  remember,
}: {
  launch: Launch
  remember: (weekly: boolean) => void
  restore: (data: Match) => void
  go: Go
  board: (id: Season) => void
  initialWeekly?: boolean
}) {
  const [weekly, set] = useState(initialWeekly)
  const [strategy, selectStrategy] = useState<Opponent>('Vector')
  const input = useRef<HTMLInputElement>(null)
  const [friend, select] = useState<Run>()
  const [backup, retain] = useState<Match>()
  const [error, report] = useState('')
  const personal = archive()
    .items.filter(i => i.source === 'player' && i.card.ranked)
    .sort((a, b) => b.card.scores.score! - a.card.scores.score!)
    .filter((c, i, all) => all.findIndex(x => inDivision(x.card, c.card)) === i)
  const [pb, pick] = useState(personal.find(i => i.mine.season === 'career')?.card.id ?? personal[0]?.card.id)
  const target = personal.find(i => i.card.id === pb)
  async function read(file: File) {
    select(undefined)
    retain(undefined)
    report('')
    try {
      if (file.size > 2_100_000) throw Error(tr('文件过大', 'File too large'))
      const body = await file.text()
      const saved = loadBackup(body)
      if (saved) {
        retain(saved)
        return
      }
      const run = challenger(body)
      select(run)
      logRun(run, 'friend')
    } catch (e) {
      report(e instanceof Error ? e.message : tr('读取失败', 'Read failed'))
    }
  }
  const current = week()
  return (
    <div className="eo-episodes">
      <div className="eo-stack">
        <FrameTitle code={tr('同种子 · 同规则', 'Same seed · Same rules')}>
          {tr('选择赛场', 'Choose a match')}
        </FrameTitle>
        <div className="eo-choices">
          <button
            aria-pressed={!weekly}
            onClick={() => {
              set(false)
              remember(false)
            }}
          >
            <Swords />
            {tr('影子对战', 'Ghost duel')}
            <ChevronRight />
          </button>
          <button
            aria-pressed={weekly}
            data-testid="eo-weekly"
            onClick={() => {
              set(true)
              remember(true)
            }}
          >
            <CalendarDays />
            {tr('每周挑战', 'Weekly challenge')}
            <ChevronRight />
          </button>
          <button onClick={() => go('giants')}>
            <Orbit />
            {tr('历史巨头 PK', 'Rival race')}
            <ChevronRight />
          </button>
          <button onClick={() => go('board')}>
            <Globe2 />
            {tr('排行榜选手', 'Ranked players')}
            <ChevronRight />
          </button>
        </div>
        <p className="eo-note">
          {weekly
            ? tr(
                '周一 UTC 00:00 更新。本周统一开局，达标可收藏纪念徽章。',
                'Resets Monday at 00:00 UTC. Clear the shared start to collect a weekly badge.',
              )
            : tr(
                '重放相同条件下的决策。每次结算后才揭示对手当季行动。',
                'Play under identical conditions. Rival moves appear only after you settle each quarter.',
              )}
        </p>
      </div>
      {weekly ? (
        <Scenario id={current} launch={launch} board={() => board(current)} />
      ) : (
        <div className="eo-opponents">
          <div className="eo-intro">
            <div>
              <div className="eo-kicker">VS / {strategy}</div>
              <h2>{tr('挑战官方策略', 'Official strategy')}</h2>
              <p>{tr('普通 · 史实 · 39 季', 'Standard · Historical · 39 quarters')}</p>
              <div className="eo-toggle eo-strategies">
                {(['Vector', 'Zenith'] as const).map(name => (
                  <button
                    key={name}
                    aria-pressed={name === strategy}
                    data-testid={'eo-strategy-' + name}
                    onClick={() => selectStrategy(name)}
                  >
                    {name} · {name === 'Vector' ? tr('常规', 'Classic') : tr('高阶', 'Elite')}
                  </button>
                ))}
              </div>
              <button
                className="eo-btn primary"
                data-testid="eo-official"
                onClick={() => launch('career', officialRun(strategy))}
              >
                <Flag size={17} />
                {tr('对战 ', 'Play ')}
                {strategy}
              </button>
            </div>
            <img alt="" src={building('career')} />
          </div>
          <div className="eo-stack">
            <h3>
              <FileUp size={19} /> {tr('导入好友对局或本机备份', 'Import a run or backup')}
            </h3>
            <input
              ref={input}
              hidden
              type="file"
              accept=".json,application/json"
              data-testid="eo-import"
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) void read(f)
                e.target.value = ''
              }}
            />
            <div className="eo-wrap">
              <button className="eo-btn" onClick={() => input.current?.click()}>
                {tr('选择 JSON', 'Choose JSON')}
              </button>
              {backup && (
                <button className="eo-btn hot" data-testid="eo-restore" onClick={() => restore(backup)}>
                  <Check size={16} />
                  {tr('恢复 ', 'Resume ')}
                  {seasonName(backup.mine.season)}
                </button>
              )}
              {friend && (
                <button
                  className="eo-btn hot"
                  data-testid="eo-friend"
                  onClick={() => launch(friend.entry.season, friend)}
                >
                  <Check size={16} />
                  {tr('挑战 ', 'Challenge ')}
                  {friend.session.game.name}
                </button>
              )}
            </div>
            {backup ? (
              <small>
                {backup.mine.trace.company} · {when(seasonInfo(backup.mine.season).start)} · #
                {backup.mine.trace.seed}
              </small>
            ) : friend ? (
              <small>
                {seasonName(friend.entry.season)} · <Setting {...friend.entry.trace} /> ·{' '}
                {friend.frames.length - friend.start} Q · #{friend.entry.trace.seed}
              </small>
            ) : (
              <p className="eo-note">
                {tr(
                  '新版生涯档与竞技回放按最后结算季对战。私有备份可继续未完对局。',
                  'Race a save or replay up to the last settled quarter. A private backup resumes a match.',
                )}
              </p>
            )}
            {error && (
              <div role="alert" className="eo-alert">
                {error}
              </div>
            )}
          </div>
          <div className="eo-stack">
            <h3>
              <Medal size={19} /> {tr('挑战个人最佳', 'Race a personal best')}
            </h3>
            {target ? (
              <div className="eo-wrap">
                <select value={pb} onChange={e => pick(e.target.value)}>
                  {personal.map(i => (
                    <option key={i.card.id} value={i.card.id}>
                      {seasonName(i.mine.season)} · <Setting {...i.card} /> · {i.card.name} ·{' '}
                      {i.card.scores.score}
                    </option>
                  ))}
                </select>
                <button className="eo-btn" onClick={() => launch(target.mine.season, replay(target.mine))}>
                  {tr('挑战', 'Play')}
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <p className="eo-note">
                {tr(
                  '完成任意生涯或通过挑战后，可与自己的记录对战。',
                  'Finish a career or clear a challenge to race your own run.',
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
