import { tr } from '../../i18n'
import { useState, useRef, useLayoutEffect } from 'react'
import { Cpu, Server, LockKeyhole, ChevronRight } from 'lucide-react'
import { ACCELERATORS, serve, deviceLock, familyOf, type Family, type GPU } from '../../lab'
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
import { powerKW, storageGB } from '../../game/facility'
import { history } from '../../history'
import { Source } from '../Elements'
import './fleet.css'
import type { PanelProps } from '../contracts'

export default function FleetPanel({ game: s, dispatch, open, section }: PanelProps) {
  const link = ACCELERATORS.find(d => section === 'chip:' + d.id && d.turn <= s.turn)
  const [gpu, setGpu] = useState(link?.id ?? s.fleet.gpu)
  const [count, setCount] = useState(() => {
    const n = s.fleet.count || 4
    return link?.slice && n % link.slice ? link.slice : n
  })
  const [ram, setRam] = useState(s.fleet.ram)
  const [mode, setMode] = useState<'own' | 'cloud'>(s.fleet.cloud ? 'cloud' : 'own')
  const [release, setRelease] = useState(false)
  const catalog = useRef<HTMLDivElement>(null)
  const item = ACCELERATORS.find(g => g.id === gpu)!
  const cloud = mode === 'cloud' || !!item.cloudOnly
  const invalid = !Number.isSafeInteger(count) || count < 1 || count > maxCards
  const fleet = { gpu, count: release || invalid ? 0 : count, ram, cloud }
  const noQuote = !release && (invalid || !!deviceLock(item, fleet.count, cloud))
  useLayoutEffect(() => {
    const list = catalog.current
    const active = list?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!list || !active) return
    const rect = list.getBoundingClientRect()
    const row = active.getBoundingClientRect()
    const head = list.firstElementChild?.clientHeight ?? 0
    if (row.top < rect.top + head || row.bottom > rect.bottom)
      list.scrollTop += row.top - rect.top - (rect.height - row.height - head) / 2
  }, [gpu, cloud])
  const old = ACCELERATORS.find(g => g.id === s.fleet.gpu)!
  const family = familyOf(item)
  const pool = ACCELERATORS.filter(g => g.turn <= s.turn).sort((a, b) => b.turn - a.turn)
  const selectChip = (g: GPU) => {
    setGpu(g.id)
    setRelease(false)
    if (g.slice && (!count || count % g.slice !== 0)) setCount(g.slice)
  }
  const launch = history.find(e => e.id === item.milestone)
  const q = unitPrice(s, fleet)
  const price = exchange(s, fleet)
  const after = { ...s, cash: s.cash - price.cost, fleet }
  const checked = s.flags.includes('fleet')
  const same =
    s.fleet.gpu === gpu && s.fleet.count === fleet.count && s.fleet.ram === ram && s.fleet.cloud === cloud
  const prepared = trainingStatus(s, fleet)
  const active = liveModel(s)
  const canServe = active && serve(labOf(s, fleet), active)
  const forecast = outlook(noQuote ? s : after)
  const lock =
    deviceLock(item, fleet.count, cloud) ||
    (invalid && !release
      ? tr('请输入 1 到 ', 'Enter an integer from 1 to ') + comma(maxCards) + tr(' 之间的整数', '')
      : same
        ? tr('已在使用这个配置', 'Already using this configuration')
        : prepared && !prepared.e.ok
          ? prepared.e.errors[0]
          : after.cash < price.rental
            ? tr('至少还需 ', 'Short by ') +
              yuan(price.rental - after.cash) +
              tr('，可减少卡数或融资', '. Use fewer chips or raise capital.')
            : '')
  const next = ACCELERATORS.find(g => g.turn > s.turn && familyOf(g) === family)
  const label = release
    ? tr('确认释放集群', 'Release cluster')
    : !s.fleet.count
      ? cloud
        ? tr('确认云租', 'Rent cluster')
        : tr('确认采购', 'Buy chips')
      : tr('确认调整', 'Apply changes')
  const available = pool.filter(g => familyOf(g) === family && (cloud || !g.cloudOnly))
  return (
    <div className="workspace">
      <div className="spread">
        <section className="stack">
          <h3>
            {tr('配置集群', 'Configure cluster')}
            <Link onClick={() => open('center')}>{tr('数据中心', 'Data center')}</Link>
          </h3>
          <div className="chip-pickers" role="group" aria-label={tr('芯片平台', 'Chip family')}>
            {(['GPU', 'TPU', 'NPU', 'Trn'] as Family[]).map(kind => {
              const list = pool.filter(g => familyOf(g) === kind)
              const nextChip = ACCELERATORS.find(g => familyOf(g) === kind)
              return (
                <button
                  key={kind}
                  data-family={kind}
                  aria-pressed={family === kind}
                  disabled={!list.length}
                  onClick={() => {
                    if (family !== kind)
                      selectChip((mode === 'own' && list.find(g => !g.cloudOnly)) || list[0])
                  }}
                >
                  <Cpu size={18} />
                  <strong>{kind}</strong>
                  <small>
                    {list.length || (
                      <>
                        <LockKeyhole size={11} />
                        {when(nextChip!.turn)}
                      </>
                    )}
                  </small>
                </button>
              )
            })}
          </div>
          <Segmented
            label={tr('设备来源', 'Hardware source')}
            value={cloud ? 'cloud' : 'own'}
            onChange={v => {
              if (v === 'own' && item.cloudOnly)
                selectChip(pool.find(g => familyOf(g) === family && !g.cloudOnly)!)
              setMode(v)
              setRelease(false)
            }}
            options={
              family === 'TPU' || family === 'Trn'
                ? [['cloud', tr('仅按组云租', 'Cloud rental only')]]
                : [
                    ['own', tr('购入芯片', 'Buy chips')],
                    ['cloud', tr('按季云租', 'Rent quarterly')],
                  ]
            }
          />
          <div ref={catalog} className="gpu-catalog">
            <div className="gpu-row">
              <span>{tr('型号', 'Chip')}</span>
              <span>{tr('显存', 'Memory')}</span>
              <span>TFLOPS</span>
              <span>{cloud ? tr('季租 / 颗', 'Rent / chip') : tr('单价 / 颗', 'Price / chip')}</span>
            </div>
            {available.map(g => {
              const itemPrice = unitPrice(s, { gpu: g.id, ram, count: 1, cloud })
              return (
                <button
                  className="gpu-row"
                  aria-pressed={gpu === g.id}
                  key={g.id}
                  data-chip={g.id}
                  onClick={() => selectChip(g)}
                >
                  <b>
                    {g.name}{' '}
                    {g.turn === s.turn && s.turn > 0 && <em className="chip-new">{tr('新', 'New')}</em>}
                  </b>
                  <span>{g.vram} GB</span>
                  <span>{comma(g.tf)}</span>
                  <span>{exactYuan(cloud ? itemPrice.rental : itemPrice.purchase)}</span>
                </button>
              )
            })}
          </div>
          <div className="bar wrap chip-note">
            <span>
              {item.name} · {when(item.turn)}
              {item.slice && item.slice > 1 ? tr(' · 每组 ', ' · Group of ') + item.slice : ''}
            </span>
            {launch ? (
              <Source url={launch.url}>{tr('历史节点', 'History')}</Source>
            ) : (
              next && (
                <span>
                  {tr('下一代 ', 'Next ')}
                  {when(next.turn)}
                </span>
              )
            )}
          </div>
          <div className="grid2">
            <NumberBox
              label={family + tr(' 数量', ' count')}
              testid="fleet-count"
              unit={tr('颗', 'chips')}
              value={count}
              min={1}
              max={maxCards}
              onChange={v => {
                setCount(v)
                setRelease(false)
              }}
            />
            <Pick
              label={tr('每颗主机内存', 'RAM / chip')}
              value={ram}
              onChange={v => {
                setRam(v)
                setRelease(false)
              }}
              options={ramOptions.map(x => [x, x + ' GB'])}
            />
          </div>
          <div className="row-left">
            {(s.turn < 10 ? [1, 4, 8, 16, 32, 64] : [8, 16, 64, 256, 1024, 4096, 16384, 65536])
              .filter(n => n % (item.slice ?? 1) === 0)
              .map(x => (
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
          <p className="dim">
            {family === 'TPU'
              ? tr(
                  '云端芯片按组租用，稠密训练有加成，专家路由有额外开销。',
                  'Cloud slices favor dense training. Expert routing adds overhead.',
                )
              : family === 'Trn'
                ? tr(
                    'Trainium 按 16 颗一组云租。第二代起可用 FP8 加速。',
                    'Rent Trainium in simulated groups of 16. FP8 acceleration starts with Trainium2.',
                  )
                : family === 'NPU'
                  ? tr(
                      '本地供应不受本季进口溢价影响，研发梯度通信重叠可改善适配效率。',
                      'Local supply bypasses the simulated import premium. Overlap gradients for faster training.',
                    )
                  : tr(
                      '显存放模型，内存负责供数。每季可调整一次。',
                      'Device memory holds the model. Host RAM feeds it. One change per quarter.',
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
              sub={release ? tr('不保留设备', 'No chips kept') : item.name}
            >
              {noQuote ? '—' : short(fleet.count * item.tf)} <small>TFLOPS</small>
            </KeyStat>
            <KeyStat label={tr('总显存', 'Total VRAM')} sub={tr('分片前的物理总量', 'Across all devices')}>
              {noQuote ? '—' : short(fleet.count * item.vram)} <small>GB</small>
            </KeyStat>
          </div>
          <hr />
          <div>
            <Line label={tr('现有集群', 'Current cluster')}>
              {s.fleet.count ? comma(s.fleet.count) + ' × ' + old.name : tr('暂无设备', 'Empty')}
            </Line>
            {!noQuote && price.reuse > 0 && (
              <Line label={tr('保留设备', 'Reused chips')}>
                {comma(price.reuse)} {tr('颗', 'chips')}
              </Line>
            )}
            <Line label={tr('新购支出', 'Purchases')}>{noQuote ? '—' : yuan(price.pay)}</Line>
            {!noQuote && price.migration > 0 && (
              <Line label={tr('跨平台适配', 'Platform migration')}>{yuan(price.migration)}</Line>
            )}
            <Line label={tr('回收抵扣', 'Trade-in credit')}>{noQuote ? '—' : yuan(price.refund)}</Line>
            <Line
              label={
                cloud
                  ? tr('每季固定云租', 'Quarterly rent')
                  : tr('每季电费 · 空闲至满载', 'Power · idle to peak')
              }
            >
              {noQuote ? '—' : cloud ? yuan(q.rental) : yuan(q.idlePower) + ' – ' + yuan(q.fullPower)}
            </Line>
            <Line
              label={
                !noQuote && price.cost < 0 ? tr('即时到账', 'Cash received now') : tr('即时付款', 'Due now')
              }
              tone="total"
            >
              {noQuote ? '—' : exactYuan(Math.abs(price.cost))}
            </Line>
            <Line
              label={tr('季末现金预测', 'Closing cash forecast')}
              tone={!noQuote && forecast.cashEnd < 0 ? 'warn' : ''}
            >
              {noQuote ? '—' : yuan(forecast.cashEnd)}
            </Line>
          </div>
          <button className="center-shortcut" data-testid="go-center" onClick={() => open('center')}>
            <Server size={20} />
            <span>
              <b>{tr('数据中心', 'Data center')}</b>
              <small>
                {storageGB(forecast.facility.gb)} · {powerKW(forecast.facility.kw)}
              </small>
            </span>
            <em>
              {forecast.facility.spill || forecast.facility.remote
                ? tr('超容', 'Overflow')
                : tr('调度挑战', 'Routing')}
            </em>
            <ChevronRight size={15} />
          </button>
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
                '同规格可扩容，换规格按本季目录价的 58% 抵扣。',
                'Matching nodes are reused. Trade-in value is 58% of the current list price.',
              )}
            </p>
          )}
          {effects(s).tariff > 1 && family !== 'NPU' && (
            <Hint warn>
              {tr(
                '本季供货紧张，设备和云租报价已上调。',
                'Supply is tight. Purchase and rental prices are up.',
              )}
            </Hint>
          )}
          {!noQuote && canServe && !canServe.ok && (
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
                  {tr('颗芯片。可在结算前撤销。', ' chips this quarter. Undo before settlement.')}
                </Hint>
                {s.ap >= 2 && !s.tech.length && s.turn === 0 ? (
                  <NextLink onClick={() => open('research')}>
                    {s.historical
                      ? tr('研究 BPE 分词', 'Research BPE')
                      : tr('研究自回归预训练', 'Research autoregression')}
                  </NextLink>
                ) : (
                  <NextLink onClick={() => open('train')}>{tr('前往模型训练', 'Go to training')}</NextLink>
                )}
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
                      {release ? tr('取消释放', 'Keep cluster') : tr('释放全部设备', 'Release cluster')}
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
