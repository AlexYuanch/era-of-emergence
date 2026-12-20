import { isExperiment } from '../../game/experiments'
import { isTrial, trialName } from '../../game/trials'
import { alias } from '../../game/world'
import { relatedTech } from '../../history/references'
import { TECHS } from '../../lab'
import { tr } from '../../i18n'
import { Link } from '../Elements'
import type { PanelProps } from '../contracts'

export function Applications({ id, open }: Pick<PanelProps, 'open'> & { id: string }) {
  const tech = TECHS.find(t => t.id === relatedTech(id))
  return (
    <>
      {isExperiment(id) && (
        <button
          className="trial-link"
          data-experiment-link={id}
          onClick={() => open('trials', undefined, `experiment:${id}`)}
        >
          {tr('动手实验', 'Run experiment')} ↗
        </button>
      )}
      {['tinybert', 'distilbert', 'minillm', 'r1-distill'].includes(id) && (
        <Link onClick={() => open('train', undefined, 'distill')}>{tr('蒸馏模型', 'Distill')}</Link>
      )}
      {isTrial(id) && (
        <button
          className="trial-link"
          data-trial-link={id}
          onClick={() => open('trials', undefined, `trial:${id}`)}
        >
          {tr('试点', 'Trial')} · {trialName(id)} ↗
        </button>
      )}
      {tech && <Link onClick={() => open('research', undefined, `tech:${tech.id}`)}>{alias(tech.name)}</Link>}
    </>
  )
}
