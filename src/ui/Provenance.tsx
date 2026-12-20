import { Database, FileCheck2, Scale, ShieldCheck, ChevronRight } from 'lucide-react'
import { tr } from '../i18n'
import { mixes, when, yuan } from '../game/format'
import { storageGB, type facilityStats } from '../game/facility'
import { type Game, type Release } from '../game/types'
import { modelReview, reviewBacklog, safeguards } from '../game/responsibility'
import { sourceOf, corpusIds, corpora, type CorpusId } from '../lab/data'
import { type DataMix, type Plan } from '../lab'
import { history } from '../history'
import { Pick, Source } from './Elements'

export function sourceName(m: Plan) {
  return sourceOf(m)?.name ?? mixes[m.data]
}
export function SourcePick({ game, plan, change }: { game: Game; plan: Plan; change: (p: Plan) => void }) {
  const all = corpora()
  const sources = corpusIds.filter(id => all[id].turn <= game.turn)
  return (
    <Pick<DataMix | CorpusId>
      label={tr('训练语料', 'Training data')}
      options={[
        ['web', mixes.web],
        ['curated', mixes.curated],
        ...(game.tech.includes('synthetic') ? [['synthetic', mixes.synthetic] as const] : []),
        ...sources.map(k => [k, all[k].name] as const),
      ]}
      value={plan.source ?? plan.data}
      onChange={id => {
        const next = { ...plan }
        if (id === 'web' || id === 'curated' || id === 'synthetic') {
          delete next.source
          next.data = id
        } else {
          next.source = id
          next.data = all[id].mix
        }
        change(next)
      }}
    />
  )
}
export function ReviewMeter({ value }: { value: number }) {
  return (
    <span className="review-meter" data-review={value}>
      <span>{tr('核查量', 'Review load')}</span>
      <span aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <i className={value > 20 * i ? 'filled' : ''} key={i} />
        ))}
      </span>
      <b>{value}</b>
    </span>
  )
}
export function Provenance({
  game: s,
  model,
  facility,
  visit,
}: {
  game: Game
  model: Release
  facility?: ReturnType<typeof facilityStats>
  visit?: () => void
}) {
  const source = sourceOf(model)
  const record = source ? history.find(e => e.id === model.source) : undefined
  const { audited, load } = modelReview(s, model)
  return (
    <div className="data-profile" data-testid="data-profile">
      <div className="data-meta">
        <b>
          <Database size={15} /> {sourceName(model)}{' '}
          {audited && <FileCheck2 size={16} aria-label={tr('已审计', 'Audited')} />}
        </b>
        <ReviewMeter value={load} />
      </div>
      {source && (
        <div className="data-meta">
          <small>{source.note}</small>
          {record && <Source url={record.url}>{when(record.turn)}</Source>}
        </div>
      )}
      {facility && (
        <button className="data-space" onClick={visit} data-testid="training-storage">
          <span>{tr('存储', 'Storage')}</span>
          <i>
            <i style={{ width: 100 * facility.diskUsed + '%' }} />
          </i>
          <b>
            {storageGB(facility.gb)} / {storageGB(facility.store.gb)}
          </b>
          {facility.remote > 0 && (
            <em>
              +{yuan(facility.rent)}
              {tr('/季', '/q')}
            </em>
          )}
          <ChevronRight size={13} />
        </button>
      )}
    </div>
  )
}

export function Governance({ game: s }: { game: Game }) {
  const g = s.governance
  const state = {
    clear: tr('暂无争议', 'No dispute'),
    pending:
      s.decision?.id === 'publisher-hearing'
        ? tr('听证中', 'Hearing in progress')
        : tr('下季听证', 'Hearing next quarter'),
    limited: tr('调解结案', 'Mediated'),
    settled: tr('达成和解', 'Settled'),
    closed: tr('举证结案', 'Closed'),
  }
  return (
    <div className="data-profile" data-testid="governance">
      <div className="data-meta">
        <b>
          <ShieldCheck size={15} /> {tr('已发布版本', 'Releases')}
        </b>
        <ReviewMeter value={reviewBacklog(s)} />
      </div>
      <div className="data-meta">
        <small>
          <Scale size={14} /> {state[g.dispute]}
        </small>
        <small>
          {tr('审计覆盖', 'Audited')} {g.audited} / {s.models.length}
        </small>
      </div>
      {g.safeguards.length > 0 && (
        <div className="data-meta">
          {g.safeguards.map(k => (
            <span className="tag" key={k}>
              {safeguards()[k].title} −{safeguards()[k].reduction}
            </span>
          ))}
        </div>
      )}
      <small>
        {tr(
          '核查量取已发布版本的最高值。越低，取证越省。',
          'The highest review load across releases determines investigation costs.',
        )}
      </small>
    </div>
  )
}
