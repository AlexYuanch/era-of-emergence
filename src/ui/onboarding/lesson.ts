import type { Session } from '../../game/save'
import type { Action, Game } from '../../game/types'
import { openingSteps, pilotLoad } from '../../game/opening'
import { tr } from '../../i18n'

export const lessonKey = 'eoe:onboarding:v1'
export const steps = ['fleet', 'research', 'train', 'launch', 'next'] as const
export type Step = typeof steps[number]

export function rememberLesson(active: boolean) {
  try {
    localStorage.setItem(lessonKey, active ? 'guided' : 'off')
  } catch {
    // With storage disabled the current session is still playable.
  }
}

// The tutorial is a path through an ordinary career. Deriving its position from the
// accepted commands keeps Undo, refresh and language changes in sync without save migrations.
function onPath(action:Action, step:Step, historical:boolean) {
  const [fleet,tech,training]=openingSteps('api',historical)
  switch(step) {
    case 'fleet':
      return action.type==='fleet' && fleet.type==='fleet' && action.fleet.gpu===fleet.fleet.gpu &&
        action.fleet.count===fleet.fleet.count && action.fleet.ram===fleet.fleet.ram && !action.fleet.cloud
    case 'research':
      return action.type==='research' && tech.type==='research' && action.id===tech.id
    case 'train':
      return action.type==='train' && training.type==='train' &&
        action.plan.params === training.plan.params && action.plan.tokens === training.plan.tokens
    case 'launch': return action.type==='pilot'
    case 'next': return action.type==='next'
  }
}

export function lessonStep({game,trace}:Session):Step|null {
  if(game.turn || game.status!=='playing')return null
  const actions=trace.actions.filter(a=>a.type!=='rename')
  if(actions.length>=steps.length || actions.some((a,i)=>!onPath(a,steps[i],game.historical)))return null
  if(game.job && !pilotLoad(game))return null
  return steps[actions.length]
}

export function lessonWarning(step:Step, action:Action, game:Game) {
  if(action.type==='rename' || onPath(action,step,game.historical))return ''
  if(action.type==='fleet' && step==='fleet')return tr('教学使用 4 张 GTX 1080 Ti，每卡配 32 GB 主机内存。请恢复推荐配置。','Restore the recommended setup of four GTX 1080 Ti cards with 32 GB of host RAM each.')
  if(action.type==='train' && step==='train')return tr('请使用 80M 验证配方，留出本季试发时间。','Use the 80M pilot recipe to leave time for a launch this quarter.')
  return tr('请先完成高亮步骤。退出教学后可自由经营，已做的操作会保留。','Follow the highlighted step first, or exit the tutorial to play freely. You keep your progress.')
}
