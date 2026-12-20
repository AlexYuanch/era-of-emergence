import { tr } from '../../i18n'
import type { ExperimentId } from '../../game/experiments'

type Lesson = { title: string; goal: string; hint: string; knobs?: [string, string, string] }
export function lessons(): Record<ExperimentId, Lesson> {
  return {
    transformer: {
      title: tr('遮住未来', 'Mask the future'),
      goal: tr(
        '点掉偷看后文的连线。每行只能读自己和左侧词元。',
        'Switch off future links. Each row must read itself and all earlier tokens.',
      ),
      hint: tr(
        'T2 只能看 T1 和 T2。保留对角线及其左下方。',
        'T2 can see T1 and T2. Keep the diagonal and the cells below it.',
      ),
    },
    gpipe: {
      title: tr('填满流水线', 'Fill the pipeline'),
      goal: tr('选微批数量，减少四段前向流水线的空转。', 'Split a batch to keep four forward stages busy.'),
      hint: tr(
        '分成 m 批，空转比例为 3 ÷ (m + 3)。批次过多会超过调度预算。',
        'For m splits, idle time is 3 ÷ (m + 3). Too many splits exceed the scheduling budget.',
      ),
      knobs: [tr('微批数', 'Micro-batches'), tr('空转', 'Idle time'), tr('调度次数', 'Dispatches')],
    },
    zero: {
      title: tr('分片节省显存', 'Shard model state'),
      goal: tr(
        '4 张卡平分状态，选刚好能放下的 ZeRO 阶段。',
        'Share state over four chips. Use the lowest ZeRO stage that fits.',
      ),
      hint: tr(
        '逐级切分优化器 12 GB、梯度 2 GB、参数 2 GB。每项切分后每卡只留 ¼。',
        'Shard optimizer (12 GB), gradients (2 GB) and weights (2 GB) in order. Each sharded item shrinks to ¼ per chip.',
      ),
      knobs: [tr('切分阶段', 'Sharding stage'), tr('每卡状态', 'State / chip'), tr('阶段上限', 'Stage cap')],
    },
    dpr: {
      title: tr('检索证据', 'Retrieve evidence'),
      goal: tr(
        '点选与查询向量点积最高的两段材料。',
        'Pick the two passages with the highest dot product with Q.',
      ),
      hint: tr('材料向量为 (x, y)，分数为 2×x + y。', 'For passage (x, y), score it as 2×x + y.'),
    },
    switch: {
      title: tr('分配专家', 'Route tokens'),
      goal: tr('每个词元只选一位得分最高的专家。', 'Send each token to its highest-scoring expert.'),
      hint: tr(
        '每行挑最大的百分比。同一专家可以接收多个词元。',
        'Pick the largest percentage in each row. An expert may take multiple tokens.',
      ),
    },
    'data-dedup': {
      title: tr('清洗训练集', 'Clean the corpus'),
      goal: tr(
        '保留不重复的样本，排除测试集指纹 D。',
        'Keep one copy per fingerprint. Exclude test fingerprint D.',
      ),
      hint: tr(
        '图案相同即重复。A、B、C 各留一份，D 全部剔除。',
        'Matching patterns are duplicates. Keep one each of A, B and C. Exclude all D.',
      ),
    },
    flashattention: {
      title: tr('片上分块', 'Tile attention'),
      goal: tr(
        '处理 16 行注意力。改分块大小，兼顾片上空间与遍历次数。',
        'Process 16 rows. Fit the tile in SRAM and reduce passes.',
      ),
      hint: tr(
        '每行占 4 格。块越大，16 行分成的块越少。',
        'Allow four slots per row. A larger tile covers the 16 rows in fewer passes.',
      ),
      knobs: [tr('每块行数', 'Rows per tile'), tr('片上格数', 'SRAM slots'), tr('分块次数', 'Tiles')],
    },
    speculative: {
      title: tr('验证草稿', 'Verify the draft'),
      goal: tr(
        '贪心解码。按位置点选可连续接受的草稿词元。',
        'Greedy decoding. Select the uninterrupted draft prefix you can accept.',
      ),
      hint: tr(
        '遇到第一个差异就停，此后的草稿要重新验证。',
        'Stop before the first mismatch. Later tokens need fresh verification.',
      ),
    },
    gqa: {
      title: tr('共享键值头', 'Share KV heads'),
      goal: tr(
        '8 个查询头分组共享 KV。选择键值头数。',
        'Group eight query heads. Choose how many KV heads to share.',
      ),
      hint: tr(
        '每个 KV 头占 2 GB。同组的查询头数为 8 ÷ KV 头数。',
        'One KV head takes 2 GB. Divide 8 by the KV head count for queries per group.',
      ),
      knobs: [tr('键值头数', 'KV heads'), tr('缓存', 'Cache'), tr('每组查询头', 'Queries / group')],
    },
    pagedattention: {
      title: tr('分页管理缓存', 'Page the cache'),
      goal: tr(
        '3 个请求各需 3、5、9 格。选页大小，控制尾部浪费。',
        'Requests need 3, 5 and 9 slots. Choose a page size to limit waste.',
      ),
      hint: tr(
        '每个请求单独占页。5 格用 2 格页需 3 页，末页浪费 1 格。',
        'Each request owns its pages. Five slots in pages of two need three pages and waste one slot.',
      ),
      knobs: [tr('每页格数', 'Slots per page'), tr('浪费格数', 'Wasted slots'), tr('总页数', 'Pages')],
    },
    deepseekmath: {
      title: tr('计算组内优势', 'Group advantages'),
      goal: tr(
        '同一道题，保留奖励严格高于组均值的答案。',
        'For one prompt, select all rewards strictly above the group mean.',
      ),
      hint: tr(
        '6 个答案总分 30。等于平均数不算正优势。',
        'The six rewards sum to 30. A reward equal to the mean has zero advantage.',
      ),
    },
    'prompt-cache': {
      title: tr('复用提示前缀', 'Reuse a prefix'),
      goal: tr(
        '从第一块开始，选中可直接复用的相同前缀。',
        'Starting at the first block, select the longest identical prefix.',
      ),
      hint: tr(
        '遇到第一处差异就停止复用，后面相同的内容也要重算。',
        'The first mismatch ends reuse. Even matching blocks after that point must be recomputed.',
      ),
    },
    nsa: {
      title: tr('筛选注意力块', 'Select sparse blocks'),
      goal: tr(
        '局部窗口已保留。按重要性选出另外两个最高分的远端块。',
        'The local window is retained. Select the two highest-scoring distant blocks.',
      ),
      hint: tr(
        '这里演示稀疏选择分支。长上下文中只读最相关的两个远端块。',
        'This illustrates the selection branch. Keep the two most relevant remote blocks.',
      ),
    },
    'common-pile': {
      title: tr('核对语料许可', 'Check permissions'),
      goal: tr('选中所有符合本次收录清单的档案。', 'Select all records on this project’s inclusion list.'),
      hint: tr(
        '只选清单中的三种标记，缺少授权记录的材料留待核查。',
        'Only keep the three listed labels. Set unresolved permissions aside.',
      ),
    },
    'engram-memory': {
      title: tr('查找固定短语', 'Look up phrases'),
      goal: tr(
        '读到序列末尾，查找正好匹配的二元和三元词组。',
        'At the end of the sequence, look up both the matching bigram and trigram.',
      ),
      hint: tr(
        '从最后一个符号向左取 2 个和 3 个。词序必须相同。',
        'Take the last two and last three symbols. Preserve their order.',
      ),
    },
  }
}
