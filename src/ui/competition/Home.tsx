import { useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  History,
  Medal,
  ChartNoAxesColumnIncreasing,
  Settings2,
  Orbit,
  Swords,
  Flag,
  Plus,
  Play,
  RadioTower,
} from 'lucide-react'
import { artUrl } from '../assets'
import type { MetaProps } from '../App'
import { tr, isEn } from '../../i18n'
import { when, yuan, safeTitle } from '../../game/format'
import { exportRun, newSession } from '../../game/save'
import { archive } from '../../competition/vault'
import { seasonName } from '../../competition/seasons'
import { titles, Victories, type Go, type Page } from './common'

function City({ mode }: { mode: number }) {
  const skyline = [
    ['research', 'news', 'hq3', 'fleet', 'train'],
    ['product', 'science1', 'science3', 'research', 'news'],
    ['train', 'commerce2', 'commerce3', 'ecosystem2', 'fleet'],
  ][mode]
  return (
    <div className="eo-scene" aria-hidden>
      <svg viewBox="0 0 700 565" fill="none">
        <defs>
          <pattern width="96" height="54" patternUnits="userSpaceOnUse" id="eo-grid">
            <path d="M0 0L96 54M0 54L96 0" stroke="#d8dad6" strokeWidth=".85" />
            <circle r="1.6" cx="48" cy="27" fill="#bbbdb8" />
          </pattern>
        </defs>
        <rect
          width="700"
          height="565"
          fill="url(#eo-grid)"
          style={{ maskImage: 'radial-gradient(ellipse,#000 40%,transparent 73%)' }}
        />
        <g transform="translate(350 320) scale(1 .56)" stroke="#b7bab6">
          <circle r="309" strokeDasharray="2 7" strokeWidth="2" />
          <circle r="286" />
          <circle
            className="eo-ring"
            r="286"
            stroke="var(--accent)"
            strokeWidth="4"
            strokeDasharray="36 413"
          />
        </g>
        <g stroke="#ed552d" strokeWidth="1.6">
          <path d="M35 304L144 243L511 449L656 367" strokeDasharray="5 6" />
          <path d="M90 462L432 270L624 162" />
          <circle cx="624" cy="162" r="4" fill="#ed552d" />
          <circle cx="90" cy="462" r="4" fill="#ed552d" />
        </g>
      </svg>
      <div key={mode} className="eo-island">
        {skyline.map((name, i) => (
          <img key={i} alt="" src={artUrl('campus/' + name + '.webp')} />
        ))}
      </div>
      <div className="eo-beacon">
        <span />
      </div>
    </div>
  )
}
export function Home({ p, go, resume }: { p: MetaProps; go: Go; resume: () => void }) {
  const [mode, set] = useState(0)
  const s = p.game,
    active = archive().active
  const running = !!p.session.trace.actions.length
  const routes = [
    {
      id: 'new',
      icon: running ? Play : Flag,
      title: running
        ? s.status === 'playing'
          ? tr('继续游戏', 'Continue')
          : tr('终局回顾', 'Career recap')
        : tr('开始生涯', 'Start career'),
      sub: running
        ? s.name + ' · ' + when(s.turn) + ' · ' + yuan(s.cash)
        : tr('39 季经营 · 四条胜利路线', '39 quarters · Four paths to victory'),
      click: () => (running && s.status !== 'playing' ? p.open('ending') : p.close()),
    },
    {
      id: 'chapters',
      icon: History,
      title: titles().chapters,
      sub: tr('六个剧本 · 每局四季', 'Six scenarios · Four turns each'),
      click: () => go('chapters'),
    },
    {
      id: 'arena',
      icon: Swords,
      title: titles().arena,
      sub: tr('影子对战 · 每周挑战', 'Ghost duels · Weekly challenge'),
      click: () => go('arena'),
    },
  ]
  const links = [
    ['giants', Orbit],
    ['board', ChartNoAxesColumnIncreasing],
    ['hall', Medal],
    ['records', History],
    ['settings', Settings2],
  ] as const
  return (
    <div className="eo-home">
      <div className="eo-hero">
        <City mode={mode} />
        <div className="eo-heading">
          <div className="eo-kicker">
            <i /> 2017 Q2 <span /> 2026 Q4
          </div>
          <h2>
            {isEn() ? (
              <>
                Era of
                <br />
                Emergence
              </>
            ) : (
              <>涌现纪元</>
            )}
            <em>.</em>
          </h2>
          <p>{tr('从第一张显卡，到通用人工智能。', 'From your first GPU to general intelligence.')}</p>
        </div>
        <div className="eo-modes">
          {routes.map(({ id, icon: Icon, title, sub, click }, i) => (
            <button
              data-testid={'eo-' + (i ? id : 'continue')}
              data-hot={mode === i}
              key={id}
              onMouseEnter={() => set(i)}
              onFocus={() => set(i)}
              onClick={click}
            >
              <Icon size={24} />
              <span>
                <strong>{title}</strong>
                <small>{sub}</small>
              </span>
              <ArrowRight size={20} />
            </button>
          ))}
          <div className="eo-home-links">
            <button data-testid="eo-new" onClick={() => go('new')}>
              <Plus size={16} />
              {titles().new}
            </button>
            {active && (
              <button onClick={resume} data-testid="eo-resume">
                <RadioTower size={15} />
                {tr('续玩', 'Resume')} · {seasonName(active.mine.season)}
                <ChevronRight size={15} />
              </button>
            )}
          </div>
        </div>
        <div className="eo-paths">
          <Victories game={s} open={path => p.open('race', path)} />
        </div>
      </div>
      <nav className="eo-bottom">
        {links.map(([id, Icon]) => (
          <button
            data-testid={'eo-' + id}
            key={id}
            onClick={() => (id === 'settings' ? p.open('settings') : go(id as Page))}
          >
            <Icon size={20} />
            <span>
              {id === 'settings'
                ? tr('设置与存档', 'Settings & saves')
                : id === 'board'
                  ? tr('全球排行榜', 'Rankings')
                  : titles()[id]}
            </span>
          </button>
        ))}
      </nav>
    </div>
  )
}
export function NewCareer({ p }: { p: MetaProps }) {
  const [name, set] = useState(p.game.name),
    [seed, change] = useState('20170612')
  const [expert, difficulty] = useState(false),
    [historical, toggle] = useState(true)
  const backup = p.saveFailed && !!p.session.trace.actions.length
  const ok = safeTitle(name, 10) && /^\d{1,10}$/.test(seed) && +seed <= 4294967295
  return (
    <div className="eo-split eo-setup">
      <div>
        <div className="eo-kicker">2017 Q2 · ¥500,000</div>
        <h2>{tr('创立你的公司', 'Found your company')}</h2>
        <label>
          {tr('公司名称', 'Company')}
          <input value={name} maxLength={10} onChange={e => set(e.target.value)} />
        </label>
        <label>
          {tr('随机种子', 'Seed')}
          <input inputMode="numeric" value={seed} onChange={e => change(e.target.value)} />
        </label>
        <div className="eo-toggle">
          {[false, true].map(x => (
            <button key={String(x)} aria-pressed={expert === x} onClick={() => difficulty(x)}>
              {x ? tr('专家', 'Expert') : tr('普通', 'Standard')}
            </button>
          ))}
        </div>
        <div className="eo-toggle">
          {[true, false].map(x => (
            <button key={String(x)} aria-pressed={historical === x} onClick={() => toggle(x)}>
              {x ? tr('史实研发', 'Historical') : tr('超前研发', 'Pioneer')}
            </button>
          ))}
        </div>
        {!backup && !!p.session.trace.actions.length && (
          <p>
            {tr(
              '新局将替换自动档，当前生涯会备份到“上局”。',
              'This replaces autosave and backs up the current career in Previous.',
            )}
          </p>
        )}
        <button
          className="eo-btn primary"
          data-testid="eo-create"
          disabled={!ok}
          onClick={() => {
            if (backup) exportRun(p.session)
            p.restore(newSession(name, +seed, expert, historical))
          }}
        >
          {backup ? tr('导出当前局并新建', 'Export and start over') : tr('开始经营', 'Start career')}
          <ArrowRight size={18} />
        </button>
        {p.saveFailed && (
          <p>{tr('自动备份不可用，关闭前请手动导出。', 'Autosave unavailable. Export before closing.')}</p>
        )}
      </div>
      <div>
        <City mode={0} />
        <Victories game={newSession(name, +seed, expert, historical).game} />
      </div>
    </div>
  )
}
