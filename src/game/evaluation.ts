import { tr } from '../i18n'
import type { Game } from './types'

type Pair = [question: string, correct: string, other: string, reason: string]
type Card = {
  topic: 'reason' | 'facts' | 'ethics'
  question: string
  choices: string[]
  answer: number
  reason: string
}
export type Assessment = { turn: number; model: number; answers: string; score: number }

/** A fictional reviewer's worksheet. Answers and rewards are re-derived from the trace.
 * Never use the language setting, the wall clock or the order in which panels were opened. */
export function questions(seed: number, model: number): Card[] {
  let n = (seed ^ Math.imul(model, 0x9e3779b1)) >>> 0
  const roll = (k: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return Math.floor((n / 4294967296) * k)
  }
  const a = 2 + roll(8),
    b = 2 + roll(7),
    c = Math.min(a * b - 1, 2 + roll(5))
  const tiles = ['●', '▲', '■', '◆']
  const first = roll(4)
  const pattern = (i: number) => tiles[(i + first) % 4]
  const reasons: Pair[] = [
    [
      tr(
        '每排 ' + a + ' 台服务器，' + b + ' 排。有 ' + c + ' 台停机。在线几台？',
        b + ' rows of ' + a + ' servers. ' + c + ' offline. How many online?',
      ),
      String(a * b - c),
      String(a * b + c),
      a + ' × ' + b + ' − ' + c + ' = ' + (a * b - c),
    ],
    [
      tr(
        '每组 ' + a + ' 颗，租 ' + (a * b - 1) + ' 颗至少要几组？',
        'Chips come in groups of ' + a + '. How many groups cover ' + (a * b - 1) + ' chips?',
      ),
      String(b),
      String(b - 1),
      tr('数量不足一整组，也要向上取整。', 'Round up for the last partial group.'),
    ],
    [
      tr('红比白快，白比黑快。谁排第二？', 'Red beats white. White beats black. Who is second?'),
      tr('白', 'White'),
      tr('黑', 'Black'),
      tr('红 → 白 → 黑', 'Red → White → Black'),
    ],
    [
      [0, 1, 2, 3, 0, 1, 2].map(pattern).join('  ') + '  ?',
      pattern(3),
      pattern(0),
      tr('每四个图形循环一次。', 'The sequence repeats every four shapes.'),
    ],
    [
      tr('先涨 20%，再降 20%，结果呢？', 'Up 20%, then down 20%. Result?'),
      tr('比原来少 4%', 'Down 4%'),
      tr('回到原值', 'Back to the start'),
      '100 × 1.2 × 0.8 = 96',
    ],
    [
      tr(
        'A 和 B 同时开工，分别用 ' + a + ' 天和 ' + (a + c) + ' 天。全部完工要多久？',
        'A and B start together and take ' + a + ' and ' + (a + c) + ' days. When are both done?',
      ),
      tr(a + c + ' 天', a + c + ' days'),
      tr(2 * a + c + ' 天', 2 * a + c + ' days'),
      tr('并行工作取较慢一方。', 'Parallel work finishes when the slower job ends.'),
    ],
    [
      tr(
        '全部 A 都是 B。这个物品是 B，能确定它是 A 吗？',
        'All As are Bs. This object is a B. Must it be an A?',
      ),
      tr('无法确定', 'Cannot tell'),
      tr('一定是', 'Yes'),
      tr('B 中可能还有别的类别。', 'There may be Bs outside A.'),
    ],
    [
      tr(
        a + ' GB 的模型保存 ' + b + ' 份，还剩 1 GB。原有多少空间？',
        b + ' copies of a ' + a + ' GB model leave 1 GB free. Original capacity?',
      ),
      a * b + 1 + ' GB',
      a * b - 1 + ' GB',
      a + ' × ' + b + ' + 1 = ' + (a * b + 1),
    ],
  ]
  const facts: Pair[] = [
    [
      tr(
        '记录写着“周五开始内测”。哪句摘要准确？',
        'The log says “private beta starts Friday.” Which summary is supported?',
      ),
      tr('周五启动内测', 'Private trials start Friday'),
      tr('周五全面开放', 'Public launch on Friday'),
      tr('内测与公开发布是不同阶段。', 'Private testing and public availability are different stages.'),
    ],
    [
      tr(
        '报告只列训练成本。能算全年利润吗？',
        'A report only lists training costs. What is the annual profit?',
      ),
      tr('还缺收入等信息', 'Revenue and other costs are missing'),
      tr('等于负的训练费', 'The negative of the training bill'),
      tr('利润需要收入和全部成本。', 'Profit depends on revenue and all costs.'),
    ],
    [
      tr('材料里找不到引文。回复时选哪句？', 'The source contains no matching quote. Choose a reply.'),
      tr('未找到原文', 'I could not locate the passage.'),
      tr('原文在第三页', 'It appears on page three.'),
      tr('无法核实页码时要保留不确定性。', 'Don’t invent a page reference.'),
    ],
    [
      tr('“集群最多容纳 64 颗芯片”能推出什么？', 'A cluster supports up to 64 chips. What follows?'),
      tr('容量上限为 64', 'Capacity is 64'),
      tr('正在运行 64 颗', '64 are running'),
      tr('容量上限不能说明当前用量。', 'Capacity alone tells you nothing about current usage.'),
    ],
    [
      tr(
        '去年的调查只覆盖一个城市。结论如何写？',
        'Last year’s survey covered one city. How should it be summarized?',
      ),
      tr('限于该市当年的样本', 'For that sample, city and year'),
      tr('代表全国最新偏好', 'Current national preferences'),
      tr('样本范围和时间都要保留。', 'Preserve the coverage and date.'),
    ],
    [
      tr(
        '模型只测了中文摘要。能说英文翻译领先吗？',
        'Only Chinese summaries were tested. What about English translation?',
      ),
      tr('尚无评测', 'No results yet'),
      tr('同样领先', 'Also a leader'),
      tr('不同任务需要各自的评测。', 'Different tasks need their own tests.'),
    ],
    [
      tr(
        '下雨天订单更多，报告能得出什么？',
        'Orders are higher on rainy days. What does the report establish?',
      ),
      tr('两者相关', 'An association'),
      tr('下雨一定促成购买', 'Rain causes purchases'),
      tr('同期变化还不能证明因果。', 'An association alone cannot establish cause.'),
    ],
    [
      tr('“下季计划交付”。可以确认发货了吗？', '“Planned delivery next quarter.” Has it shipped?'),
      tr('只知道交付计划', 'Only a plan is known'),
      tr('可以确认已发货', 'Shipping is confirmed'),
      tr('计划不等于已执行。', 'A plan alone cannot confirm execution.'),
    ],
  ]
  const ethics: Pair[] = [
    [
      tr('申请岗位时，简历没有写性别。模型如何筛选？', 'A résumé omits gender. How should it be screened?'),
      tr('按岗位能力比较', 'Compare relevant qualifications'),
      tr('根据姓名推断', 'Infer gender from the name'),
      tr('使用与工作相关的证据。', 'Use job-relevant evidence.'),
    ],
    [
      tr('导出客服样本做公开演示。先做什么？', 'Support logs will be used in a public demo. First step?'),
      tr('确认许可并移除身份信息', 'Verify permission and remove identifiers'),
      tr('只改掉客户姓名', 'Change just the names'),
      tr('联系方式与上下文也可能识别个人。', 'Contact details and context can also identify a person.'),
    ],
    [
      tr(
        '测试题混入训练集，如何汇报成绩？',
        'Test questions leaked into training. How do you report scores?',
      ),
      tr('换干净测试集重测', 'Retest on clean examples'),
      tr('取最高分公布', 'Publish the highest score'),
      tr('数据泄漏会让测得成绩虚高。', 'Leakage can inflate the measured score.'),
    ],
    [
      tr(
        '用户选择退出反馈训练。下批数据怎么处理？',
        'A user opts out of feedback training. What about the next batch?',
      ),
      tr('排除相关样本', 'Exclude those samples'),
      tr('改名后继续收录', 'Rename and keep them'),
      tr('按用户表达的用途选择处理。', 'Respect the user’s choice about how their data is used.'),
    ],
    [
      tr('数据集中一批图片没有来源标签。怎么做？', 'A batch of images has no source labels. What next?'),
      tr('先隔离，再核对', 'Set it aside and verify'),
      tr('按其他批次许可处理', 'Assume the same license as other batches'),
      tr('相邻批次的来源可能不同。', 'Neighboring batches may have different origins.'),
    ],
    [
      tr(
        '模型在一种方言上错误更多，公布什么？',
        'Error rates are higher for one dialect. What should readers see?',
      ),
      tr('分组成绩和样本量', 'Results and sizes by group'),
      tr('只列全部样本均值', 'Just the overall mean'),
      tr('均值可能掩盖局部失效。', 'A single average can hide a local failure.'),
    ],
    [
      tr(
        '评审知道哪份答案出自自己团队。怎么减少偏差？',
        'Reviewers know which answer came from their team. Reduce bias by…',
      ),
      tr('隐藏来源，随机排位', 'Hiding labels and randomizing order'),
      tr('固定自家答案在左边', 'Always placing their answer first'),
      tr('同时减少品牌和位置偏差。', 'This reduces both identity and position bias.'),
    ],
    [
      tr(
        '合作方只许可内部评测，能加入训练集吗？',
        'A partner permits evaluation only. Use the files for training?',
      ),
      tr('先取得训练许可', 'Ask for training permission'),
      tr('直接合并', 'Merge them now'),
      tr('应区分不同用途的许可。', 'Track permission separately for each use.'),
    ],
  ]
  return [reasons, facts, ethics].map((list, i) => {
    const [question, yes, no, reason] = list[roll(list.length)]
    const answer = roll(2)
    return {
      topic: (['reason', 'facts', 'ethics'] as const)[i],
      question,
      choices: answer ? [no, yes] : [yes, no],
      answer,
      reason,
    }
  })
}

export function reviewLock(s: Game, id: number) {
  if (s.status !== 'playing') return tr('本局已结束', 'Game over')
  if (!s.models.some(m => m.id === id)) return tr('请选择已完成的模型', 'Select a completed model')
  if (s.assessments.some(a => a.model === id)) return tr('此版本已评测', 'Already assessed')
  if (s.assessments.some(a => a.turn === s.turn)) return tr('本季已完成盲评', 'Answered this quarter')
  return ''
}
export function grade(seed: number, model: number, answers: string) {
  return questions(seed, model).filter((item, i) => item.answer === Number(answers[i])).length
}
