import type { ExperimentId } from './experiments'
import type { Assessment } from './evaluation'
import type { TrialId } from './trials'
import type { Facility } from './facility'
import type { Capital, FinanceAction } from '../finance'
import type { Model, Parallel, Plan } from '../lab'

export type MissionRoute = 'lab' | 'market'
export type Medal = {
  source: string
  route: MissionRoute
  title: string
  success: boolean
  cash: number
  points: number
  trust: number
}
export type Focus = 'research' | 'systems' | 'sales'
export type Channel = 'api' | 'open' | 'enterprise'
export type Path = 'science' | 'ecosystem' | 'commerce'
export type Site = 0 | 1
export type Victory = 'value' | Path
export type Charter = 'academy' | 'infrastructure' | 'community'
export type Status = 'playing' | 'bankrupt' | 'won' | 'survived'
export type Fleet = { gpu: string; count: number; ram: number; cloud: boolean }
export type Recipe = 'align' | 'reason'
export type Release = Model & {
  id: number
  name: string
  turn: number
  parent?: number
  recipe?: Recipe | 'distill'
  teacher?: number
}
export type Training = { model: Release; progress: number; cost: number; workTokens?: number }
export type Job = { path: Path; remaining: number }
export type Safeguard = 'trail' | 'cards' | 'redteam' | 'consent' | 'rights' | 'summary'
export type Dispute = 'clear' | 'pending' | 'settled' | 'limited' | 'closed'
export type Governance = {
  safeguards: Safeguard[]
  audited: number
  dispute: Dispute
  history: { turn: number; before: Dispute; source: string; option: number; load: number }[]
}
export type Decision = {
  source?: string
  load?: number
  id: string
  title: string
  body: string
  choices: {
    name: string
    safeguard?: Safeguard
    dispute?: Dispute
    audit?: boolean
    cost?: number
    trust?: number
    points?: number
    demand?: number
    effort?: number
    cash?: number
  }[]
}
export type Ledger = {
  medal?: Medal
  device: string
  facility: Facility
  corpus?: Release['source'] | Release['data']
  trial?: TrialId
  routing: boolean
  turn: number
  cash: number
  income: number
  expenses: number
  profit: number
  operating: number
  capitalFlow: number
  otherIncome: number
  channel: Channel
  pricing: number
  focus: Focus
  allocation: number
  online: string | null
  value: number
  users: number
  quality: number
  trust: number
  tech: number
  team: number
  founder: number
  gpu: number
  news: string[]
  actions: string[]
  feedback: string
  notes: string[]
}
export type Age = {
  index: number
  goals: string[]
  grade: 'founding' | 'golden' | 'steady' | 'catchup'
  charter?: Charter
  scores: number[]
}
export type Game = {
  version: 1
  /** Legacy replays retain their original economics up to this turn. */
  expansionAt: number
  facility: Facility
  assessments: Assessment[]
  experiments: { id: ExperimentId; turn: number; answer: number }[]
  governance: Governance
  trial?: TrialId
  mission?: { route: MissionRoute }
  seed: number
  expert: boolean
  historical: boolean
  name: string
  turn: number
  status: Status
  cash: number
  cashStart: number
  investment: number
  otherIncome: number
  settledChannel: Channel | null
  settledPrice: number
  ap: number
  fleet: Fleet
  tech: string[]
  points: number
  team: number
  focus: Focus
  trust: number
  users: number
  income: number
  growth: number
  margin: number
  routing?: string
  pilotLoad: number
  job?: Training
  allocation: number
  models: Release[]
  live: number | null
  pricing: number
  channel: Channel
  capital: Capital
  project?: Job
  stages: Record<Path, number>
  sites: Partial<Record<Path, Site>>
  age: Age
  high: { cards: number; users: number; quality: number; reputation: number; revenue: number; params: number }
  openUsers: number
  released: number[]
  openModels: number[]
  profitable: number
  demandBonus: number
  decision?: Decision
  flags: string[]
  log: string[]
  ledger: Ledger[]
}
export type Action =
  | { type: 'experiment'; id: ExperimentId; answer: number }
  | { type: 'assess'; model: number; answers: string }
  | { type: 'trial'; id: TrialId | 'standard' }
  | { type: 'mission'; route: MissionRoute }
  | { type: 'sprint'; channel: Channel }
  | { type: 'pilot'; channel: Channel }
  | { type: 'route'; turns: string }
  | { type: 'facility'; facility: Facility }
  | { type: 'fleet'; fleet: Fleet }
  | { type: 'research'; id: string }
  | { type: 'train'; plan: Plan; name: string }
  | { type: 'distill'; parent: number; ratio: 0.5 | 0.25; parallel: Parallel; name: string }
  | { type: 'tune'; parent: number; recipe: Recipe; parallel: Parallel; name: string }
  | { type: 'allocation'; value: number }
  | { type: 'cancel' }
  | { type: 'deploy'; id: number; channel: Channel; pricing: number }
  | { type: 'staff'; team: number }
  | { type: 'focus'; focus: Focus }
  | { type: 'capital'; order: FinanceAction }
  | { type: 'project'; path: Path; site?: Site }
  | { type: 'charter'; charter: Charter }
  | { type: 'choice'; option: number }
  | { type: 'rename'; name: string }
  | { type: 'campaign' }
  | { type: 'audit' }
  | { type: 'next' }

export type Result = { ok: boolean; game: Game; message: string }
