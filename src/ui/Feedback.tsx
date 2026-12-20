import { AlertCircle, Atom, Check, Cpu, RadioTower, Rocket, TrendingUp, Undo2, type LucideIcon } from 'lucide-react'
import type { SoundCue } from './audio'
import './feedback.css'

export type Notice = { ok:boolean; body:string; cue?:SoundCue }

const symbols: Partial<Record<SoundCue, LucideIcon>> = {
  hardware:Cpu,
  research:Atom,
  training:RadioTower,
  launch:Rocket,
  market:TrendingUp,
  undo:Undo2,
  error:AlertCircle,
}

// The visual cue is independent of audio so muted players get the same feedback.
export function Feedback({notice:{ok, body, cue}}:{ notice: Notice }) {
  const kind = ok ? cue ?? 'apply' : 'error'
  const Icon = symbols[kind] ?? Check
  return <div key={body} role="status" className={'notice feedback' + (ok ? '' : ' failed')} data-cue={kind}>
    <span aria-hidden><Icon size={19}/></span>
    {body}
  </div>
}
