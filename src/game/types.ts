import type { Capital, FinanceAction } from '../finance'
import type { Model, Parallel, Plan } from '../lab'

export type Focus = 'research' | 'systems' | 'sales'
export type Channel = 'api' | 'open' | 'enterprise'
export type Path = 'science' | 'ecosystem' | 'commerce'
export type Site = 0 | 1
export type Victory = 'value' | Path
export type Charter = 'academy' | 'infrastructure' | 'community'
export type Status = 'playing' | 'bankrupt' | 'won' | 'survived'
export type Fleet = { gpu: string; count: number; ram: number; cloud: boolean }
export type Recipe = 'align' | 'reason'
export type Release = Model & { id: number; name: string; turn: number; parent?: number; recipe?: Recipe }
export type Training = { model: Release; progress: number; cost: number; workTokens?: number }
export type Job = { path: Path; remaining: number }
export type Decision = {
  id: string
  title: string
  body: string
  choices: {
    name: string
    cost?: number
    trust?: number
    points?: number
    demand?: number
    effort?: number
    cash?: number
  }[]
}
export type Ledger = {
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
  seed: number
  expert: boolean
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
  | { type: 'fleet'; fleet: Fleet }
  | { type: 'research'; id: string }
  | { type: 'train'; plan: Plan; name: string }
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
