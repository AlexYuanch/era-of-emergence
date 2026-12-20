import { tr } from '../../i18n'
import { useState } from 'react'
import { Cpu } from 'lucide-react'
import { GPUS, serve } from '../../lab'
import {
  exchange,
  labOf,
  maxCards,
  outlook,
  ramOptions,
  trainingStatus,
  unitPrice,
} from '../../game/business'
import { comma, short, when, yuan, exactYuan } from '../../game/format'
import { effects, liveModel } from '../../game/world'
import { Command, Hint, KeyStat, Line, Link, NextLink, NumberBox, Pick, Segmented } from '../Elements'
import type { PanelProps } from '../contracts'

export default function FleetPanel({ game: s, dispatch, open }: PanelProps) {
  const [gpu, setGpu] = useState(s.fleet.gpu)
  const [count, setCount] = useState(s.fleet.count || 4)
  const [ram, setRam] = useState(s.fleet.ram)
  const [mode, setMode] = useState<'own' | 'cloud'>(s.fleet.cloud ? 'cloud' : 'own')
  const [release, setRelease] = useState(false)
  const cloud = mode === 'cloud'
  const fleet = { gpu, count: release ? 0 : count, ram, cloud }
  const item = GPUS.find(g => g.id === gpu)!
  const old = GPUS.find(g => g.id === s.fleet.gpu)!
  const invalid = !Number.isSafeInteger(count) || count < 1 || count > maxCards
  const q = unitPrice(s, fleet)
  const price = exchange(s, fleet)
  const after = { ...s, cash: s.cash - price.cost, fleet }
  const checked = s.flags.includes('fleet')
  const same =
    s.fleet.gpu === gpu && s.fleet.count === fleet.count && s.fleet.ram === ram && s.fleet.cloud === cloud
  const prepared = trainingStatus(s, fleet)
  const active = liveModel(s)
  const canServe = active && serve(labOf(s, fleet), active)
  const forecast = outlook(after)
  const lock =
    invalid && !release
      ? tr('请输入 1 到 ', 'Enter an integer from 1 to ') + comma(maxCards) + tr(' 之间的整数', '')
      : same
        ? tr('已在使用这个配置', 'Already using this configuration')
        : prepared && !prepared.e.ok
          ? prepared.e.errors[0]
          : after.cash < price.rental
            ? tr('至少还需 ', 'Short by ') +
              yuan(price.rental - after.cash) +
              tr('，可减少卡数或融资', '. Reduce GPU count or raise capital.')
            : ''
  const next = GPUS.find(g => g.turn > s.turn)
  const label = release
    ? tr('确认释放集群', 'Release cluster')
    : !s.fleet.count
      ? cloud
        ? tr('确认云租', 'Rent cluster')
        : tr('确认采购', 'Buy GPUs')
      : tr('确认调整', 'Apply changes')
  const available = GPUS.filter(g => g.turn <= s.turn).sort((a, b) => b.turn - a.turn)
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack">
          <h3>
            {tr('配置集群', 'Configure cluster')}
            <small>{tr('每季度可调整一次', 'Once per quarter')}</small>
          </h3>
          <Segmented
            label={tr('设备来源', 'Hardware source')}
            value={mode}
            onChange={v => {
              setMode(v)
              setRelease(false)
            }}
            options={[
              ['own', tr('购入 GPU', 'Buy GPUs')],
              ['cloud', tr('按季云租', 'Rent quarterly')],
            ]}
          />
          <div className="gpu-catalog">
            <div className="gpu-row">
              <span>{tr('型号', 'GPU')}</span>
              <span>{tr('显存', 'VRAM')}</span>
              <span>TFLOPS</span>
              <span>{cloud ? tr('季租 / 张', 'Rent / GPU') : tr('单价 / 张', 'Price / GPU')}</span>
            </div>
            {available.map(g => {
              const itemPrice = unitPrice(s, { gpu: g.id, ram, count: 1, cloud })
              return (
                <button
                  className="gpu-row"
                  aria-pressed={gpu === g.id}
                  key={g.id}
                  onClick={() => {
                    setGpu(g.id)
                    setRelease(false)
                  }}
                >
                  <b>{g.name}</b>
                  <span>{g.vram} GB</span>
                  <span>{comma(g.tf)}</span>
                  <span>{exactYuan(cloud ? itemPrice.rental : itemPrice.purchase)}</span>
                </button>
              )
            })}
          </div>
          {next && (
            <p className="dim">
              {tr('下一款设备将于', 'Next GPU in ')}
              {when(next.turn)}
              {tr(' 开放。表内价格已计入配套内存。', '. Prices include host RAM.')}
            </p>
          )}
          <div className="grid2">
            <NumberBox
              label={tr('GPU 数量', 'GPU count')}
              testid="fleet-count"
              unit={tr('张', 'GPUs')}
              value={count}
              min={1}
              max={maxCards}
              onChange={v => {
                setCount(v)
                setRelease(false)
              }}
            />
            <Pick
              label={tr('每卡主机内存', 'Host RAM / GPU')}
              value={ram}
              onChange={v => {
                setRam(v)
                setRelease(false)
              }}
              options={ramOptions.map(x => [x, x + ' GB'])}
            />
          </div>
          <div className="row-left">
            {(s.turn < 10 ? [1, 4, 8, 16, 32, 64] : [8, 64, 256, 1024, 4096, 16384, 65536]).map(x => (
              <button
                type="button"
                key={x}
                className="btn minor"
                onClick={() => {
                  setRelease(false)
                  setCount(x)
                }}
              >
                {comma(x)}
              </button>
            ))}
          </div>
          <hr />
          <div className="grid3">
            <KeyStat label={tr('显存带宽', 'VRAM bandwidth')}>
              {comma(item.bandwidth)}
              <small> GB/s</small>
            </KeyStat>
            <KeyStat label={tr('互联带宽', 'Interconnect')}>
              {item.link}
              <small> GB/s</small>
            </KeyStat>
            <KeyStat label={item.precision + tr(' 峰值功耗', ' peak power')}>
              {item.watts}
              <small> W</small>
            </KeyStat>
          </div>
          <p>
            {tr(
              '显存容纳模型状态和激活值。主机内存用于供数和缓存，不能补足显存。大模型还需考虑卡间通信。',
              'VRAM stores model states and activations. Host RAM feeds and caches data. It cannot cover a VRAM shortfall. At scale, watch the interconnect.',
            )}
          </p>
        </section>
        <aside className="summary stack">
          <h3>
            {tr('本季报价', 'Quarterly quote')}
            <Cpu size={19} />
          </h3>
          <div className="grid2">
            <KeyStat
              label={tr('理论峰值', 'Peak compute')}
              sub={release ? tr('不保留设备', 'No GPUs kept') : item.name}
            >
              {invalid ? '—' : short(fleet.count * item.tf)} <small>TFLOPS</small>
            </KeyStat>
            <KeyStat label={tr('总显存', 'Total VRAM')} sub={tr('分片前的物理总量', 'Across all devices')}>
              {invalid ? '—' : short(fleet.count * item.vram)} <small>GB</small>
            </KeyStat>
          </div>
          <hr />
          <div>
            <Line label={tr('现有集群', 'Current cluster')}>
              {s.fleet.count ? comma(s.fleet.count) + ' × ' + old.name : tr('暂无设备', 'Empty')}
            </Line>
            {price.reuse > 0 && (
              <Line label={tr('保留旧卡', 'Reused GPUs')}>
                {comma(price.reuse)} {tr('张', 'GPUs')}
              </Line>
            )}
            <Line label={tr('新购支出', 'Purchases')}>{yuan(price.pay)}</Line>
            <Line label={tr('回收抵扣', 'Trade-in credit')}>{yuan(price.refund)}</Line>
            <Line
              label={
                cloud
                  ? tr('每季固定云租', 'Quarterly rent')
                  : tr('每季电费 · 空闲至满载', 'Power · idle to peak')
              }
            >
              {cloud ? yuan(q.rental) : yuan(q.idlePower) + ' – ' + yuan(q.fullPower)}
            </Line>
            <Line
              label={price.cost < 0 ? tr('即时到账', 'Cash received now') : tr('即时付款', 'Due now')}
              tone="total"
            >
              {invalid && !release ? '—' : exactYuan(Math.abs(price.cost))}
            </Line>
            <Line
              label={tr('季末现金预测', 'Closing cash forecast')}
              tone={forecast.cashEnd < 0 ? 'warn' : ''}
            >
              {yuan(forecast.cashEnd)}
            </Line>
          </div>
          {cloud ? (
            <Hint>
              {tr(
                '云租按整季结算，费用含电力。下季自动续租，可在结算前换机或退租。',
                'Rent covers the entire quarter, including power. It renews each turn until you switch or release the cluster.',
              )}
            </Hint>
          ) : (
            <p>
              {tr(
                '相同型号及内存可直接扩容。更换规格会回收旧设备，按本季目录价的 58% 抵扣。集群由单一规格组成。',
                'All nodes use the same GPU and RAM. Add identical nodes to expand. Changing specs trades in your old hardware for 58% of its current list price.',
              )}
            </p>
          )}
          {effects(s).tariff > 1 && (
            <Hint warn>
              {tr(
                '本季供货紧张，设备和云租报价已上调。',
                'Supply is tight. Purchase and rental prices are up.',
              )}
            </Hint>
          )}
          {canServe && !canServe.ok && (
            <Hint warn>
              {tr('新配置将中断线上服务。', 'This will interrupt your live service. ')}
              {canServe.errors[0]}
            </Hint>
          )}
          {forecast.cashEnd < 0 && !lock && (
            <Hint warn>
              {tr(
                '本季现金可能耗尽。请先预留工资与机房费用。',
                'This could exhaust your cash. Leave room for payroll and operations.',
              )}
            </Hint>
          )}
          <div className="bottom stack tight">
            {checked ? (
              <>
                <Hint>
                  {tr('本季已配置', 'Installed ')}
                  {comma(s.fleet.count)}{' '}
                  {tr(
                    '张 GPU。可在结算前撤销本季操作。',
                    ' GPUs this quarter. You can undo the change before settlement.',
                  )}
                </Hint>
                <NextLink onClick={() => open('train')}>{tr('前往模型训练', 'Go to training')}</NextLink>
              </>
            ) : (
              <>
                <Command
                  game={s}
                  testid="buy-fleet"
                  reason={lock}
                  onClick={() => dispatch({ type: 'fleet', fleet })}
                >
                  {label}
                </Command>
                <div className="bar">
                  {s.fleet.count > 0 ? (
                    <button className="inline-link" onClick={() => setRelease(!release)}>
                      {release ? tr('取消释放', 'Keep cluster') : tr('释放全部设备', 'Release all GPUs')}
                    </button>
                  ) : (
                    <Link onClick={() => open('capital')}>{tr('融资方案', 'Funding options')}</Link>
                  )}
                  <Link onClick={() => open('train')}>{tr('模型训练', 'Training')}</Link>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
