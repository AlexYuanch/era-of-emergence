import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Atom, Cpu, UsersRound, Wallet } from 'lucide-react'
import { deltaMoney, moneyRound, short } from '../../game/format'
import type { Game } from '../../game/types'
import type { Site } from './catalog'

type Point = { x: number; y: number }
type Props = {
  game: Game
  paused: boolean
  enabled: boolean
  centers: (Point & { id: string })[]
  unit: number
}
const resources = {
  cash: [Wallet, 'capital'],
  chips: [Cpu, 'fleet'],
  points: [Atom, 'research'],
  users: [UsersRound, 'product'],
} as const
type Resource = keyof typeof resources
type Change = { key: Resource; site: Site; value: string; x: number; y: number }

// Compare the last visible campus with the committed turn. Panel edits are
// combined, and a loaded save or a language replay starts with a clean slate.
export function Changes({ game: s, paused, enabled, centers, unit }: Props) {
  const last = useRef(s)
  const container = useRef<HTMLDivElement>(null)
  const [changes, setChanges] = useState<Change[]>([])
  useLayoutEffect(() => {
    if (paused) {
      setChanges([])
      return
    }
    const prev = last.current
    last.current = s
    const sameTurn = prev.ledger === s.ledger
    const nextTurn =
      s.seed === prev.seed &&
      s.name === prev.name &&
      s.turn === prev.turn + 1 &&
      s.ledger.at(-1)?.turn === prev.turn &&
      s.ledger.at(-2) === prev.ledger.at(-1)
    if (
      !enabled ||
      prev === s ||
      (!sameTurn && !nextTurn) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setChanges([])
      return
    }
    const origin = container.current!.getBoundingClientRect()
    const values = {
      cash: moneyRound(s.cash - prev.cash),
      chips: s.fleet.count - prev.fleet.count,
      points: s.points - prev.points,
      users: s.users - prev.users,
    }
    const list: Change[] = []
    for (const key of Object.keys(resources) as Resource[]) {
      const delta = values[key]
      if (!delta) continue
      const target = document.querySelector<HTMLElement>(`[data-resource="${key}"]`)
      if (!target) continue
      const rect = target.getBoundingClientRect()
      const site = key === 'cash' && values.chips ? 'fleet' : resources[key][1]
      const value = key === 'cash' ? deltaMoney(delta) : (delta > 0 ? '+' : '') + short(delta)
      list.push({ key, value, site, x: rect.left + rect.width / 2 - origin.x, y: rect.bottom - origin.y })
    }
    setChanges(list)
    const timeout = window.setTimeout(() => setChanges([]), 1800)
    return () => window.clearTimeout(timeout)
  }, [s, paused, enabled])
  return (
    <div className="campus-changes" ref={container} aria-hidden>
      {enabled &&
        !paused &&
        changes.map(({ site, key, x, y, value }, index) => {
          const p = centers.find(c => c.id === site)!
          const Icon = resources[key][0]
          const top = p.y - unit * 0.18 - (key === 'cash' && site === 'fleet' ? 31 : 0)
          return (
            <span
              key={key + value}
              style={
                {
                  left: p.x,
                  top,
                  '--tx': x - p.x + 'px',
                  '--ty': y - top + 'px',
                  animationDelay: index * 70 + 'ms',
                } as CSSProperties
              }
            >
              <Icon size={14} />
              {value}
            </span>
          )
        })}
    </div>
  )
}
