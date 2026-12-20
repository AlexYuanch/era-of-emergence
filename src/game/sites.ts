import { tr } from '../i18n'
import type { Game, Path, Site } from './types'

/** Each project has two adjacent plots. The chosen site is permanent for this game. */
export function sites() {
  return {
    science: [
      {
        col: -3,
        row: -1,
        label: tr('联合实验室', 'Joint lab'),
        neighbor: tr('科研区', 'Research'),
        bonus: tr('每阶段每季 +2 科研点', '+2 RP per quarter per stage'),
      },
      {
        col: -3,
        row: 1,
        label: tr('互联机房', 'Fabric lab'),
        neighbor: tr('算力区', 'Compute'),
        bonus: tr('每阶段训练速度 +6%', '+6% training speed per stage'),
      },
    ],
    commerce: [
      {
        col: 3,
        row: -1,
        label: tr('交付中心', 'Client hub'),
        neighbor: tr('资本区', 'Capital markets'),
        bonus: tr('每阶段企业交付成本率 −2 个百分点', '−2 pp enterprise delivery costs per stage'),
      },
      {
        col: 0,
        row: -2,
        label: tr('人才学院', 'Academy'),
        neighbor: tr('科研区', 'Research'),
        bonus: tr('每阶段招聘费 −10%', '−10% recruiting fees per stage'),
      },
    ],
    ecosystem: [
      {
        col: 3,
        row: 1,
        label: tr('社区中心', 'Community'),
        neighbor: tr('产品区', 'Products'),
        bonus: tr('每阶段开放新增需求 +4%', '+4% new open demand per stage'),
      },
      {
        col: 0,
        row: 2,
        label: tr('推理节点', 'Edge hub'),
        neighbor: tr('训练区', 'Training'),
        bonus: tr('每阶段推理吞吐 +6%', '+6% inference throughput per stage'),
      },
    ],
  } as const
}

export function siteLevel(s: Game, track: Path, plot: Site) {
  return s.sites[track] === plot ? s.stages[track] : 0
}
