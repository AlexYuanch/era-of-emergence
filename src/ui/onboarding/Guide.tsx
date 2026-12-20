import { useEffect } from 'react'
import { ArrowRight, Check, ChevronRight, Crosshair, RotateCcw, Trophy } from 'lucide-react'
import { tr } from '../../i18n'
import type { Game } from '../../game/types'
import { comma, exactYuan, when } from '../../game/format'
import { outlook } from '../../game/business'
import type { PanelName, PanelProps } from '../contracts'
import { steps, type Step } from './lesson'
import campus from './art/campus.webp'
import './guide.css'

interface GuideProps extends Pick<PanelProps, 'game'|'open'> {
  panel: PanelName|null
  step: Step
  exit: () => void
  reset: () => void
}

const targets = {
  fleet: '[data-testid=buy-fleet]',
  research: '.eoe-rd-action button',
  train: '[data-testid=start-training]',
  launch: '[data-testid=launch-now]',
  next: '[data-testid=confirm-next]',
}

function lessonCopy(game:Game, step:Step, here:boolean) {
  switch(step){
    case 'fleet': return here
      ? tr('保留 4 张 GTX 1080 Ti 和每卡 32 GB 主机内存。核对即时付款，点击「确认采购」。','Keep 4 GTX 1080 Ti cards and 32 GB of RAM per chip. Check the amount due, then select Buy chips.')
      : tr('这季有 3 个行动点。点击发光的算力中心，花第 1 点买下训练模型需要的显卡。',
        'You have 3 action points (AP). Select the glowing Compute building to spend your first point on GPUs.')
    case 'research': return here
      ? game.historical
        ? tr('选中「子词词表」，点击「研发」。BPE 把文字拆成可复用的小块，能降低训练数据成本。',
          'Select Subword vocabulary and press Research. BPE splits text into reusable pieces, lowering data costs.')
        : tr('选中「自回归预训练」，点击「研发」。模型将学习预测下一个词元。','Select Autoregressive pretraining and press Research. The model learns to predict the next token.')
      : tr('显卡就位。训练开始后技术就会锁定，先去科技树花掉第 2 个行动点。','Your GPUs are ready. Training locks in your technology, so spend your second AP on research first.')
    case 'train': return here
      ? tr('保留默认的「80M 验证」配方。检查显存和预计工期，点击「开始训练」。',
        'Keep the 80M pilot recipe. Check the memory and time estimates, then select Start training.')
      : tr('用最后 1 个行动点训练一个小模型。任务够短，就能赶上本季试发。','Spend your final AP on a small model. A short run leaves time for a launch this quarter.')
    case 'launch': return here
      ? tr('比较三种渠道的预计用户和营收。任选一种，点击「本季试发」，无需额外行动点。','Compare expected users and revenue. Pick any channel and select Launch this quarter. It costs no AP.')
      : tr('训练占用不到一季的四分之一。用园区试发名额，今天就能让用户试用模型。','Training fits within a quarter of your compute budget. Use the campus pilot slot to reach users this turn.')
    case 'next': return here
      ? tr('确认季末现金为正，点击「进入 2017 Q3」。结算后无法撤销，行动点会补满。','Check closing cash, then select Enter 2017 Q3. Settlement is final and restores your AP.')
      : tr(`预计有 ${comma(outlook(game).users)} 名用户。点击「结束回合」检查收支，确认后才会结算。`,
        `You expect ${comma(outlook(game).users)} users. Select End turn to review the numbers before you commit.`)
  }
}

export function Guide({game, panel, open, step, exit, reset}:GuideProps) {
  const position=steps.indexOf(step)
  const here=step===panel
  const titles={
    fleet:tr('购入显卡','Buy GPUs'), research:tr('研究技术','Unlock a technology'),
    train:tr('训练模型','Train your model'), launch:tr('找到首批用户','Find your first users'),
    next:tr('结算第一季','Close the quarter')
  }
  const labels={
    fleet:tr('算力中心','Compute'),research:tr('科技树','Tech tree'),train:tr('模型训练','Training'),
    launch:tr('本季试发','Pilot launch'),next:tr('结束回合','End turn')
  }
  const locate=()=>{
    const button=document.querySelector<HTMLButtonElement>('.modal-body '+targets[step])
    if (!button) return reset()
    button.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    button.focus({preventScroll:true})
  }
  const backToDefault=tr('恢复推荐配置','Restore preset')
  return <aside className="lesson" data-step={step} data-here={here} aria-label={tr('新手章节','Tutorial')}>
    <div className="lesson-head">
      <span>{tr('新手章节','Tutorial')}　0{position+1} / 05</span>
      <button data-testid="guide-exit" onClick={exit}>{tr('退出教学','Exit tutorial')}</button>
    </div>
    <ol>
      {steps.map((id,i)=><li key={id} data-done={i<position} aria-current={i===position?'step':undefined}>
        <b>{i<position?<Check size={13}/>:i+1}</b>{titles[id]}
      </li>)}
    </ol>
    <div className="lesson-copy" aria-live="polite"><p key={step+String(here)}>{lessonCopy(game,step,here)}</p></div>
    <div className="lesson-actions">
      {here && step!=='next' && <button aria-label={backToDefault} title={backToDefault} className="lesson-reset" onClick={reset}><RotateCcw size={15}/></button>}
      <button data-testid="guide-go" onClick={here?locate:()=>open(step)}>
        {here?<><Crosshair size={15}/>{tr('定位操作','Locate button')}</>:<>{labels[step]}<ChevronRight size={16}/></>}
      </button>
    </div>
  </aside>
}

export function ChapterEnd({game, finish, saveFailed}:{game:Game;finish:()=>void;saveFailed:boolean}){
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if (e.key==='Escape'&&!e.repeat)finish()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <main className="chapter-end">
    <img src={campus} alt=""/>
    <section>
      <span><Trophy size={18}/>{tr('新手章节完成','Tutorial complete')}　/　{when(0)}</span>
      <h1>{tr('第一批用户','Your first users')}</h1>
      <p>{tr(`${game.name} 的第一个模型已经上线。现在，实验室打来了电话。`,
        `${game.name} has shipped its first model. The lab is calling.`)}</p>
      <dl>
        <div><dt>{tr('活跃用户','Active users')}</dt><dd>{comma(game.users)}</dd></div>
        <div><dt>{tr('营收','Revenue')}</dt><dd>{exactYuan(game.income)}</dd></div>
        <div><dt>{tr('季末现金','Closing cash')}</dt><dd>{exactYuan(game.cash)}</dd></div>
      </dl>
      <p>{saveFailed?tr('自动存档失败，请在设置中导出。','Autosave failed. Export your game in Settings.'):
        tr('行动点已补满。接下来由你决定公司的方向。','Your AP has reset. From here, the company is yours to run.')}</p>
      <button data-testid="guide-finish" autoFocus onClick={finish}>{tr('继续经营','Continue career')}<ArrowRight size={19}/></button>
    </section>
  </main>
}
