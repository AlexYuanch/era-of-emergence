import { useState } from 'react'
import { ArrowRight, Check, Fingerprint, Gavel, Plus, ShieldCheck } from 'lucide-react'
import { tr } from '../../i18n'
import { history } from '../../history'
import { auditCost } from '../../game/business'
import { decimal, when, yuan } from '../../game/format'
import { reviewLock } from '../../game/evaluation'
import { priorityReview, decisionLabels } from '../../game/responsibility'
import { canSprint, pilotLoad } from '../../game/opening'
import { Command, Link, Pick, Source, Tabs } from '../Elements'
import { Governance, Provenance } from '../Provenance'
import type { PanelProps } from '../contracts'
import { Radar, scores } from './Radar'
import { Assessment } from './Assessment'
import './evaluation.css'

export default function Evaluation({ game: s, open, dispatch, section }: PanelProps) {
  const [tab, setTab] = useState<'models' | 'assessment' | 'review'>(
    section === 'assessment' || section === 'review' ? section : 'models',
  )
  const [id, select] = useState(s.models.at(-1)?.id)
  const [against, setComparison] = useState<number>()
  const chosen = s.models.find(m => m.id === id) ?? s.models.at(-1)
  const options = [...s.models].reverse()
  const others = options.filter(m => m.id !== chosen?.id)
  const comparison = others.find(m => m.id === against) ?? others.find(m => m.id === s.live) ?? others[0]
  const records = [...s.governance.history].reverse().map(r => ({ ...r, ...decisionLabels(s, r) }))
  const urgent = priorityReview(s)
  const questions = s.assessments.find(a => a.model === chosen?.id)
  const axes = scores()
  const label = (m: (typeof options)[number]) =>
    [m.id, m.name + (m.id === s.live ? tr(' · 线上', ' · Live') : '')] as const
  const canLaunch = canSprint(s) || pilotLoad(s)
  const auditPrice = auditCost(s)
  const lock = s.flags.includes('audit')
    ? tr('本季已审计', 'Already audited')
    : s.cash < auditPrice
      ? tr('现金不足', 'Not enough cash')
      : ''
  return (
    <div className="workspace evaluation">
      <Tabs
        label={tr('评测中心', 'Evaluation')}
        value={tab}
        onChange={setTab}
        options={[
          ['models', tr('版本对比', 'Compare')],
          ['assessment', <span data-testid="review-tab">{tr('回答盲评', 'Blind review')}</span>],
          ['review', <span data-testid="review-history">{tr('合规档案', 'Records')}</span>],
        ]}
      />
      {tab === 'review' ? (
        <div className="spread">
          <section className="stack">
            <h3>
              {tr('历次决策', 'Review history')} <small>{records.length}</small>
            </h3>
            {!!s.decision?.source && (
              <button className="btn primary" onClick={() => open('decision')}>
                <Gavel />
                {s.decision.title}
                <ArrowRight />
              </button>
            )}
            {!records.length && (
              <div className="empty-view">
                <Fingerprint size={40} />
                <p>
                  {tr(
                    '处理数据与伦理事件后，决策会归档在这里。',
                    'Your data and ethics decisions will appear here.',
                  )}
                </p>
                <Link onClick={() => open('news', undefined, 'atlas')}>
                  {tr('查看史实图谱', 'History map')}
                </Link>
              </div>
            )}
            {records.map(r => (
              <div className="audit-step" key={r.turn}>
                <Check size={16} />
                <div>
                  <small>
                    {when(r.turn)} · {r.title}
                  </small>
                  <b>{r.choice}</b>
                </div>
                <Source url={history.find(m => m.id === r.source)!.url}>{tr('来源', 'Source')}</Source>
              </div>
            ))}
          </section>
          <aside className="summary stack">
            <Governance game={s} />
            {urgent && (
              <>
                <h4>
                  {tr('优先核查', 'Review first')} · {urgent.model.name}
                </h4>
                <Provenance game={s} model={urgent.model} />
              </>
            )}
            <div className="stack tight bottom">
              <p>
                {tr(
                  '审计覆盖现有版本，核查量最多降低 16。新版本需另审。',
                  'Audit existing versions for up to 16 fewer review points. Future versions need a new audit.',
                )}
              </p>
              <Command
                game={s}
                reason={lock}
                testid="records-audit"
                onClick={() => dispatch({ type: 'audit' })}
              >
                <ShieldCheck />
                {tr('审计', 'Audit')} {yuan(auditPrice)} · {tr('信任', 'Trust')} +5
              </Command>
            </div>
          </aside>
        </div>
      ) : !chosen ? (
        <div className="empty-view">
          <Radar model={{ quality: 0, reasoning: 0, safety: 0, coding: 0 }} />
          <h2>{tr('首个版本完成后开始评测', 'Finish a model to start reviewing')}</h2>
          <button
            className="btn primary"
            onClick={() => open(canLaunch ? 'launch' : s.fleet.count ? 'train' : 'fleet')}
          >
            {canLaunch
              ? tr('首季试发', 'First release')
              : s.fleet.count
                ? tr('查看训练', 'Training')
                : tr('配置算力', 'Set up chips')}
            <ArrowRight />
          </button>
        </div>
      ) : (
        <div className="spread">
          <section className="stack">
            <div className={others.length ? 'grid2' : 'stack'}>
              <Pick
                label={tr('评测版本', 'Assess')}
                value={chosen.id}
                options={options.map(label)}
                onChange={select}
              />
              {comparison && (
                <Pick
                  label={tr('对照版本', 'Compare with')}
                  value={comparison.id}
                  options={others.map(label)}
                  onChange={setComparison}
                />
              )}
            </div>
            {tab === 'models' ? (
              <>
                <Radar key={chosen.id + '-' + comparison?.id} model={chosen} other={comparison} />
                <div className="radar-key">
                  <b>{chosen.name}</b>
                  {comparison && <span>{comparison.name}</span>}
                </div>
                {comparison && (
                  <div className="metric-row">
                    {(Object.keys(axes) as (keyof typeof axes)[]).map(k => {
                      const d = comparison && decimal(chosen[k] - comparison[k])
                      return (
                        <div key={k}>
                          <small>{axes[k]}</small>
                          <b>{decimal(chosen[k])}</b>
                          {d !== undefined && (
                            <em>
                              {d > 0 ? '+' : ''}
                              {d}
                            </em>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                <p className="dim">
                  {tr(
                    '0–100 模拟能力分。盲评单独记录玩家判断。',
                    'Simulated model scores, 0–100. Blind review tracks your own judgment separately.',
                  )}
                </p>
              </>
            ) : (
              <Assessment
                key={chosen.id}
                game={s}
                id={chosen.id}
                dispatch={dispatch}
                back={() => setTab('models')}
              />
            )}
          </section>
          <aside className="summary stack">
            <h3>
              {chosen.name}
              <small>
                {when(chosen.turn)} · {chosen.params}B
              </small>
            </h3>
            <Provenance game={s} model={chosen} />
            <h4>
              {tr('评审记录', 'Your reviews')} · {s.assessments.length} / {s.models.length}
            </h4>
            <div className="assessment-list">
              {options.map(m => {
                const a = s.assessments.find(x => x.model === m.id)
                return (
                  <button
                    key={m.id}
                    aria-pressed={chosen.id === m.id}
                    onClick={() => {
                      select(m.id)
                      setTab('assessment')
                    }}
                  >
                    {a ? <Check size={15} /> : <Plus size={15} />} {m.name}{' '}
                    <b>{a ? a.score + '/3' : tr('未评', 'New')}</b>
                  </button>
                )
              })}
            </div>
            <div className="stack bottom tight">
              {tab === 'models' && (
                <button
                  className="btn accent-btn"
                  data-testid="begin-review"
                  onClick={() => setTab('assessment')}
                >
                  {questions ? tr('查看答案', 'See answers') : tr('回答盲评', 'Blind review')} · 0{' '}
                  {tr('行动点', 'AP')} <ArrowRight size={15} />
                </button>
              )}
              {!questions && tab === 'models' && <p>{reviewLock(s, chosen.id)}</p>}
              <div className="bar wrap">
                <Link onClick={() => open('train')}>{tr('训练', 'Training')}</Link>
                <Link onClick={() => open('product')}>{tr('产品发布', 'Launch')}</Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
