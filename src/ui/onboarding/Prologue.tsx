import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, AudioLines, ChevronRight, Pause, Play, SkipForward, VolumeX } from 'lucide-react'
import { tr } from '../../i18n'
import { artUrl } from '../assets'
import { introSound, silence } from '../audio'
import orbit from './art/orbit.webp'
import paper from './art/paper.webp'
import founder from './art/founder.webp'
import campus from './art/campus.webp'
import './prologue.css'

const story = () => [
  {
    image: orbit,
    date: '2017 — 2026',
    title: tr('涌现纪元', 'Era of\nEmergence'),
    text: tr(
      '你记得，九年后，世界上每一块屏幕背后都有一个能与人交谈的模型。今夜，一切还没开始。',
      'You remember a world where every screen could talk back. Tonight, that world is still nine years away.',
    ),
  },
  {
    image: paper,
    date: '2017.06.12',
    title: tr('一篇论文', 'A single paper'),
    text: tr(
      '宿舍的台灯下，你又读了一遍《Attention Is All You Need》。别人看到了一种翻译方法。你认出了未来。',
      'By the light of your desk lamp, you read “Attention Is All You Need” again. A paper about translation. A future you recognize.',
    ),
  },
  {
    image: founder,
    date: tr('2017.06  /  上海', 'SHANGHAI  /  JUNE 2017'),
    title: tr('第一笔赌注', 'The first bet'),
    text: tr(
      '毕业那天，你用家里给的五十万元租下了第一间办公室。窗外是整座城市。账本上，第一名员工是你。',
      'You graduate with ¥500,000 from your family and rent a room above the city. There’s just one name on the payroll. Yours.',
    ),
  },
  {
    image: campus,
    date: '2017 Q2 — 2026 Q4',
    title: tr('三十九个季度', '39 quarters'),
    text: tr(
      '到 2026 年底，谁的模型会点亮这座城？从第一批显卡开始，训练一个模型，在本季找到第一批用户。',
      'Whose models will power this city by the end of 2026? Start with a handful of GPUs. Train a model and win your first users this quarter.',
    ),
  },
]

interface Props {
  replay: boolean
  audio: boolean
  toggleAudio: () => void
  changeLanguage: () => void
  skip: () => void
  start: () => void
}

export function Prologue({replay, audio, toggleAudio, changeLanguage, skip, start}: Props) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const slides = story()
  const current = slides[index]
  const last = index === slides.length - 1
  const touch = useRef<{ x: number; y: number } | null>(null)
  const finish = replay ? skip : start
  const jump = (i:number, auto = false) => {
    if (i < 0 || i >= slides.length) return
    setIndex(i)
    setPlaying(auto && i < slides.length - 1)
    if (audio) introSound(i)
  }
  const advance = () => last ? finish() : jump(index + 1)
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => jump(index + 1, true), 8000)
    const pause = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing, index, audio])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.key === 'Escape') skip()
      else if (e.key === 'ArrowLeft') jump(index - 1)
      else if (e.key === 'ArrowRight') jump(index + 1)
      else if ((e.key==='Enter' || e.key===' ') && !(e.target instanceof HTMLButtonElement)) advance()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    return () => window.removeEventListener('keydown',key)
  })
  const mute = audio ? tr('关闭音效','Mute sound') : tr('开启音效','Enable sound')
  const play = playing ? tr('暂停放映','Pause slideshow') : tr('自动放映','Play slideshow')
  const previous = tr('上一幕','Previous scene')
  return <main className="prologue" data-scene={index+1} aria-label={tr('开场序章','Prologue')}
    onTouchStart={e=>{
      const first=e.touches[0]
      touch.current=e.touches.length===1?{x:first.clientX,y:first.clientY}:null
    }}
    onTouchEnd={e=>{
      const anchor=touch.current
      touch.current=null
      if(!anchor)return
      const dx=e.changedTouches[0].clientX-anchor.x
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-anchor.y)*1.5)
        jump(index+(dx<0?1:-1))
    }}>
    <div className="prologue-art" aria-hidden>
      {slides.map(({image},i)=><img key={image} src={image} alt="" fetchPriority={i===0?'high':'low'}
        data-visible={i===index} draggable="false"/>)}
      <div className="prologue-dust">
        {Array.from({length:30},(_,i)=><i key={i} style={{
          left:(i*37%100)+'%', top:(i*17%100)+'%', animationDelay:-(i*1.7)+'s',
          animationDuration:(6+i%7)+'s'
        }}/>)}
      </div>
    </div>
    <header>
      <div className="prologue-brand"><img src={artUrl('icon.svg')} alt=""/>{tr('序章','Prologue')}</div>
      <button data-testid="intro-language" onClick={()=>{
        changeLanguage()
        if(audio)introSound(index)
      }}>{tr('EN','中文')}</button>
      <button data-testid="intro-sound" aria-label={mute} title={mute} onClick={()=>{
        toggleAudio()
        if (!audio) introSound(index)
      }}>{audio?<AudioLines/>:<VolumeX/>}</button>
      <button className="prologue-skip" data-testid="intro-skip" onClick={skip}>
        {replay?tr('返回游戏','Return to game'):tr('跳过引导','Skip tutorial')}<SkipForward size={14}/>
      </button>
    </header>
    <section className="prologue-script">
      <div aria-live="polite" aria-atomic="true">
        <div key={index} className="prologue-copy">
          <div className="prologue-date">{current.date}</div>
          <h1>{current.title}</h1>
          <p>{current.text}</p>
        </div>
      </div>
      <div className="prologue-actions">
        {!last && <button className="story-primary" data-testid="intro-next" onClick={advance}>
          {index===0 ? tr('回到 2017','Return to 2017'):tr('下一幕','Next scene')} <ArrowRight/>
        </button>}
        {(!replay || last) && <button className={last?'story-primary':'story-shortcut'} data-testid="intro-guide" onClick={finish}>
          {replay ? tr('返回游戏','Return to game'):last ? tr('开始新手章节','Start tutorial'):tr('直接开始教学','Jump to tutorial')}
          {last?<ArrowRight/>:<ChevronRight/>}
        </button>}
      </div>
    </section>
    <footer>
      <div className="prologue-track" role="group" aria-label={tr('选择场景','Select scene')}>
        <span>0{index+1}</span>
        {slides.map(({title},i)=><button key={i} aria-label={title} aria-current={i===index?'step':undefined}
          data-lit={i<=index} onClick={()=>jump(i)}><i/></button>)}
        <span>0{slides.length}</span>
      </div>
      <div className="prologue-controls">
        <button disabled={index===0} title={previous} aria-label={previous} onClick={()=>jump(index-1)}><ArrowLeft/></button>
        <button onClick={()=>{
          if(playing){setPlaying(false);silence()}
          else jump(last?0:index,true)
        }} data-testid="intro-play" aria-pressed={playing} aria-label={play} title={play}>
          {playing?<Pause/>:<Play/>}<span>{play}</span>
        </button>
      </div>
    </footer>
  </main>
}
