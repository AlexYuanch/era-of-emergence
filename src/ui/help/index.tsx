import { useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { PanelProps } from '../contracts'
import { benchmark } from '../../game/world'
import { FINAL_TURN, yuan } from '../../game/format'
import { isEn, tr } from '../../i18n'
import { Hint, Link, Tabs } from '../Elements'

export default function Help({ game: s, open, close }: PanelProps) {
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
          <div className="stack tight">
            <h3>{tr('第一季可以这样走', 'Your first quarter')}</h3>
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
                <strong>{tr('02　研究自回归预训练', '02　Research autoregressive pretraining')}</strong>
                <p>
                  {tr(
                    '花掉最初的 15 科研点，让下一个 Dense 模型获得能力加成。训练启动后，架构不再变化。',
                    'Spend your first 15 research points (RP) to improve your next Dense model. Its architecture is fixed once training starts.',
                  )}
                </p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button className="decision-option" onClick={() => open('train')}>
              <div>
                <strong>{tr('03　训练并结束回合', '03　Train a model and end your turn')}</strong>
                <p>
                  {tr(
                    '使用 80M 验证配方，检查显存与工期。下一季选择发布方式，留意客户反馈和竞品。',
                    'Check VRAM and training time for the 80M pilot. Next quarter, pick a launch channel and watch for feedback and rival releases.',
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
          <h3>{tr('如何读训练面板', 'Reading the Training panel')}</h3>
          <p>
            {tr(
              '每张卡都有自己的显存、峰值算力和带宽。主机内存处理语料预取和训练状态。数据并行会复制模型，单卡装不下时应换用模型分片或 ZeRO。训练量近似 6ND，N 为激活参数，D 为训练词元，1 B = 10 亿。',
              'Check VRAM, peak compute and bandwidth per GPU. Host RAM holds prefetched data and training state. Data parallelism copies the model to each GPU. If it won’t fit, try model sharding or ZeRO. Training takes roughly 6ND FLOPs, where N is the active parameter count and D is the number of training tokens. 1B means one billion.',
            )}
          </p>
          <p>
            {tr(
              'Encoder 适合检索和分类，Dense 适合通用生成，MoE 可以扩大总参数，但所有专家的权重都要存储。长上下文会增加训练时的注意力开销，也会挤压在线推理的 KV 缓存。',
              'Use Encoder for retrieval and classification, or Dense for general text generation. MoE lets you scale up, but you still need memory for every expert’s weights. Longer contexts increase attention costs during training and use more KV cache during inference.',
            )}
          </p>
          <h3>{tr('技术何时生效', 'When upgrades take effect')}</h3>
          <p>
            {tr(
              '科技树有四条分支。触发启发后，研究消耗减少 40%。架构在预训练开始时定型，想用 GQA 或 MLA 要先研究。后训练可为已有模型追加对齐或推理方法，保留原架构。INT8 权重量化和分页式 KV 管理也能直接用于已有模型。',
              'The Tech tree has four branches. A research boost cuts the RP cost by 40%. Unlock GQA or MLA before pretraining starts. Post-training can add alignment or reasoning methods while keeping the original architecture. INT8 weight quantization and paged KV caching work without retraining.',
            )}
          </p>
          <p>
            {tr(
              '训练与在线推理共用一个集群。训练剩余的时间用于服务，需求超过吞吐就会流失用户。每季度结束时，只计算已上线版本的收入，刚完成的模型要在下一季度手动发布。',
              'Training and inference share a cluster. Training gets priority, so you’ll lose users if the remaining capacity can’t meet demand. Only the live model earns revenue at quarter end. Launch new models in Products the following quarter.',
            )}
          </p>
          <hr />
          <h3>{tr('资金从哪里来', 'Cash flow and valuation')}</h3>
          <p>
            {tr(
              '采购、语料与工程在操作时付款。工资、电费、云租、交付和利息在季末统一结算。股权融资会稀释持股，上市需要持续的收入和毛利。银行授信和证券市值不会自动补足现金缺口。',
              'Pay for hardware, data and projects up front. Payroll, power, cloud rentals, delivery costs and interest come due at quarter end. Raising equity dilutes your stake. An IPO requires steady revenue and healthy gross margins. Credit lines and stock holdings won’t cover a cash shortfall automatically.',
            )}
          </p>
          <p>
            {tr(
              '估值以最近一季营收年化，结合能力、信任、增速和毛利计算收入倍数，再计入净资产及技术与用户溢价。证券市场按种子生成三只股票的模拟行情，只允许用部分净流动资金交易。',
              'Valuation starts with last quarter’s annualized revenue. Capability, Trust, growth and gross margin help set the revenue multiple. Net assets, technology and users add value. Your game seed determines prices for three simulated stocks. You can invest only part of your net liquid assets.',
            )}
          </p>
          <Hint>
            {tr(
              '模型分数、销量、融资与各种冲击均为游戏数值。公开日期与技术来源可在行业年表核对。游戏没有真实交易功能。',
              'Model scores, sales, financing and market shocks are simulated. Check the Timeline for release dates and technical sources. All trades are fictional.',
            )}
          </Hint>
        </div>
      ) : (
        <div className="pad stack">
          <h3>{tr('时间与行动点', 'Turns and action points')}</h3>
          <p>
            {tr(
              '每回合为一个季度，通常有 3 个行动点。调整硬件或团队、研究、启动预训练或后训练、发布、股权融资、建设工程、推广或审计各需 1 点。股票买卖、借还款、调整重心和训练配额不消耗行动点。季度切换后点数重置。',
              'Each turn lasts one quarter. Your action points (AP) reset each turn, usually to 3. Spend 1 AP to change hardware or staffing, research a technology, start pretraining or post-training, launch a model, raise equity, start a project, run a campaign or order an audit. Trading, borrowing, repaying loans and adjusting team focus or training allocation cost no AP.',
            )}
          </p>
          <p>
            {tr(
              '每个时代有 4 项目标。全部完成可在下一时代每季获得额外 1 个行动点。进入新时代时可选择一项持续到时代结束的方针。胜利工程开工后选址锁定，首阶段完工后获得地块加成。',
              'Complete all 4 goals in an age to earn 1 extra AP each quarter of the next age. Choose a policy for each new age. Starting a victory project locks in its site. The site bonus starts when you finish the first stage.',
            )}
          </p>
          <hr />
          <h3>{tr('操作与存档', 'Controls and saves')}</h3>
          <p>
            {tr(
              '拖动地图，双指、滚轮或右下角的加减号缩放。双击空地或点定位按钮复位。点击园区建筑、底部入口或按数字 1 到 9 打开面板，Esc 关闭。',
              'Drag to pan. Pinch, scroll or use + and − to zoom. Double-click empty space or use Reset map to recenter. Click a building or the bottom bar, or press 1–9 to open a panel. Press Esc to close it.',
            )}
          </p>
          <div className="shortcut-grid">
            {shortcuts.map((name, i) => (
              <span key={name}>
                <kbd>{i + 1}</kbd> {name}
              </span>
            ))}
          </div>
          <p>
            {tr(
              'Enter 查看待决事项或季度结算，F 切换全屏，? 打开指南。撤销只回退本季操作。每步自动保存在当前浏览器，换设备前请导出存档。',
              'Press Enter to review pending decisions or end-of-quarter figures, F for fullscreen and ? for this guide. Undo only works within the current quarter. Each action autosaves in this browser. Export your save before switching devices.',
            )}
          </p>
          <Link onClick={() => open('settings')}>{tr('设置与存档', 'Settings & saves')}</Link>
        </div>
      )}
    </div>
  )
}
