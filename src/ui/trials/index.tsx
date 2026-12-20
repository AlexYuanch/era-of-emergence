import { Workbench } from './Workbench'
import { Tabs } from '../Elements'
import { useState, useLayoutEffect, useRef } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Cpu,
  FlaskConical,
  Gauge,
  LockKeyhole,
  UsersRound,
} from 'lucide-react'
import { TECHS } from '../../lab'
import { tr } from '../../i18n'
import { localizeEvent } from '../../i18n/history'
import { canSprint } from '../../game/opening'
import { outlook } from '../../game/business'
import { alias } from '../../game/world'
import {
  isTrial,
  requirements,
  trialIds,
  trialLock,
  trialName,
  trialRule,
  trialSource,
  type TrialId,
} from '../../game/trials'
import { decimal, pct, short, when, yuan } from '../../game/format'
import { Command, Link, Segmented, Source } from '../Elements'
import type { PanelProps } from '../contracts'
import './trials.css'

const icons = { systems: Cpu, market: UsersRound, service: Gauge }
const effects = () => ({
  training: tr('训练', 'Training'),
  serving: tr('吞吐', 'Throughput'),
  demand: tr('新增需求', 'Reach'),
  price: tr('单价', 'Price'),
})

export default function Trials(p: PanelProps) {
  const [tab, selectTab] = useState<'plans' | 'experiments'>(() =>
    p.section?.startsWith('experiment:') ? 'experiments' : 'plans',
  )
  const [target, setTarget] = useState(p.section)
  return (
    <div className="workspace trials">
      <Tabs
        label={tr('创新方向', 'Innovation')}
        value={tab}
        onChange={selectTab}
        options={[
          ['plans', tr('试点方案', 'Trial plans')],
          ['experiments', tr('突破实验台', 'Experiments')],
        ]}
      />
      {tab === 'plans' ? (
        <Plans {...p} section={target} />
      ) : (
        <Workbench
          {...p}
          toPlan={id => {
            setTarget(`trial:${id}`)
            selectTab('plans')
          }}
        />
      )}
    </div>
  )
}

function Plans({ game: s, open, section, dispatch }: PanelProps) {
  const visible = trialIds.filter(id => trialSource(id).turn <= s.turn).reverse()
  const direct = section?.startsWith('trial:') ? section.slice(6) : ''
  const [selected, select] = useState<TrialId | undefined>(() =>
    isTrial(direct) && visible.includes(direct)
      ? direct
      : (s.trial ?? visible.find(k => requirements(s, k).every(c => c.met)) ?? visible[0]),
  )
  const [category, setCategory] = useState<'systems' | 'market' | 'service' | 'all'>('all')
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const grid = list.current
    const chosen = grid?.querySelector('[aria-pressed=true]')
    if (!grid) return
    if (!chosen) {
      grid.scrollTop = 0
      return
    }
    const box = grid.getBoundingClientRect(),
      item = chosen.getBoundingClientRect()
    if (item.top < box.top || item.bottom > box.bottom)
      grid.scrollTop += item.top - box.top - (box.height - item.height) / 2
  }, [category, selected])
  const topics = effects()
  const target = selected ?? 'standard'
  const compareId = selected === s.trial ? undefined : s.trial
  const current = outlook({ ...s, trial: compareId })
  const preview = outlook({ ...s, trial: selected })
  const choice = selected && trialRule(selected)
  const proof = selected && localizeEvent(trialSource(selected))
  const conditions = selected ? requirements(s, selected) : []
  const lock = trialLock(s, target)
  const groups = visible.filter(id => category === 'all' || trialRule(id).topic === category)
  const upcoming = trialIds.find(
    k => trialSource(k).turn > s.turn && (category === 'all' || trialRule(k).topic === category),
  )
  const compare = (label: string, first: number, second: number, format: (x: number) => string) => {
    const scale = Math.max(Math.abs(first), Math.abs(second), 1e-6)
    return (
      <div className="trial-bars">
        <span>{label}</span>
        <div>
          <i style={{ width: pct(Math.abs(first) / scale, 2) }} />
          <i style={{ width: pct(Math.abs(second) / scale, 2) }} />
        </div>
        <small>
          {format(first)} <ArrowRight size={12} /> <b>{format(second)}</b>
        </small>
      </div>
    )
  }
  return (
    <div className="spread">
      <section className="stack">
        <h3>
          <span>
            <FlaskConical size={18} /> {tr('可选方案', 'Available plans')}
          </span>
          <small>
            {visible.length}/{trialIds.length} · {s.points} {tr('科研点', 'RP')}
          </small>
        </h3>
        <Segmented
          label={tr('试点方向', 'Trial category')}
          options={[
            ['all', tr('全部', 'All')],
            ['systems', tr('训练', 'Training')],
            ['service', tr('推理', 'Serving')],
            ['market', tr('应用', 'Apps')],
          ]}
          value={category}
          onChange={id => {
            setCategory(id)
            const first = visible.find(k => trialRule(k).topic === id)
            if (first && choice?.topic !== id) select(first)
          }}
        />
        <div ref={list} className="trial-grid">
          {groups.map(id => {
            const rule = trialRule(id),
              Icon = icons[rule.topic]
            const ready = requirements(s, id).every(e => e.met)
            return (
              <button key={id} data-trial={id} aria-pressed={selected === id} onClick={() => select(id)}>
                <span>
                  <Icon />
                  <strong>{trialName(id)}</strong>
                  {s.trial === id ? <Check /> : !ready ? <LockKeyhole /> : null}
                </span>
                <div>
                  {Object.entries(rule.gain).map(([k, v]) => (
                    <span key={k} data-benefit={v > 0}>
                      {topics[k as keyof typeof topics]} {v > 0 ? '+' : ''}
                      {v}%
                    </span>
                  ))}
                </div>
                <small>
                  {when(trialSource(id).turn)}
                  <b>
                    {rule.cost} {tr('科研点', 'RP')}
                  </b>
                </small>
              </button>
            )
          })}
        </div>
        {!groups.length && <p>{tr('本方向尚无可用试点', 'No trials in this category yet.')}</p>}
        {upcoming && (
          <small className="dim">
            {tr('下一项试点', 'Next trial')} · {when(trialSource(upcoming).turn)}
          </small>
        )}
        <div className="bar wrap">
          <Link onClick={() => open('research')}>{tr('科技树', 'Tech tree')}</Link>
          <Link onClick={() => open('news', undefined, 'atlas')}>{tr('史实图谱', 'History map')}</Link>
        </div>
      </section>
      <aside className="summary stack">
        {!groups.length ? (
          <h3>{tr('请选择其他方向', 'Choose another category')}</h3>
        ) : (
          <>
            <h3>
              {trialName(selected)}
              {s.trial && <Link onClick={() => select(undefined)}>{tr('恢复标准', 'Reset plan')}</Link>}
            </h3>
            {proof && (
              <div className="trial-proof" key={proof.id}>
                <Source url={proof.url}>
                  {proof.date} · {alias(proof.title)}
                </Source>
                <p>{alias(proof.body)}</p>
              </div>
            )}
            {conditions.length > 0 && (
              <div className="trial-conditions">
                {conditions.map(c => (
                  <button
                    key={c.title}
                    data-met={c.met}
                    onClick={() =>
                      open(c.target, undefined, c.target === 'research' ? `tech:${c.title}` : undefined)
                    }
                  >
                    {c.met ? <Check /> : <LockKeyhole />}
                    {c.target === 'research' ? alias(TECHS.find(t => t.id === c.title)!.name) : c.title}
                    <ChevronRight />
                  </button>
                ))}
              </div>
            )}
            <div className="stack tight">
              <h4>
                {tr('本季模拟', 'This quarter')}{' '}
                <small>
                  {trialName(compareId)} → {trialName(selected)}
                </small>
              </h4>
              {current.training &&
                compare(tr('训练占用', 'Training load'), current.training.load, preview.training!.load, v =>
                  pct(v, 2),
                )}
              {current.training &&
                compare(tr('训练增量', 'Progress'), current.training.delta, preview.training!.delta, v =>
                  pct(v, 1),
                )}
              {current.m && compare(tr('吞吐', 'Tokens/s'), current.servingTPS, preview.servingTPS, short)}
              {current.m &&
                compare(tr('单价', 'Price'), current.rate, preview.rate, x => '¥' + decimal(x, 2))}
              {compare(tr('用户', 'Users'), current.users, preview.users, short)}
              {compare(tr('营收', 'Sales'), current.income, preview.income, yuan)}
              {compare(tr('季末现金', 'Cash'), current.cashEnd, preview.cashEnd, yuan)}
            </div>
            <div className="stack bottom tight">
              <p>
                {tr(
                  '同时运行一项。条件不符时暂停，每季可更换一次。',
                  'Run one plan. Missing requirements pause it. Switch once a quarter.',
                )}
              </p>
              {canSprint(s) && (
                <Link onClick={() => open('launch')}>
                  {tr('建议先首发，保留 3 个行动点', 'Save 3 AP for a quick launch')}
                </Link>
              )}
              <Command
                game={s}
                reason={lock}
                cost={choice ? 1 : 0}
                testid="apply-trial"
                onClick={() => dispatch({ type: 'trial', id: target })}
              >
                {choice
                  ? tr('启用试点', 'Activate') + ' · ' + choice.cost + tr(' 科研点', ' RP')
                  : tr('恢复标准 · 0 行动点', 'Reset · 0 AP')}
              </Command>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
