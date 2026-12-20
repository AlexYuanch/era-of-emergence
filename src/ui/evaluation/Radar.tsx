import { tr } from '../../i18n'
import type { Model } from '../../lab'
import { decimal } from '../../game/format'

type Values = Pick<Model, 'quality' | 'safety' | 'coding' | 'reasoning'>
const axes = ['quality', 'reasoning', 'safety', 'coding'] as const
export const scores = () => ({
  quality: tr('综合', 'Overall'),
  reasoning: tr('推理', 'Reasoning'),
  coding: tr('代码', 'Code'),
  safety: tr('安全', 'Safety'),
})
const origin = [154, 115]
function point(i: number, value: number) {
  const angle = (i * Math.PI) / 2 - Math.PI / 2
  return [origin[0] + Math.cos(angle) * value, origin[1] + Math.sin(angle) * value]
}
const outline = (radius: number) => axes.map((_, i) => point(i, radius).join(',')).join(' ')
export function Radar({ model, other }: { model: Values; other?: Values }) {
  const title = scores()
  const polygon = (m: Values, primary = false) => {
    const shape = axes.map((key, i) => point(i, m[key] * 0.79))
    return (
      <g className={primary ? 'radar-main' : 'radar-alt'}>
        <polygon
          points={shape.map(p => p.join(',')).join(' ')}
          fill="currentColor"
          stroke="currentColor"
          fillOpacity={primary ? 0.18 : 0.1}
          strokeWidth="1.9"
          strokeDasharray={primary ? undefined : '3 3'}
        />
        {primary &&
          shape.map(([x, y], i) => (
            <circle cx={x} cy={y} r="3.4" fill="currentColor" stroke="white" strokeWidth="1.2" key={i} />
          ))}
      </g>
    )
  }
  return (
    <svg className="capability-radar" viewBox="0 0 308 230" data-testid="radar" aria-hidden>
      {[4, 3, 2, 1].map(r => (
        <polygon
          key={r}
          fill={r % 2 ? '#f6f7f4' : '#fbfcfa'}
          stroke="#dadeD8"
          points={outline((79 * r) / 4)}
        />
      ))}
      {axes.map((key, i) => {
        const [x, y] = point(i, 79)
        const [tx, ty] = point(i, i % 2 ? 116 : 100)
        return (
          <g key={key}>
            <line x1={origin[0]} y1={origin[1]} x2={x} y2={y} stroke="#d7dbd5" />
            <text x={tx} y={ty - 2} textAnchor="middle" fontSize="12" fill="#626961">
              {title[key]}
            </text>
            <text x={tx} y={ty + 13} textAnchor="middle" fontSize="14" fontWeight="620" fill="#202422">
              {decimal(model[key])}
            </text>
          </g>
        )
      })}
      {other && polygon(other)}
      {polygon(model, true)}
    </svg>
  )
}
