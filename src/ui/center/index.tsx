import { useState } from 'react'
import { ArrowRight, Check, CircuitBoard, Database, Server } from 'lucide-react'
import { tr } from '../../i18n'
import { Command, Gauge, Hint, Line, Link, Tabs } from '../Elements'
import type { PanelProps } from '../contracts'
import { centerTiers, facilityQuote, powerKW, storageGB, storageTiers } from '../../game/facility'
import { outlook } from '../../game/business'
import { decimal, pct, when, yuan } from '../../game/format'
import { Switchboard } from './Switchboard'
import { Plant } from './Plant'
import './center.css'

export default function Center(props: PanelProps) {
  const { game: s, open, dispatch } = props
  const [tab, setTab] = useState<'facility' | 'network'>(props.section === 'network' ? 'network' : 'facility')
  const [site, setSite] = useState(s.facility)
  const { cost, error } = facilityQuote(s, site)
  const f = outlook({ ...s, facility: site })
  const stats = f.facility
  const current = outlook(s)
  const stores = storageTiers(),
    halls = centerTiers()
  return (
    <div className="workspace center-view">
      <Tabs
        label={tr('数据中心', 'Data center')}
        value={tab}
        onChange={setTab}
        options={[
          ['facility', tr('机房与存储', 'Facilities')],
          [
            'network',
            <span data-testid="routing-tab">
              <CircuitBoard size={16} /> {tr('调度挑战', 'Routing puzzle')}
            </span>,
          ],
        ]}
      />
      {tab === 'network' ? (
        <Switchboard {...props} />
      ) : (
        <div className="spread">
          <section className="stack">
            <Plant stats={stats} devices={s.fleet.count} load={f.utilization} />
            {(['storage', 'center'] as const).map(key => {
              const storage = key === 'storage'
              const levels = storage ? stores : halls
              return (
                <div className="stack tight" key={key}>
                  <h3>
                    <span>
                      {storage ? <Database size={16} /> : <Server size={16} />}{' '}
                      {storage ? tr('存储', 'Storage') : tr('机房', 'Facility')}
                    </span>
                    <small>{storage ? tr('工作集', 'Working set') : tr('峰值供电', 'Power limit')}</small>
                  </h3>
                  <div className="tier-grid">
                    {levels.map((level, i) => {
                      const installed = i === s.facility[key]
                      const locked = level.turn > s.turn
                      const retired = i < s.facility[key]
                      return (
                        <button
                          key={i}
                          disabled={
                            retired || locked || s.flags.includes('facility') || s.status !== 'playing'
                          }
                          onClick={() => setSite({ ...site, [key]: i })}
                          aria-pressed={site[key] === i}
                          data-upgrade={key + '-' + i}
                        >
                          <b>
                            {locked ? tr('未开放', 'Locked') : level.label} {installed && <Check size={12} />}
                          </b>
                          <span>
                            {locked
                              ? when(level.turn)
                              : storage
                                ? storageGB(stores[i].gb)
                                : powerKW(halls[i].kw)}
                          </span>
                          <small>
                            {locked
                              ? '—'
                              : installed
                                ? tr('在用', 'Installed')
                                : retired
                                  ? tr('已替换', 'Retired')
                                  : yuan(level.price - levels[s.facility[key]].price)}
                          </small>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </section>
          <aside className="summary stack">
            <h3>
              {tr('容量预估', 'Capacity preview')}
              <Link onClick={() => open('fleet')}>{tr('配置芯片', 'Configure chips')}</Link>
            </h3>
            <div className="stack tight">
              <Line
                label={tr('权重与训练文件', 'Weights and training files')}
                tone={stats.remote ? 'warn' : ''}
              >
                {storageGB(stats.gb)} / {storageGB(stats.store.gb)}
              </Line>
              <Gauge value={stats.diskUsed} warn={!!stats.remote} />
              <Line label={tr('本地峰值功率', 'Local peak power')} tone={stats.spill ? 'warn' : ''}>
                {powerKW(stats.kw)} / {powerKW(stats.hall.kw)}
              </Line>
              <Gauge value={stats.powerUsed} warn={!!stats.spill} />
            </div>
            <div>
              <Line label={tr('机房能效 PUE', 'Facility PUE')}>{stats.hall.pue}</Line>
              <Line label={tr('供数速度', 'Data feed')}>{pct(stats.io)}</Line>
              <Line label={tr('互联效率', 'Network efficiency')}>{pct(stats.network)}</Line>
              {s.job && (
                <Line label={tr('训练剩余天数', 'Days at full load')}>
                  {decimal((90 * (1 - s.job.progress)) / current.training!.speed)} →{' '}
                  {decimal((90 * (1 - s.job.progress)) / f.training!.speed)}
                </Line>
              )}
              <Line label={tr('本季算力和存储', 'Compute & storage')}>
                {yuan(current.compute)} → {yuan(f.compute)}
              </Line>
              <Line label={tr('季末现金', 'Closing cash')} tone={f.cashEnd < cost ? 'warn' : ''}>
                {yuan(f.cashEnd - cost)}
              </Line>
            </div>
            {stats.remote > 0 && (
              <Hint warn>
                {tr('外租存储 ', 'Remote storage ')}
                {storageGB(stats.remote)} · {yuan(stats.rent)}
                {tr('/季', '/q')}
              </Hint>
            )}
            {stats.spill > 0 && (
              <Hint warn>
                {tr(
                  '超出供电容量部分由外部托管，电费上浮 23%。',
                  'Overflow racks run offsite at a 23% power premium.',
                )}
              </Hint>
            )}
            {s.fleet.cloud && (
              <p>
                {tr(
                  '云租含供电。存储升级仍可加速供数。',
                  'Rent covers power. Storage upgrades still improve throughput.',
                )}
              </p>
            )}
            <div className="stack bottom tight">
              <Command
                game={s}
                reason={error}
                testid="build-center"
                onClick={() => dispatch({ type: 'facility', facility: site })}
              >
                {tr('升级设施', 'Upgrade')} {cost > 0 ? yuan(cost) : ''}
              </Command>
              <button className="btn secondary" onClick={() => setTab('network')}>
                <CircuitBoard size={16} />
                {tr('调度挑战', 'Routing puzzle')} · +12%
                <ArrowRight size={15} />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
