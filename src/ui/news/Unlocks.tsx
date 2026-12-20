import {
  Cpu,
  Database,
  FlaskConical,
  Blend,
  GraduationCap,
  Network,
  PanelsTopLeft,
  ArrowUpRight,
  HardDrive,
  Warehouse,
} from 'lucide-react'
import { tr } from '../../i18n'
import { ACCELERATORS, familyOf, TECHS } from '../../lab'
import { corpora, corpusIds } from '../../lab/data'
import { centerTiers, storageTiers } from '../../game/facility'
import { experimentIds, experimentSource } from '../../game/experiments'
import { trialIds, trialName, trialSource } from '../../game/trials'
import { alias } from '../../game/world'
import { history } from '../../history'
import { lessons } from '../trials/lessons'
import type { PanelName, PanelProps, Section } from '../contracts'

type Unlock = { name: string; kind: string; icon: typeof Cpu; panel: PanelName; section: Section | undefined }

export function Unlocks({
  game: s,
  open,
  compact = false,
}: Pick<PanelProps, 'game' | 'open'> & { compact?: boolean }) {
  const rows: Unlock[] = []
  const add = (icon: typeof Cpu, kind: string, name: string, panel: PanelName, section?: Section) =>
    rows.push({ icon, kind, name, panel, section })
  const t = s.turn
  const tests = lessons()
  for (const id of experimentIds)
    if (experimentSource(id).turn === t)
      add(FlaskConical, tr('实验', 'Experiment'), tests[id].title, 'trials', `experiment:${id}`)
  if (t > 0) {
    for (const chip of ACCELERATORS)
      if (chip.turn === t) add(Cpu, familyOf(chip), chip.name, 'fleet', `chip:${chip.id}`)
    const corpus = corpora()
    for (const id of corpusIds)
      if (corpus[id].turn === t)
        add(Database, tr('语料', 'Dataset'), corpus[id].name, 'train', `corpus:${id}`)
  }
  for (const id of trialIds)
    if (trialSource(id).turn === t) add(Blend, tr('试点', 'Trial'), trialName(id), 'trials', `trial:${id}`)
  if (t > 0) {
    for (const item of storageTiers())
      if (item.turn === t) add(HardDrive, tr('存储', 'Storage'), item.label, 'center')
    for (const item of centerTiers())
      if (item.turn === t) add(Warehouse, tr('机房', 'Facility'), item.label, 'center')
    for (const key of ['distilbert', 'minillm'])
      if (history.some(e => e.id === key && e.turn === t))
        add(
          GraduationCap,
          tr('蒸馏', 'Distill'),
          key === 'distilbert' ? 'DistilBERT' : 'MiniLLM',
          'train',
          'distill',
        )
    for (const tech of TECHS)
      if (tech.turn === t)
        add(Network, tr('研发', 'Research'), alias(tech.name), 'research', `tech:${tech.id}`)
  }
  if (!rows.length) return null
  if (compact)
    return (
      <button
        type="button"
        className="brief-unlocks"
        data-testid="quarter-unlocks"
        onClick={() => open('news', undefined, 'unlocks')}
      >
        <PanelsTopLeft size={15} />
        <span>{rows[0].name}</span>
        <small>
          {tr('本季开放', 'New this quarter')} · {rows.length}
        </small>
        <ArrowUpRight size={15} />
      </button>
    )
  return (
    <div className="unlock-list" data-testid="unlocks">
      <h4>
        {tr('本季开放', 'Unlocked this quarter')} <small>{rows.length}</small>
      </h4>
      <div>
        {rows.map(({ icon: Icon, kind, name, panel, section }) => (
          <button
            key={panel + name}
            type="button"
            title={kind + ' · ' + name}
            data-unlock={section ?? name}
            onClick={() => open(panel, undefined, section)}
          >
            <Icon aria-hidden />
            <span>
              <small>{kind}</small>
              <b>{name}</b>
            </span>
            <ArrowUpRight aria-hidden />
          </button>
        ))}
      </div>
    </div>
  )
}
