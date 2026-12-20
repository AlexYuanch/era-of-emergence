import { tr } from '../i18n'
import { reviewLoad } from '../lab/data'
import { cap } from './format'
import type { Decision, Game, Release, Safeguard } from './types'

export function safeguards(): Record<Safeguard, { title: string; reduction: number }> {
  return {
    trail: { title: tr('来源台账', 'Data register'), reduction: 10 },
    cards: { title: tr('模型卡', 'Model cards'), reduction: 5 },
    redteam: { title: tr('独立评测', 'Independent tests'), reduction: 6 },
    consent: { title: tr('同意管理', 'Consent log'), reduction: 8 },
    rights: { title: tr('授权档案', 'License files'), reduction: 12 },
    summary: { title: tr('语料摘要', 'Data summary'), reduction: 6 },
  }
}

/** A fictional work estimate for checking claims. A low score does not confer rights. */
export function modelReview(s: Game, model: Pick<Release, 'id' | 'source' | 'data' | 'tech'>) {
  const raw = reviewLoad(model)
  const controls = safeguards()
  const saved = s.governance.safeguards.reduce((n, key) => n + controls[key].reduction, 0)
  const screened = (model.tech.includes('filter') ? 5 : 0) + (model.tech.includes('dedup') ? 6 : 0)
  const audited = s.governance.audited >= model.id
  const load = cap(raw - saved - screened - (audited ? 16 : 0), 4)
  return { raw, saved, screened, audited, load }
}

/** Past releases stay in scope even if the currently served model changes. */
export function priorityReview(s: Game) {
  const published = s.models.filter(m => s.released.includes(m.id))
  const reviews = published.map(model => ({ model, ...modelReview(s, model) }))
  return reviews.length ? reviews.reduce((top, item) => (item.load > top.load ? item : top)) : undefined
}
export function reviewBacklog(s: Game) {
  return priorityReview(s)?.load ?? 0
}

export function applyDecision(s: Game, event: Decision, option: number) {
  if (!event.source) return
  const choice = event.choices[option]
  const g = s.governance
  s.governance = {
    safeguards:
      choice.safeguard && !g.safeguards.includes(choice.safeguard)
        ? [...g.safeguards, choice.safeguard]
        : g.safeguards,
    dispute: choice.dispute ?? g.dispute,
    audited: choice.audit ? s.models.length : g.audited,
    history: [
      ...g.history,
      { turn: s.turn, source: event.source, before: g.dispute, option, load: event.load ?? 0 },
    ],
  }
}

export const hearingLimit = 35

/** The historical source is displayed separately. Every choice and consequence is fictional. */
export function responsibilityPrompt(s: Game): Decision | undefined {
  const load = reviewBacklog(s)
  const fee = Math.round((12000 + 0.045 * s.income) * (0.55 + load / 50))
  const has = (control: Safeguard) => s.governance.safeguards.includes(control)
  const scenario = (
    source: string,
    title: string,
    body: string,
    choices: Decision['choices'],
    id = source,
  ): Decision => ({ id, source, load, title, body, choices })
  switch (s.turn) {
    case 3:
      return scenario(
        'datasheets',
        tr('语料从哪里来？', 'Where did the text come from?'),
        tr(
          '合作方要核对采集范围和许可。要从第一批数据开始留档吗？',
          'A partner asks about collection and licensing. Document every batch?',
        ),
        [
          { name: tr('登记来源和用途', 'Log sources and uses'), effort: 1, trust: 3, safeguard: 'trail' },
          { name: tr('委托盘点现有版本', 'Outsource a backlist check'), cost: fee, trust: 2, audit: true },
          { name: tr('先做抽样', 'Sample a few batches'), points: 4 },
        ],
      )
    case 6:
      return scenario(
        'model-cards',
        tr('把短板写出来', 'Disclose the limits'),
        tr(
          '试用方问哪些人群没测过。发布时附上适用范围和分组结果吗？',
          'A tester asks who was left out. Publish intended uses and results by group?',
        ),
        [
          {
            name: tr('随版本公开模型卡', 'Publish a card with each release'),
            cost: fee,
            trust: 5,
            safeguard: 'cards',
          },
          { name: tr('补测样本', 'Run extra tests'), effort: 1, points: 13 },
          { name: tr('注明评测范围', 'List tested groups'), trust: 1 },
        ],
      )
    case 14:
      return scenario(
        'crows-pairs',
        tr('同一句话，两种职业', 'Same sentence, different jobs'),
        tr(
          '只换了人物身份，模型给出的职业排序就变了。',
          'Changing a name changes the ranking of job suggestions.',
        ),
        [
          {
            name: tr('引入独立偏见评测', 'Add independent bias testing'),
            effort: 1,
            trust: 5,
            safeguard: 'redteam',
          },
          { name: tr('请外部团队复核', 'Commission a review'), cost: fee, points: 12, trust: 3 },
          { name: tr('暂停职业推荐', 'Pause career suggestions'), trust: 2, demand: -0.06 },
        ],
      )
    case 17:
      return scenario(
        'truthfulqa',
        tr('答得流畅，事实却错了', 'A confident wrong answer'),
        has('redteam')
          ? tr(
              '独立评测提前发现了错误，团队留出了修订时间。',
              'Independent tests caught the errors before rollout.',
            )
          : tr(
              '体验官发现模型重复了常见误解。演示明天就开始。',
              'Testers found common misconceptions in answers. Demo day is tomorrow.',
            ),
        [
          {
            name: tr('加入拒答与校验', 'Add abstention tests'),
            cost: has('redteam') ? 0 : fee,
            points: 8,
            trust: 5,
          },
          { name: tr('请专家重写样例', 'Have experts rewrite examples'), effort: 1, points: 18 },
          { name: tr('缩小演示范围', 'Narrow the demo'), trust: 1, demand: -0.08 },
        ],
      )
    case 23:
      return scenario(
        'italy-privacy',
        tr('聊天记录能拿来训练吗？', 'Can chats become training data?'),
        tr(
          '用户想撤回对话。如何处理下一批反馈样本？',
          'A user wants a conversation removed. How will you collect feedback?',
        ),
        [
          {
            name: tr('主动选择加入，可撤回', 'Opt in with withdrawal'),
            cost: fee,
            trust: 6,
            safeguard: 'consent',
          },
          { name: tr('改用签约标注', 'Hire annotators'), effort: 1, points: 16, trust: 2 },
          { name: tr('停用对话回流', 'Stop reusing chats'), trust: 2, demand: -0.06 },
        ],
      )
    case 25:
      return scenario(
        'authors-suit',
        tr('作家来信', 'A letter from authors'),
        tr(
          '出版方提出按书目授权，并要求导出训练批次清单。',
          'A publisher offers title-by-title licenses and asks for a batch inventory.',
        ),
        [
          {
            name: tr('签约并保留许可记录', 'Sign and file licenses'),
            cost: has('trail') ? fee : fee * 2,
            trust: 5,
            safeguard: 'rights',
          },
          { name: tr('内部盘点全部版本', 'Check every existing version'), effort: 1, audit: true, points: 5 },
          { name: tr('暂停谈判', 'Pause talks'), points: 3 },
        ],
      )
    case 26:
      if (s.released.length)
        return scenario(
          'times-complaint',
          tr('报社提起诉讼', 'The newsroom files suit'),
          tr(
            '虚构报社指控一款已发布模型复现文章。你的团队尚未核实。',
            'A fictional publisher alleges a released model reproduced articles. The claim is unverified.',
          ),
          [
            {
              name: tr('保全记录，准备应诉', 'Preserve records and respond'),
              effort: 1,
              dispute: 'pending',
              points: 4,
            },
            {
              name: tr('协商授权和解', 'Negotiate a license'),
              cost: 3 * fee,
              trust: 5,
              dispute: 'settled',
              safeguard: has('rights') ? undefined : 'rights',
            },
            {
              name: tr('限制争议功能，达成调解', 'Settle with feature limits'),
              demand: -0.22,
              trust: -2,
              dispute: 'limited',
            },
          ],
        )
      return
    case 27:
      if (s.governance.dispute === 'pending') {
        const ready = load <= hearingLimit
        return scenario(
          'times-complaint',
          tr('听证日', 'The hearing'),
          ready
            ? tr(
                '核查量 ≤ 35，现有档案足以支持低成本举证。',
                'Review load ≤ 35. Existing records make disclosure inexpensive.',
              )
            : tr(
                '核查量 > 35。材料有缺口，需要逐段回查。',
                'Review load > 35. Missing records require a closer review.',
              ),
          [
            {
              name: tr('提交记录，协商结案', 'Submit records and close talks'),
              cost: ready ? 0 : 2 * fee,
              trust: ready ? 7 : 3,
              dispute: 'closed',
            },
            {
              name: tr('接受第三方核查', 'Accept an independent review'),
              effort: 1,
              trust: 4,
              dispute: 'settled',
              audit: true,
            },
            {
              name: tr('调解并限制检索', 'Restrict search in mediation'),
              demand: -0.16,
              trust: -2,
              dispute: 'limited',
            },
          ],
          'publisher-hearing',
        )
      }
      return
    case 32:
      return scenario(
        'kadrey-order',
        tr('能直接援引这个判决吗？', 'Can we rely on the ruling?'),
        tr(
          '个案结果取决于证据。客户要求逐项核对图书来源。',
          'The ruling turned on the evidence in that case. A client asks for a source review.',
        ),
        [
          {
            name: tr('按书目提交记录', 'Provide title-level records'),
            cost: has('rights') ? 0 : fee,
            trust: 4,
            demand: 0.2,
          },
          {
            name: tr('整理训练语料摘要', 'Prepare a training summary'),
            effort: 1,
            safeguard: 'summary',
            points: 10,
          },
          { name: tr('收窄试点', 'Narrow the trial'), trust: 1, demand: -0.04 },
        ],
      )
    case 33:
      return scenario(
        'eu-gpai',
        tr('海外发布前夜', 'Before the overseas launch'),
        tr(
          '合作方要看训练内容摘要和版权政策。',
          'A distributor requests a training content summary and a copyright policy.',
        ),
        [
          {
            name: tr('发布摘要与政策', 'Publish both'),
            cost: has('summary') ? 0 : fee,
            demand: 0.26,
            trust: 4,
            safeguard: has('summary') ? undefined : 'summary',
          },
          {
            name: tr('先做外部评估', 'Start with an external review'),
            cost: Math.ceil(fee / 2),
            points: 14,
            trust: 3,
            audit: true,
          },
          { name: tr('暂缓该地区发布', 'Defer regional launch'), points: 4 },
        ],
      )
    case 37:
      return scenario(
        'bartz-final',
        tr('最后一次书库核对', 'One last catalog check'),
        tr(
          '新合作方要核对许可覆盖的作品。哪些版本需要补查？',
          'A new partner asks which titles are covered and which releases need review.',
        ),
        [
          {
            name: tr('逐项核验，签下订单', 'Verify titles and sign'),
            cost: load <= 25 ? 0 : fee,
            trust: 4,
            demand: 0.25,
          },
          { name: tr('复核全部历史版本', 'Review every release'), effort: 1, audit: true, trust: 7 },
          { name: tr('只提供开放许可子集', 'Share only openly licensed titles'), points: 8 },
        ],
      )
  }
}

/** Localize just the two static labels. Historical prices and choices are never re-applied. */
export function decisionLabels(s: Game, entry: Game['governance']['history'][number]) {
  const event = responsibilityPrompt({
    ...s,
    turn: entry.turn,
    governance: { ...s.governance, dispute: entry.before },
  })!
  return { title: event.title, choice: event.choices[entry.option].name }
}
