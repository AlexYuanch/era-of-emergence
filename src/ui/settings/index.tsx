import { tr } from '../../i18n'
import { useRef, useState } from 'react'
import { Download, FolderInput, Plus, Save, Upload } from 'lucide-react'
import type { MetaProps } from '../App'
import { exportRun, loadText, newSession, persist, recover, type Session, type Slot } from '../../game/save'
import { defaultCompany } from '../../game/engine'
import { safeTitle, when, yuan } from '../../game/format'
import { benchmark } from '../../game/world'
import { Hint, Link, Segmented, Tabs } from '../Elements'
import { toggleFullscreen } from '../Map'

function summary(slot: Slot): Session | null | 'bad' {
  try {
    return recover(slot)
  } catch {
    return 'bad'
  }
}
export default function Settings({
  game: s,
  session,
  restore,
  open,
  dispatch,
  changeLanguage,
  saveFailed,
}: MetaProps) {
  const [tab, setTab] = useState(0)
  const [pending, setPending] = useState<Session | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [notice, setNotice] = useState('')
  const [name, setName] = useState(s.name)
  const [next, setNext] = useState(defaultCompany())
  const [calendar, setCalendar] = useState(s.historical ? 0 : 1)
  const [expert, setExpert] = useState(s.expert ? 1 : 0)
  const [seed, setSeed] = useState(String(s.seed))
  const file = useRef<HTMLInputElement>(null)
  const [slots, setSlots] = useState(() => readSlots())
  function readSlots() {
    return (['1', '2', '3', 'previous'] as Slot[]).map(id => ({ id, saved: summary(id) }))
  }
  function save(id: Slot) {
    try {
      persist(session.trace, id)
      setSlots(readSlots())
      setNotice(tr('已保存到存档 ', 'Saved in slot ') + id + tr('。', '.'))
    } catch {
      setNotice(tr('浏览器存储空间不足，请改用导出文件。', 'Browser storage is full. Export a file instead.'))
    }
    setSlot(null)
  }
  function stage(t: Session) {
    setPending(t)
    setSlot(null)
    setNotice('')
  }
  async function selectFile(f: File | undefined) {
    if (!f) return
    try {
      if (f.size > 1_000_000)
        throw new Error(
          tr(
            '文件超过 1 MB，请选择游戏导出的 JSON。',
            'File exceeds 1 MB. Select a JSON file exported by the game.',
          ),
        )
      stage(loadText(await f.text()))
    } catch (e) {
      setNotice(e instanceof Error ? e.message : tr('存档无法读取', 'Cannot read this save'))
    } finally {
      if (file.current) file.current.value = ''
    }
  }
  function launch() {
    if (!seed.match(/^\d{1,10}$/) || Number(seed) > 4294967295) {
      setNotice(
        tr('请输入 0 至 4294967295 之间的整数种子。', 'Enter a whole number between 0 and 4294967295.'),
      )
      return
    }
    stage(newSession(safeTitle(next, 10) || defaultCompany(), Number(seed), expert === 1, calendar === 0))
  }
  return (
    <div className="workspace">
      <Tabs
        label={tr('设置类型', 'Settings categories')}
        value={tab}
        onChange={v => {
          setTab(v)
          setNotice('')
          setSlot(null)
          setPending(null)
        }}
        options={[
          [0, tr('存档管理', 'Saves')],
          [1, tr('新游戏', 'New game')],
          [2, tr('偏好设置', 'Preferences')],
        ]}
      />
      <div className="pad stack">
        {notice && <Hint>{notice}</Hint>}
        {pending ? (
          <div className="stack">
            <h2>
              {tr('切换到', 'Load ')}
              {pending.game.name}
              {tr('？', '?')}
            </h2>
            <p>
              {when(pending.game.turn)} ·{' '}
              {pending.game.historical ? tr('史实研发', 'Historical') : tr('超前研发', 'Pioneer')} ·{' '}
              {pending.game.expert ? tr('市场挑战', 'Market challenge') : tr('标准模式', 'Standard')} ·{' '}
              {yuan(pending.game.cash)} {tr('现金', 'Cash')}
            </p>
            {saveFailed ? (
              <Hint warn>
                {tr(
                  '本地存储不可用。请先取消并导出当前存档，切换对局可能覆盖进度。',
                  'Storage is unavailable. Cancel and export the current game first or you may lose progress.',
                )}
              </Hint>
            ) : (
              <Hint>
                {tr(
                  '当前进度将保存在“上次对局”，覆盖原备份。需要长期保留的进度，请另存到手动存档或导出文件。',
                  'The current game will replace the Previous game backup. Use a manual slot or export to keep a permanent copy.',
                )}
              </Hint>
            )}
            <div className="btn-row end">
              <button className="btn secondary" onClick={() => setPending(null)}>
                {tr('取消', 'Cancel')}
              </button>
              <button className="btn primary" data-testid="confirm-load" onClick={() => restore(pending)}>
                {tr('确认切换', 'Confirm')}
              </button>
            </div>
          </div>
        ) : tab === 0 ? (
          <>
            <div className="bar wrap">
              <h3>
                {tr('当前对局 ·', 'Current game · ')}
                {when(s.turn)}
              </h3>
              <span className="tag">
                {s.historical ? tr('史实研发', 'Historical') : tr('超前研发', 'Pioneer')} ·{' '}
                {s.expert ? tr('市场挑战', 'Market challenge') : tr('标准模式', 'Standard')}　
                {tr('种子', 'Seed ')}
                {s.seed}
              </span>
            </div>
            {saveFailed ? (
              <Hint warn>
                {tr(
                  '浏览器未保存最近的操作。请在离开或切换对局前导出 JSON 文件。',
                  'Recent actions could not be saved. Export JSON before leaving or switching games.',
                )}
              </Hint>
            ) : (
              <p>
                {tr(
                  '每次操作都会自动保存。手动存档只保留在当前浏览器，清理网站数据前请导出进度。',
                  'Every action saves automatically in this browser. Export your game before clearing site data.',
                )}
              </p>
            )}
            <div>
              {slots.map(({ id, saved }) => (
                <div key={id} className="save-row">
                  <div>
                    <h4>{id === 'previous' ? tr('上次对局', 'Previous game') : tr('存档 ', 'Slot ') + id}</h4>
                    <p className="dim">
                      {saved === 'bad'
                        ? tr('记录不兼容', 'Incompatible save')
                        : saved
                          ? saved.game.name + ' · ' + when(saved.game.turn) + ' · ' + yuan(saved.game.cash)
                          : tr('暂无记录', 'Empty')}
                    </p>
                  </div>
                  <div className="row-left">
                    {id !== 'previous' && (
                      <button
                        className="btn minor"
                        onClick={() => (saved && slot !== id ? setSlot(id) : save(id))}
                      >
                        <Save size={14} />
                        {slot === id ? tr('确认覆盖', 'Overwrite') : tr('保存', 'Save')}
                      </button>
                    )}
                    {slot === id ? (
                      <button className="btn minor" onClick={() => setSlot(null)}>
                        {tr('取消', 'Cancel')}
                      </button>
                    ) : (
                      <button
                        className="btn minor"
                        disabled={!saved || saved === 'bad'}
                        onClick={() => saved && saved !== 'bad' && stage(saved)}
                      >
                        <FolderInput size={14} />
                        {tr('载入', 'Load')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="btn-row">
              <button className="btn secondary" onClick={() => exportRun(session)} data-testid="export">
                <Download size={15} />
                {tr('导出 JSON', 'Export JSON')}
              </button>
              <button className="btn secondary" onClick={() => file.current?.click()}>
                <Upload size={15} />
                {tr('导入存档', 'Import save')}
              </button>
              <input
                hidden
                ref={file}
                type="file"
                accept="application/json,.json"
                onChange={e => selectFile(e.target.files?.[0])}
              />
            </div>
          </>
        ) : tab === 1 ? (
          <>
            <h2>
              {tr(
                '从第一张显卡，到通用人工智能。',
                'From your first GPU to artificial general intelligence.',
              )}
            </h2>
            <p>
              {tr(
                '2017 年，一篇论文改变了世界。你有 50 万，和一次改写历史的机会。',
                'In 2017, one paper changed the world. You have ¥500,000 and a chance to rewrite history.',
              )}
            </p>
            <label className="field">
              <span>{tr('公司名称', 'Company name')}</span>
              <input
                value={next}
                maxLength={10}
                onChange={e => setNext(e.target.value)}
                placeholder={defaultCompany()}
              />
            </label>
            <Segmented
              value={expert}
              label={tr('挑战模式', 'Difficulty')}
              options={[
                [0, tr('标准模式', 'Standard')],
                [1, tr('市场挑战', 'Market challenge')],
              ]}
              onChange={setExpert}
            />
            <p>
              {tr('终局估值目标超过', 'Finish above ')}
              {yuan(benchmark(38, !!expert))}
              {tr('。', '. ')}
              {expert
                ? tr(
                    '采用最新市场快照和融资报道。员工更贵，科研积累放缓，市场能力门槛更高。',
                    'Uses the market snapshot and funding reports. Salaries rise, research slows and the market expects stronger models.',
                  )
                : tr(
                    '采用公开融资和 IPO 发行价。适合第一次体验。',
                    'Uses public funding rounds and IPO pricing. Recommended for your first game.',
                  )}{' '}
              {tr('两种模式都可达成独立工程胜利。', 'Project victories are available in both modes.')}
            </p>
            <Segmented
              value={calendar}
              label={tr('研发时间线', 'Research timeline')}
              options={[
                [0, tr('史实研发', 'Historical')],
                [1, tr('超前研发', 'Pioneer')],
              ]}
              onChange={setCalendar}
            />
            <p>
              {calendar === 0
                ? tr('技术按参考季度解锁。', 'Research unlocks in the reference quarter.')
                : tr(
                    '允许提前 8 季研发，每季 +15% 科研点。',
                    'Research up to 8 quarters early for +15% RP per quarter.',
                  )}
            </p>
            <div className="row">
              <label className="field">
                <span>{tr('随机种子', 'Seed')}</span>
                <input
                  value={seed}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={e => setSeed(e.target.value)}
                />
              </label>
              <button
                className="btn secondary seed"
                onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}
              >
                {tr('随机生成', 'Randomize')}
              </button>
            </div>
            <p className="dim">
              {tr(
                '同一个种子的市场波动和经营事件保持一致，公开历史时间不随种子变化。',
                'The same seed reproduces market fluctuations and business events. Publication dates stay fixed.',
              )}
            </p>
            <button className="btn primary" onClick={launch}>
              <Plus size={16} />
              {tr('创建新游戏', 'Start new game')}
            </button>
          </>
        ) : (
          <>
            <button className="btn secondary" data-testid="preferences-language" onClick={changeLanguage}>
              {tr('切换语言 · English', 'Language · 中文')}
            </button>
            <h3>{tr('当前公司', 'Current company')}</h3>
            <div className="row">
              <label className="field">
                <input
                  value={name}
                  aria-label={tr('公司名称', 'Company name')}
                  maxLength={10}
                  onChange={e => setName(e.target.value)}
                />
              </label>
              <button
                disabled={s.status !== 'playing' || !name.trim() || s.name === name}
                className="btn secondary"
                onClick={() => dispatch({ type: 'rename', name })}
              >
                {tr('更名', 'Rename')}
              </button>
            </div>
            {document.fullscreenEnabled && (
              <button className="btn secondary" onClick={toggleFullscreen}>
                {tr('切换全屏 · F', 'Toggle full screen · F')}
              </button>
            )}
            <p>
              {tr(
                '在主界面右上角可以开关音效。游戏遵循设备的减少动态效果设置，不收集操作数据。',
                'Toggle sound at the top right of the map. The game honors reduced motion and collects no gameplay analytics.',
              )}
            </p>
            <hr />
            <p>
              {tr('《涌现纪元》 Era of Emergence · v1.0', 'Era of Emergence · v1.0')}
              <br />
              {tr(
                '经营模拟只用于游戏。行业年表使用厂商化名，保留独立原始出处。模型能力与财务预测均为模拟值。',
                'The timeline uses aliases and links to its sources. Capability scores and financial projections are simulated for gameplay.',
              )}
            </p>
            <Link onClick={() => open('help')}>{tr('操作指南', 'Field guide')}</Link>
          </>
        )}
      </div>
    </div>
  )
}
