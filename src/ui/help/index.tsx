import { canSprint } from '../../game/opening'
import { useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Clapperboard,
  Flag,
  Cable,
  Cpu,
  ShieldCheck,
  FlaskConical,
  ChartNoAxesCombined,
  BookOpen,
  Goal,
  Banknote,
} from 'lucide-react'
import type { PanelProps } from '../contracts'
import { benchmark } from '../../game/world'
import { FINAL_TURN, yuan } from '../../game/format'
import { isEn, tr } from '../../i18n'
import { Hint, Link, Tabs } from '../Elements'

export default function Help({
  game: s,
  open,
  close,
  startLesson,
  replayIntro,
}: PanelProps & { startLesson?: () => void; replayIntro?: () => void }) {
  const [tab, setTab] = useState(0)
  const target = yuan(benchmark(FINAL_TURN, s.expert))
  const shortcuts = isEn()
    ? [
        'Compute',
        'Tech tree',
        'Training',
        'Products',
        'Headquarters',
        'Capital markets',
        'Timeline',
        'Victories',
        'Reports',
      ]
    : [
        '算力中心',
        '科技树',
        '模型训练',
        '产品中心',
        '公司总部',
        '资本市场',
        '行业年表',
        '胜利路线',
        '经营报表',
      ]
  const topics = [
    [
      Cpu,
      'fleet',
      tr('芯片选型', 'Chips'),
      tr(
        '显存不足先分片。TPU 和 Trainium 按组云租。',
        'Shard if memory runs low. Rent TPU and Trainium in slices.',
      ),
    ],
    [
      Cable,
      'center',
      tr('机房与布线', 'Data center'),
      tr(
        '存储跟不上时扩容。转动线路，接通全网获得当季加速。',
        'Expand slow storage. Connect the grid for a one-turn boost.',
      ),
    ],
    [
      FlaskConical,
      'train',
      tr('训练与蒸馏', 'Training'),
      tr(
        '预训练量约为 6 × 激活参数 × 词元。蒸馏自有模型可减小规模。',
        'Pretraining costs ≈ 6 × active parameters × tokens. Distill your own model for a smaller one.',
      ),
    ],
    [
      ShieldCheck,
      'evaluation',
      tr('盲评与审计', 'Evaluation'),
      tr(
        '盲评赚科研点。保留数据授权和审计记录，降低举证负担。',
        'Test releases for RP. Keep licenses and audit records to reduce review work.',
      ),
    ],
    [
      BookOpen,
      'news',
      tr('行业突破', 'Breakthroughs'),
      tr(
        '图谱查原文，技术演进对照本局记录。研发默认按史实开放。',
        'Compare sources with your run in Evolution. Research follows history by default.',
      ),
    ],
    [
      ChartNoAxesCombined,
      'trials',
      tr('技术试点', 'Trials'),
      tr(
        '比较训练、推理和收入。仅能启用一项，条件失效时暂停。',
        'Compare speed and revenue. One trial at a time, paused if requirements lapse.',
      ),
    ],
    [
      Goal,
      'missions',
      tr('行业委托', 'Contracts'),
      tr(
        '第 2 季起可接单。及时验收有奖励，逾期损失 3 点信任。',
        'Pick a contract from turn 2. Meet its deadline for rewards or lose 3 Trust.',
      ),
    ],
    [
      Banknote,
      'capital',
      tr('资金周转', 'Cash flow'),
      tr(
        '季末前补足现金。融资会稀释股份，持仓需主动变现。',
        'Keep cash positive. Funding dilutes your stake. Sell holdings to access the cash.',
      ),
    ],
  ] as const
  return (
    <div className="workspace">
      <Tabs
        label={tr('游戏指南', 'Field guide')}
        value={tab}
        onChange={setTab}
        options={[
          [0, tr('开局', 'Quick start')],
          [1, tr('技术与经营', 'Tech & finance')],
          [2, tr('玩法与快捷键', 'Controls')],
        ]}
      />
      {tab === 0 ? (
        <div className="pad stack">
          <div className="stack tight">
            <div className="eyebrow active">{tr('ERA OF EMERGENCE　/　涌现纪元', 'ERA OF EMERGENCE')}</div>
            <h2>
              {tr(
                '2017 年，一篇论文改变了世界。你有 50 万，和一次改写历史的机会。',
                'In 2017, one paper changed the world. You have ¥500,000 and a chance to rewrite history.',
              )}
            </h2>
            <p>
              {tr(
                '你穿越回 2017 年 6 月 12 日，刚本科毕业，读到《Attention Is All You Need》。家里给了 50 万元创业。你在园区租下一个工位，为自己的 AI 公司买第一批 GPU。',
                'You’re back on June 12, 2017, fresh out of college. You’ve read “Attention Is All You Need.” Your family’s ¥500,000 will cover a desk on campus and your startup’s first GPUs.',
              )}
            </p>
          </div>
          {replayIntro && (
            <div className="btn-row">
              {startLesson && (
                <button className="btn primary" data-testid="start-lesson" onClick={startLesson}>
                  <Flag size={16} />
                  {tr('新手章节', 'Play tutorial')}
                </button>
              )}
              <button className="btn secondary" data-testid="replay-intro" onClick={replayIntro}>
                <Clapperboard size={16} />
                {tr('重温序章', 'Replay prologue')}
              </button>
            </div>
          )}
          <div className="stack tight">
            {canSprint(s) && (
              <button className="btn primary" onClick={() => open('launch')}>
                {tr('选一条路线，首季试发', 'Choose a launch plan')} <ArrowRight size={16} />
              </button>
            )}
            <h3>{tr('手动开局', 'Manual start')}</h3>
            <button className="decision-option" onClick={() => open('fleet')}>
              <div>
                <strong>{tr('01　配置算力', '01　Set up your cluster')}</strong>
                <p>
                  {tr(
                    '购入 4 张 GTX 1080 Ti，每卡配 32 GB 主机内存，预留工资、电费和语料预算。',
                    'Buy 4 GTX 1080 Ti cards with 32 GB of host RAM per GPU. Set aside cash for payroll, power and training data.',
                  )}
                </p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button className="decision-option" onClick={() => open('research')}>
              <div>
                <strong>
                  {s.historical
                    ? tr('02　研究子词词表', '02　Research subword vocabulary')
                    : tr('02　研究自回归预训练', '02　Research autoregressive pretraining')}
                </strong>
                <p>
                  {s.historical
                    ? tr(
                        '投入 8 个科研点学习 BPE 分词，降低训练数据成本。先研究再训练，技术在立项时锁定。',
                        'Spend 8 RP on BPE tokenization to cut data costs. Research before training, since the run locks in your technology at kickoff.',
                      )
                    : tr(
                        '花掉最初的 15 科研点，让下一个 Dense 模型获得能力加成。训练启动后，架构不再变化。',
                        'Spend your first 15 research points (RP) to improve your next Dense model. Its architecture is fixed once training starts.',
                      )}
                </p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button className="decision-option" onClick={() => open('train')}>
              <div>
                <strong>{tr('03　训练与试发', '03　Train and launch a pilot')}</strong>
                <p>
                  {tr(
                    '用 80M 验证配方开始训练。选择「本季试发」，比较渠道和预计用户，发布后再结束回合。',
                    'Start the 80M pilot. Select Launch this quarter, compare reach across channels, then launch and end your turn.',
                  )}
                </p>
              </div>
              <ChevronRight size={17} />
            </button>
          </div>
          <p>
            {tr(
              `从第一张显卡，到通用人工智能。39 个季度后，估值超过 ${target}，或走通科技、生态、商业中的任意路线。每季末现金必须非负。`,
              `From your first GPU to artificial general intelligence. Finish turn 39 with a valuation above ${target} or a completed Science, Ecosystem or Business track. End every quarter with cash at or above zero.`,
            )}
          </p>
          <div className="btn-row">
            <Link onClick={() => open('race')}>{tr('全部胜利条件', 'All victory conditions')}</Link>
            <button className="btn primary" onClick={close}>
              {tr('返回园区', 'Back to campus')} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      ) : tab === 1 ? (
        <div className="pad stack">
          <div className="guide-topics">
            {topics.map(([Symbol, panel, name, desc]) => (
              <button className="decision-option" key={panel} onClick={() => open(panel)}>
                <strong>
                  <Symbol size={17} />
                  {name}
                  <ChevronRight size={15} />
                </strong>
                <p>{desc}</p>
              </button>
            ))}
          </div>
          <Hint>
            {tr(
              '价格、能力和诉讼结果均为游戏模拟。年表可查史实出处。',
              'Prices, scores and case outcomes are simulated. Historical sources are in the timeline.',
            )}
          </Hint>
        </div>
      ) : (
        <div className="pad stack">
          <h3>{tr('每季 3 个行动点', '3 actions per quarter')}</h3>
          <p>
            {tr(
              '硬件、扩建、研究、训练、发布和启用试点各用 1 点。布线、调配额、盲评和接单免费。',
              'Hardware, upgrades, research, training, deployment and starting a trial cost 1 AP each. Routing, quotas, tests and contracts use no AP.',
            )}
          </p>
          <p>
            {tr(
              '完成本时代 4 项目标，下个时代每季多 1 点。新时代可选方针。',
              'Complete all 4 goals to gain 1 AP per quarter in the next age. Choose a policy at each transition.',
            )}
          </p>
          <hr />
          <h3>{tr('园区快捷键', 'Campus shortcuts')}</h3>
          <p>
            {tr(
              '自由经营时，点楼上的圆形标记预览详情，确认采购或研究才会扣费。切到行业冲击，沿虚线查看受影响的业务。点快讯可查阅原事件。地图动画和快讯可分别暂停，季度由你手动推进。',
              'Outside the tutorial, select a marker to preview costs before buying or researching. Follow the dotted lines on the Impacts layer to affected districts or open a headline for the full event. Map animations and headlines pause separately. Only you can advance the quarter.',
            )}
          </p>
          <div className="shortcut-grid">
            {[
              ...shortcuts.map((name, i) => [String(i + 1), name]),
              ['0', tr('数据中心', 'Data center')],
              ['V', tr('运营图', 'Operations')],
              ['B', tr('技术试点', 'Trials')],
              ['E', tr('模型评测', 'Evaluation')],
              ['M', tr('行业委托', 'Contracts')],
              ['F', tr('全屏', 'Fullscreen')],
              ['L', tr('切换图层', 'Map layers')],
              ['Enter', tr('结算', 'Settle')],
              ['Esc', tr('返回', 'Back')],
              ['?', tr('指南', 'Guide')],
            ].map(([key, name]) => (
              <span key={key}>
                <kbd>{key}</kbd> {name}
              </span>
            ))}
          </div>
          <p>
            {tr(
              '拖动地图，双指或滚轮缩放。双击空地复位。每步自动保存，只能撤销本季操作。换设备前请导出存档。',
              'Drag to pan. Pinch or scroll to zoom. Double-click blank space to reset. Actions autosave locally. Undo works within a quarter. Export before switching devices.',
            )}
          </p>
          <Link onClick={() => open('settings')}>{tr('设置与存档', 'Settings & saves')}</Link>
        </div>
      )}
    </div>
  )
}
