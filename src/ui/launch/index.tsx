import { useState } from 'react'
import { ArrowRight, Check, Code2, Network, Search, UsersRound, Wallet, Zap } from 'lucide-react'
import { tr } from '../../i18n'
import { sourceName } from '../Provenance'
import { TECHS } from '../../lab'
import { act } from '../../game/engine'
import { outlook } from '../../game/business'
import { blueprints, canSprint, pilotFee, pilotLoad, starts } from '../../game/opening'
import { channels, comma, decimal, exactYuan, yuan } from '../../game/format'
import type { Channel } from '../../game/types'
import type { PanelProps } from '../contracts'
import { artUrl } from '../assets'
import { Link } from '../Elements'
import './launch.css'

const icons = { api: Code2, open: Network, enterprise: Search }

export default function Launch({ game: s, dispatch, open, close }: PanelProps) {
  const [channel, setChannel] = useState<Channel>('api')
  const fresh = canSprint(s)
  const available = fresh || !!pilotLoad(s)
  if (!available)
    return (
      <div className="workspace pad stack">
        <h2>{s.live !== null ? tr('模型已上线', 'Your model is live') : tr('继续筹备', 'Keep building')}</h2>
        <Link onClick={close}>{tr('返回园区', 'Back to campus')}</Link>
      </div>
    )
  const choices = blueprints(s.historical)
  const options = starts.map(id => {
    const result = act(s, { type: fresh ? 'sprint' : 'pilot', channel: id })
    return { id, result, forecast: outlook(result.game) }
  })
  const { result, forecast } = options.find(x => x.id === channel)!
  const run = result.game
  const m = run.models[0] ?? s.job?.model ?? choices[channel].plan
  const count = fresh ? choices[channel].count : run.fleet.count
  const label = fresh ? TECHS.find(x => x.id === choices[channel].tech)!.name : s.job!.model.name
  const steps = [
    ['fleet', count + ' × 1080 Ti'],
    ['research', label],
    ['train', decimal(m.params * 1000, 2) + 'M · ' + m.tokens + 'B'],
    ['product', channels[channel]],
  ]
  if (!fresh) steps[0][1] = count + tr(' 颗芯片', ' chips')
  return (
    <div className="workspace launch-view pad stack">
      <div className="bar wrap">
        <h2>{tr('第一批客户，你选谁？', 'Who gets the first release?')}</h2>
        <Link onClick={() => open(fresh ? 'fleet' : 'train')}>{tr('手动配置', 'Manual setup')}</Link>
      </div>
      <div className="launch-flow" key={channel}>
        {steps.map(([id, name], i) => (
          <div key={id} style={{ animationDelay: i * 75 + 'ms' }}>
            {i > 0 && <i />}
            <img alt="" src={artUrl('campus/' + id + '.webp')} />
            <b>{name}</b>
          </div>
        ))}
      </div>
      <div className="launch-options" role="group" aria-label={tr('首发路线', 'Launch strategy')}>
        {options.map(({ id, result: r, forecast: f }) => {
          const Icon = icons[id]
          return (
            <button key={id} aria-pressed={id === channel} data-launch={id} onClick={() => setChannel(id)}>
              <strong>
                <Icon size={19} />
                {choices[id].title}
                {id === channel && <Check size={15} />}
              </strong>
              <span>
                <UsersRound />
                {r.ok ? comma(f.users) : '—'}
              </span>
              <span>
                <Wallet />
                {r.ok ? yuan(f.income) : '—'}
              </span>
            </button>
          )
        })}
      </div>
      <div className="bar wrap launch-key">
        <small>
          {s.historical ? tr('史实研发', 'Historical') : tr('超前研发', 'Pioneer')} ·{' '}
          {tr('首季预测', 'Forecast')}
        </small>
        <small>
          <UsersRound />
          {tr('用户', 'Users')}
        </small>
        <small>
          <Wallet />
          {tr('营收', 'Revenue')}
        </small>
      </div>
      <div className="launch-bill">
        <div>
          <span>
            {m.route === 'encoder' ? 'Encoder' : 'Dense'} · {sourceName(m)} ·{' '}
            {result.ok ? decimal(run.pilotLoad * 90, 1) : '—'} {tr('天', 'days')}
          </span>
          <b>
            {tr('立即支付', 'Due now')} {result.ok ? exactYuan(s.cash - run.cash) : '—'}
          </b>
          <small>
            {fresh ? tr('含设备、语料、试发费', 'Incl. chips, data, launch') : tr('园区试发费', 'Launch fee')}{' '}
            {yuan(pilotFee)}
          </small>
        </div>
        <div>
          <span>{tr('季末现金', 'Closing cash')}</span>
          <b>{result.ok ? exactYuan(forecast.cashEnd) : '—'}</b>
          <small>{tr('结算前可撤销', 'Undo this turn')}</small>
        </div>
      </div>
      <button
        className="btn accent-btn"
        data-testid="launch-now"
        disabled={!result.ok}
        onClick={() => {
          if (dispatch({ type: fresh ? 'sprint' : 'pilot', channel }).ok) close()
        }}
      >
        {fresh ? tr('配置并首发', 'Build & launch') : tr('本季试发', 'Launch this quarter')} <Zap size={15} />
        {fresh ? 3 : 0} <ArrowRight size={17} />
      </button>
      {!result.ok && <p className="accent">{result.message}</p>}
    </div>
  )
}
