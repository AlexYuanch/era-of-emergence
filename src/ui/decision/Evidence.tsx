import { Check, FileSearch, Gavel, ScrollText, ShieldCheck } from 'lucide-react'
import { tr } from '../../i18n'
import { auditCost } from '../../game/business'
import { hearingLimit, priorityReview, reviewBacklog } from '../../game/responsibility'
import { yuan } from '../../game/format'
import type { PanelProps } from '../contracts'
import { sourceName } from '../Provenance'

export function Evidence({ game: s, dispatch }: Pick<PanelProps, 'game' | 'dispatch'>) {
  const top = priorityReview(s)
  if (!top) return null
  const { model, load, saved, screened, audited } = top
  const next = reviewBacklog({ ...s, governance: { ...s.governance, audited: s.models.length } })
  const fee = auditCost(s)
  const hearing = s.decision?.id === 'publisher-hearing'
  const court = s.decision?.source === 'times-complaint'
  return (
    <div className="evidence" data-testid="evidence">
      {court && (
        <div className="case-steps">
          <span className={hearing ? '' : 'current'}>
            {hearing ? <Check /> : <ScrollText />} {tr('诉状', 'Claim')}
          </span>
          <i />
          <span className={hearing ? 'current' : ''}>
            <FileSearch />
            {tr('举证', 'Records')} ≤ {hearingLimit}
          </span>
          <i />
          <span>
            <Gavel />
            {tr('结案', 'Closure')}
          </span>
        </div>
      )}
      <div className="evidence-top">
        <strong title={model.name}>
          {model.name} · {sourceName(model)}
        </strong>
        <span>{tr('核查量最高', 'Most to review')}</span>
      </div>
      <div className="evidence-bar" aria-hidden>
        <i key={load} style={{ width: load + '%' }} />
        {court && <b style={{ left: hearingLimit + '%' }} />}
      </div>
      <div className="evidence-top">
        <span>
          {tr('原始', 'Base')} {top.raw}　{tr('记录与清洗', 'Records & filters')} −{saved + screened}
        </span>
        {audited && (
          <span>
            <Check />
            {tr('审计', 'Audit')} −16
          </span>
        )}
      </div>
      {next < load && !s.flags.includes('audit') && (
        <button
          type="button"
          className="audit-quote"
          disabled={!s.ap || s.cash < fee || s.status !== 'playing'}
          data-testid="case-audit"
          onClick={() => dispatch({ type: 'audit' })}
        >
          <span>
            <ShieldCheck />
            {tr('独立审计', 'Audit')}　{load} → {next}
          </span>
          <span>
            {yuan(fee)} · 1 {tr('行动点', 'AP')}
          </span>
        </button>
      )}
    </div>
  )
}
