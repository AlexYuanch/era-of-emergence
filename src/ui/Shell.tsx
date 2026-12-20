import { artUrl } from './assets'
import { tr, isEn } from '../i18n'
import { useState, useEffect, useMemo } from 'react'
import {
  Award,
  Server,
  Workflow,
  Map as MapIcon,
  LayoutGrid,
  ArrowRight,
  ArrowUpRight,
  Atom,
  AudioLines,
  BookOpen,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cpu,
  Flag,
  History,
  Rocket,
  Settings,
  Sparkles,
  TrendingUp,
  Trophy,
  Undo2,
  UserRound,
  UsersRound,
  VolumeX,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Game } from '../game/types'
import { finance, outlook } from '../game/business'
import { ages, goals, gradeTitles, maxAP } from '../game/ages'
import { comma, FINAL_TURN, pct, qtr, short, year, yuan } from '../game/format'
import { Wire } from './pulse/Wire'
import { currentMedal } from '../game/missions'
import { canSprint, pilotLoad } from '../game/opening'
import { ACCELERATORS, familyOf, TECHS } from '../lab'
import type { PanelName, PanelProps } from './contracts'
import type { Step } from './onboarding/lesson'
import { Campus } from './Map'
import { Flow } from './operations/Flow'

interface Props {
  guide?: React.ReactNode
  lesson?: Step | null
  flow: boolean
  setFlow: (value: boolean) => void
  dispatch: PanelProps['dispatch']
  hasCompetition: boolean
  game: Game
  panel: PanelName | null
  open: PanelProps['open']
  saveFailed: boolean
  audio: boolean
  toggleAudio: () => void
  changeLanguage: () => void
  undo?: () => void
}
function Stat({
  resource,
  icon: Icon,
  label,
  value,
  detail,
  onClick,
}: {
  resource?: string
  icon: LucideIcon
  label: string
  value: string
  detail?: string
  onClick: () => void
}) {
  return (
    <button className="hud-stat" data-resource={resource} title={detail || label} onClick={onClick}>
      <Icon size={20} strokeWidth={1.7} />
      <span>
        <small>{label}</small>
        <strong key={value}>{value}</strong>
      </span>
    </button>
  )
}
export function Shell({
  game: s,
  guide,
  lesson,
  flow,
  setFlow,
  dispatch,
  hasCompetition,
  panel,
  open,
  audio,
  toggleAudio,
  undo,
  changeLanguage,
  saveFailed,
}: Props) {
  const [collapsed, setCollapsed] = useState(false)
  const [compact, setCompact] = useState(() => window.innerWidth <= 740 || window.innerHeight <= 575)
  const [mobile, setMobile] = useState(() => window.innerWidth <= 740)
  const [tiny, setTiny] = useState(() => window.innerWidth <= 400)
  useEffect(() => {
    const handle = () => {
      setMobile(window.innerWidth <= 740)
      setCompact(window.innerWidth <= 740 || window.innerHeight <= 575)
      setTiny(window.innerWidth <= 400)
    }
    window.addEventListener('resize', handle)
    return () => window.removeEventListener('resize', handle)
  }, [])
  const gpu = ACCELERATORS.find(x => x.id === s.fleet.gpu)!
  const score = finance(s)
  const task = goals(s)
  const index = task.findIndex(g => !g.achieved)
  const era = ages[s.age.index]
  const dynamic = s.decision || (s.age.index > 0 && !s.age.charter)
  const done = s.status !== 'playing'
  const forecast = useMemo(() => outlook(s), [s])
  const tip =
    s.decision?.title ??
    (s.age.index > 0 && !s.age.charter ? tr('选择时代方针', 'Choose an age policy') : null)
  const text = done
    ? tr('查看结局', 'View result')
    : dynamic
      ? tr('待决事项', 'Decisions')
      : s.turn === FINAL_TURN
        ? tr('终局结算', 'Finish game')
        : tr('结束回合', 'End turn')
  const nav: [PanelName, string, LucideIcon][] = [
    ['research', tr('科技树', 'Tech tree'), Atom],
    ['report', tr('经营报表', 'Reports'), ChartNoAxesCombined],
    ['news', tr('行业年表', 'Timeline'), History],
    ['race', tr('胜利路线', 'Victories'), Trophy],
  ]
  const sprint = canSprint(s)
  const fast = sprint || !!pilotLoad(s)
  const fastTitle = sprint ? tr('极速开局', 'Quick start') : tr('本季试发', 'Pilot launch')
  const family = familyOf(gpu)
  return (
    <main className="game-shell" data-lesson={lesson || undefined} data-view={flow ? 'operations' : 'campus'}>
      <header className="hud">
        <button
          onClick={() => open('help')}
          className="wordmark"
          aria-label={tr('涌现纪元 · 游戏指南', 'Era of Emergence · Field guide')}
        >
          <img alt="" src={artUrl('icon.svg')} />
          {isEn() ? (
            <span lang="en">
              <small>ERA OF</small>
              <b>EMERGENCE</b>
            </span>
          ) : (
            <span>
              <b>涌现纪元</b>
              <small>ERA OF EMERGENCE</small>
            </span>
          )}
        </button>
        <div className={'hud-stats ' + (s.turn > 0 ? 'extended' : '')}>
          <Stat
            resource="cash"
            icon={Wallet}
            label={tr('现金', 'Cash')}
            value={Math.abs(s.cash) < 1e6 ? '¥' + comma(Math.floor(s.cash)) : yuan(s.cash)}
            detail={tr('可用资金 ¥', 'Available cash ¥') + comma(s.cash)}
            onClick={() => open('report')}
          />
          <Stat
            resource="chips"
            icon={Cpu}
            label={family === 'GPU' ? tr('GPU', 'GPUs') : family}
            value={short(s.fleet.count) + tr(family === 'GPU' ? ' 张' : ' 颗', '')}
            detail={
              s.fleet.count
                ? comma(s.fleet.count) + ' × ' + gpu.name + ' · ' + short(gpu.tf * s.fleet.count) + ' TFLOPS'
                : tr('尚未配置芯片', 'No chips installed')
            }
            onClick={() => open('fleet')}
          />
          <Stat
            resource="points"
            icon={Atom}
            label={tr('科研点', mobile ? 'RP' : 'Research')}
            value={comma(s.points)}
            detail={tr('已研究 ', 'Researched ') + s.tech.length + ' / ' + TECHS.length}
            onClick={() => open('research')}
          />
          <Stat
            icon={UsersRound}
            label={tr('团队', 'Team')}
            value={comma(s.team) + tr(' 人', '')}
            onClick={() => open('staff')}
          />
          <Stat
            resource="users"
            icon={UserRound}
            label={tr(tiny ? '用户' : '活跃用户', mobile ? 'Users' : 'Active users')}
            value={short(s.users)}
            onClick={() => open('product')}
          />
          <Stat
            icon={TrendingUp}
            label={tr(tiny ? '估值' : '公司估值', tiny ? 'Value' : 'Valuation')}
            value={yuan(score.value)}
            detail={tr('估值 ¥', 'Equity value ¥') + comma(score.value)}
            onClick={() => open('capital')}
          />
        </div>
        <div className="hud-tools">
          {hasCompetition && (
            <button
              className="icon-btn"
              data-testid="mode-lobby"
              title={tr('模式大厅', 'Game modes')}
              aria-label={tr('模式大厅', 'Game modes')}
              onClick={() => open('competition')}
            >
              <LayoutGrid />
            </button>
          )}
          <button
            data-testid="language"
            className="icon-btn language"
            title={tr('Switch to English', '切换到中文')}
            aria-label={tr('Switch to English', '切换到中文')}
            onClick={changeLanguage}
          >
            {tr('EN', '中文')}
          </button>
          <button
            className="icon-btn"
            title={tr('游戏指南 · ?', 'Field guide · ?')}
            aria-label={tr('游戏指南', 'Field guide')}
            onClick={() => open('help')}
          >
            <CircleHelp />
          </button>
          <button
            className="icon-btn"
            title={audio ? tr('关闭音效', 'Mute sound') : tr('开启音效', 'Enable sound')}
            aria-label={audio ? tr('关闭音效', 'Mute sound') : tr('开启音效', 'Enable sound')}
            onClick={toggleAudio}
          >
            {audio ? <AudioLines /> : <VolumeX />}
          </button>
          <button
            data-testid="settings"
            className={'icon-btn' + (saveFailed ? ' unsaved' : '')}
            title={
              saveFailed
                ? tr('未自动保存，请导出存档', 'Not saved. Export your game.')
                : tr('设置与存档', 'Settings & saves')
            }
            aria-label={
              saveFailed
                ? tr('未自动保存，请导出存档', 'Not saved. Export your game.')
                : tr('设置与存档', 'Settings & saves')
            }
            onClick={() => open('settings')}
          >
            <Settings />
          </button>
        </div>
      </header>
      {guide}
      <section
        className="world"
        aria-label={flow ? tr('运营图', 'Operations') : tr('园区地图', 'Campus map')}
      >
        {flow ? (
          <Flow game={s} forecast={forecast} paused={!!panel} dispatch={dispatch} open={open} />
        ) : (
          <>
            <Campus
              lesson={lesson}
              game={s}
              open={open}
              dispatch={dispatch}
              forecast={forecast}
              paused={!!panel}
              covered={panel === 'competition'}
            />
            <div className="timebox">
              <button className="era-label" onClick={() => open('race')}>
                <span className="era-dot" />
                {era.name}
                {s.age.index > 0 && <em>{gradeTitles[s.age.grade]}</em>}
              </button>
              <div className="season">
                {year(s.turn)} <b>Q{qtr(s.turn)}</b>
              </div>
              <div className="turn-label">
                {tr('第 ', 'Turn ')}
                {String(s.turn + 1).padStart(2, '0')} / {FINAL_TURN + 1} {tr('回合', ' ')}
              </div>
              <div className="turn-scale" aria-hidden>
                {ages.map(a => (
                  <i style={{ flex: a.end - a.start + 1 }} key={a.start}>
                    <b
                      style={{
                        width: pct(Math.max(0, Math.min(1, (s.turn - a.start + 1) / (a.end - a.start + 1)))),
                      }}
                    />
                  </i>
                ))}
              </div>
            </div>
            <aside className={'goals ' + (collapsed ? 'collapsed' : '')}>
              <button
                className="goals-head"
                onClick={() => setCollapsed(v => !v)}
                aria-expanded={compact ? collapsed : !collapsed}
              >
                <Flag size={16} strokeWidth={1.8} />
                {tr('时代目标', 'Age goals')}
                <span>
                  {s.age.goals.length} / {task.length}
                </span>
                <ChevronDown size={14} />
              </button>
              <div className="goals-list">
                {task.map((g, i) => (
                  <button
                    key={g.label}
                    className={g.achieved ? 'achieved' : index === i ? 'active' : ''}
                    onClick={() => open(g.tab)}
                  >
                    <i>{g.achieved && <Check size={11} strokeWidth={3} />}</i>
                    <span>{g.label}</span>
                    <ChevronRight size={14} />
                  </button>
                ))}
              </div>
              {fast ? (
                <button
                  className="field-note start-cta"
                  onClick={() => open('launch')}
                  data-testid="quick-start"
                >
                  <Rocket size={16} />
                  {fastTitle}
                  <ArrowRight size={16} />
                </button>
              ) : (
                !done && (
                  <button className="field-note" onClick={() => open(s.turn === 0 ? 'help' : 'decision')}>
                    <BookOpen size={15} />
                    {s.turn === 0
                      ? tr('创始人开局指南', 'First turn guide')
                      : tr('本季简报', 'Quarterly briefing')}
                    <ArrowUpRight size={13} />
                  </button>
                )
              )}
            </aside>
            <div className="status-line">
              {s.pilotLoad > 0 && !done && (
                <button className="pilot-result" onClick={() => open('next')}>
                  <UsersRound />
                  {tr('预计 ', 'Est. ')}
                  {comma(forecast.users)} · {yuan(forecast.income)}
                  <ChevronRight />
                </button>
              )}
              {dynamic && (
                <button className="action-alert" onClick={() => open('decision')}>
                  <Sparkles />
                  {tip}
                  <ChevronRight />
                </button>
              )}
              {s.job && (
                <button onClick={() => open('train')}>
                  <Cpu />
                  {s.job.model.name} · {pct(s.job.progress, 1)}
                  <ChevronRight />
                </button>
              )}
              {s.project && (
                <button onClick={() => open('race')}>
                  <Trophy />
                  {tr('工程还需', 'Project · ')}
                  {s.project.remaining} {tr('季', 'q')}
                  <ChevronRight />
                </button>
              )}
              {forecast.cashEnd < 0 && !done && (
                <button className="action-alert" onClick={() => open('report')}>
                  {tr('现金缺口', 'Cash shortfall ')}
                  {yuan(-forecast.cashEnd)}
                  <ChevronRight />
                </button>
              )}
            </div>
            <Wire game={s} open={open} paused={!!panel} />
          </>
        )}
      </section>
      <footer className="dock">
        <nav>
          {fast && (
            <button className="start-mini" data-nav="launch" onClick={() => open('launch')}>
              <Rocket />
              <span>{sprint ? tr('开局', 'Start') : tr('试发', 'Pilot')}</span>
            </button>
          )}
          {!fast && (
            <button
              className={'extra-nav ' + (s.turn && !currentMedal(s) && !done ? 'fresh' : '')}
              data-nav={s.turn ? 'missions' : 'center'}
              onClick={() => open(s.turn ? 'missions' : 'center')}
            >
              {s.turn ? <Award /> : <Server />}
              <span>{s.turn ? tr('委托', 'Contracts') : tr('机房', 'Facility')}</span>
            </button>
          )}
          {!done && (
            <button
              data-nav="flow"
              aria-pressed={flow}
              title={tr('切换园区和运营图 · V', 'Switch views · V')}
              onClick={() => setFlow(!flow)}
            >
              {flow ? <MapIcon /> : <Workflow />}
              <span>
                {flow
                  ? tr('园区', compact ? 'Map' : 'Campus')
                  : tr('运营图', compact ? 'Flow' : 'Operations')}
              </span>
            </button>
          )}
          {nav.map(([key, name, Icon]) => (
            <button key={key} data-nav={key} onClick={() => open(key)}>
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="turn-actions">
          <button
            className="icon-btn undo"
            title={tr('撤销本季上一步', 'Undo last action this quarter')}
            aria-label={tr('撤销本季上一步', 'Undo last action this quarter')}
            disabled={!undo}
            onClick={undo}
          >
            <Undo2 />
          </button>
          <div
            className="ap"
            title={tr(
              '每次配置、研究、训练、发布、融资、招聘、推广或启动工程消耗 1 点。下季重置。',
              'Each major decision costs 1 AP. Points reset each quarter.',
            )}
          >
            <span>{tr('行动点', 'Actions')}</span>
            <div>
              {Array.from({ length: maxAP(s) }, (_, i) => (
                <i className={i < s.ap ? 'full' : ''} key={i} />
              ))}
            </div>
            <strong>
              {s.ap}
              <em> / {maxAP(s)}</em>
            </strong>
          </div>
          <button
            className="end-turn"
            data-testid="end-turn"
            onClick={() => open(done ? 'ending' : dynamic ? 'decision' : 'next')}
          >
            {text}
            <ArrowRight size={20} strokeWidth={2} />
          </button>
        </div>
      </footer>
    </main>
  )
}
