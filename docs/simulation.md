# How the simulation works

[Play](https://alexyuanch.github.io/era-of-emergence/) · [English guide](../README.md) · [中文指南](../README.zh-CN.md)

One turn is a calendar quarter. Turn 1 begins in 2017 Q2. The first turn, like all others, gets a full 90-day compute budget. The paper date sets the opening scene. In code, the same turns are numbered 0 through 38. Cash is in Chinese yuan.

## Plan a quarter

1. Read the briefing and the current industry events. A pending business decision or an age policy blocks settlement, but you can inspect the campus and plan first.
2. Use action points for hardware, facility upgrades, research, activating a trial, pretraining, distillation, post-training, hiring, a launch or price change, equity financing, a project, marketing or an audit. Each costs 1 AP. Event costs are shown separately. Changing team focus or training allocation, trading and managing loans do not spend AP.
3. Use the forecast to check cash, the training finish date and live capacity. Ordinary runs finish at settlement and can launch **next quarter**. A small first-turn run may qualify for the campus pilot.
4. Review the end-of-quarter dialog and confirm. Unused AP expires. The current quarter’s changes can be undone up to this point.

The [state transition](../src/game/engine.ts) is shared by the browser, replay and tests. Settlement uses the same [operating forecast](../src/game/business.ts) as the interface. Costs paid when you act are already deducted from available cash. The quarterly ledger reconciles as follows.

```text
closing cash = available cash + service revenue − costs due
quarterly profit = service revenue − costs due − one-off spending + contract income
closing cash = opening cash + quarterly profit + capital flow
```

Payroll, office, compute, delivery, compliance and interest are due at settlement. Capital flow accounts for hardware, funding, debt and securities transactions. Negative closing cash triggers bankruptcy before a victory check. Holdings are never liquidated automatically.

### Fast start and operating choices

- [Quick start](../src/game/opening.ts) bundles three ordinary actions and the one-time ¥9,000 pilot slot. It can be undone as a unit. A manual run must have at most 160M parameters, finish within the quarter and use at most 25% of the cluster. The launch still reserves its actual compute time.
- Operations (`V`) uses the settlement forecast. Model evaluation (`E`) lets each version take a three-question check once, up to one version a quarter. The seed and version determine the questions. Success adds RP and a perfect test adds Trust.
- The [contract schedule](../src/game/missions.ts) has 13 windows with two offers each. A contract due this quarter includes work completed at settlement. Cash rewards count toward cash flow and profit, outside service revenue. Expiry costs 3 Trust.
- The [data center](../src/game/facility.ts) charges for overflow storage and power. Connecting its routing board boosts training and inference speed by 12% for this quarter. The board grows from 3×3 to 4×4 in 2022 Q1.
- Each [experiment](../src/game/experiments.ts) is available from its public date and awards 4 RP once. Record at most one per quarter. The visual examples use small teaching problems. An operating [trial](../src/game/trials.ts) affects the current forecast and pauses when its requirements lapse.

## Time a research program

A fresh career defaults to historical research dates. Pioneer research permits up to eight quarters of early work at a surcharge. Public news, equipment, datasets, experiments and trials keep their own dates in both modes.

| Age | Turns | Dates |
| --- | --- | --- |
| Attention | 1–11 | 2017 Q2 – 2019 Q4 |
| Scaling | 12–22 | 2020 Q1 – 2022 Q3 |
| Chat | 23–30 | 2022 Q4 – 2024 Q3 |
| Reasoning | 31–39 | 2024 Q4 – 2026 Q4 |

At an age boundary, four completed goals grant 4 AP per turn for the next age. Two or three grant 20 RP once. Zero or one gives a 25% research discount on techniques that have reached their reference date. Independent research boosts reduce costs by 40%. The discounts multiply before rounding up. With the required prerequisites, you can research a technique up to eight quarters early for a premium. The [age rules](../src/game/ages.ts) contain all sixteen boost conditions.

Starting in the Scaling Age, choose one policy for the age. A university partnership improves research and reduces data costs. The compute alliance discounts hardware, rentals and power. The developer program grows demand and can raise trust. Your team’s operating focus remains adjustable each quarter.

## From the lab to paying users

- A training plan specifies total parameters in billions, token count in billions, context, parallelism, data and architecture. The [lab model](../src/lab/engine.ts) approximates training work with 6ND plus attention overhead. Sparse models reduce active parameters per token while storing all experts. VRAM, host RAM, interconnect and achieved utilization can each be limiting. See the [hardware tables and primary sources](lab.md).
- Architecture is fixed at kickoff. [Post-training](../src/game/post.ts) can add newly learned alignment or reasoning techniques. The parent stays available. Reusing a checkpoint does not retrofit MLA. Reasoning requires an instruction-tuned generative base. Sampling increases the compute budget relative to the number of labeled tokens.
- A cluster trains one job at a time. If the job finishes before the allocation cap, unused time is available for inference. Model weights and the KV cache affect how much work fits. Quantization and paged memory management can improve serving for a checkpoint you already own.
- One version serves customers at a time. Demand depends on customer fit, price, trust, team, exposure and returning users. A price increase or channel change affects retention relative to the last settled quarter. Active users are capped by available inference capacity. The simulated service rate and actual users determine revenue.
- A model’s score is internal to the game. Service failures, weak safety, high prices and falling behind the frontier affect user feedback. None of these scores is an external benchmark result.

## Read the timeline

The [source records](../src/history/index.ts) and their [English text](../src/i18n/history.en.ts) describe the same 335 events, with original dates and source URLs. Companies and model families are aliased for play. The rival paths follow a fixed historical schedule. A [separate simulation](../src/game/world.ts) computes the effects on you. A later release does not move if you invent the same technology early.

The original 163 market events determine automatic shocks. The other 172 records inform choices and unlocks. Within a quarter, only the strongest market event in each impact category applies. The earliest date breaks an equal-strength tie. Different categories can act together. For instance, a price shock can occur alongside a larger market and tighter customer expectations. Some defenses depend on your live model and others on your research or an audit. Read the event in **Timeline** before spending scarce AP. [Source notes and examples](history.md) explain the distinction.

In **History map → Evolution**, [20 timelines](../src/history/paths.ts) arrange 227 records by public date. Timeline order does not imply research dependencies. Compare in-game memory or bandwidth within each chip family. A product announcement can precede its purchase window. The [orange checks](../src/game/footprints.ts) come from this career’s actual actions, recomputed on undo or replay. Previewing a later event never grants access to it.

[![Chip generation chart and in-game adoption](screenshots/evolution-en.webp)](screenshots/evolution-en.webp)

## Equity, debt and the closing benchmark

The [finance model](../src/finance/market.ts) values the company using net assets, annualized last-quarter sales times a multiple and a premium for model quality, research, staff and customers. The multiple is bounded between 1.5 and 55. The open community premium requires actual active users served under the open channel in the last settled quarter.

Issuing equity increases cash and dilutes the founder. An IPO changes how the market rewards growth and margins. Debt adds both cash and a liability. The three fictional securities share a seeded market cycle. Trading incurs 0.25% per side with a ¥1 minimum. New buys must keep the total portfolio within 25% of net liquid assets. Borrowing does not raise that limit.

| Mode | OpenIA | Anthorpic | Valuation victory requires more than |
| --- | ---: | ---: | ---: |
| Standard | ¥5,964,000,000,000 | ¥7,766,019,162,356 | ¥7,766,019,162,356 |
| Market challenge | ¥8,750,000,000,000 | ¥14,509,356,524,175 | ¥14,509,356,524,175 |

The [benchmark table](../src/finance/rivals.ts) and [finance source notes](finance.md) document pricing dates and share counts. These are fixed game inputs with a conversion of ¥7 per US dollar. Standard uses selected financing and IPO prices. Market challenge includes a reported valuation and a December 18 market snapshot. Neither assumes a real December 31 closing price. This is a fictional strategy game without real trading or financial advice.

## Build a second path to victory

Complete any one project track for an independent victory, or pursue several. A stage checks its requirements and collects the full price when you start. The first quarter of construction counts immediately. The three tracks share **one** construction slot. Research, model training and product service can continue in parallel.

| Project | Duration of stages 1 / 2 / 3 | Latest start of stage 3 | Site A per completed stage | Site B per completed stage |
| --- | --- | --- | --- | --- |
| Science | 2 / 2 / 3 quarters | 2026 Q2 | +2 RP per quarter | +6% training speed |
| Ecosystem | 1 / 2 / 3 quarters | 2026 Q2 | +4% new open demand | +6% inference throughput |
| Business | 2 / 2 / 2 quarters | 2026 Q3 | −2 percentage points of enterprise delivery cost | −10% recruiting fees |

Each site becomes permanent when its project starts. Bonuses begin after the first stage is complete. **Victories** shows exact gates, which use the current game state. A single model must pass every score threshold in a given Science stage. An open user-quarter counts one active user in one quarter of open service. The Business track requires an IPO, profits, retained equity and trust. Stay solvent through the final quarter even after a track is complete.

## Reproduce a game

A [save file](../src/game/save.ts) contains its format, seed, company, difficulty, research calendar, expansion marker and ordered actions. Old files without the marker preserve their original research policy and replay recorded quarters before additional operating costs and decisions take effect. A loader validates the input and replays commands from the beginning. The file does not grant arbitrary money, scores or technologies. Local autosave, three manual slots and the previous game live in browser storage. Export a JSON file to transfer a campaign. Browser restrictions on local files can affect persistence.

The history view can branch at the opening of a previously settled quarter. Branching saves the completed session as the previous game when local storage is available. Export any game you want to keep permanently. The interface language is a separate preference.

After `npm ci`, run the following commands to inspect a strategy or repeat checks.

```sh
npm run balance -- science 20170612
npm run stress
LAB_SWEEP=1 npm test
npm run build
npm run standalone
npx playwright install chromium
npm run smoke
npm run test:expansion
GAME_URL="file://$PWD/dist/era-of-emergence.html" npm run smoke
```

The [playbook](../scripts/playbook.ts) uses legal game actions. The stress run plays six fixed strategies over 80 seeds at two difficulties in both research calendars, alternating sites (1,920 campaigns). Its results measure those policies. Human win rates have not been measured. Browser checks include a full 39-turn click-through and final-quarter settlements from replayed saves. Regenerate dependency notices with `npm run notices` when updating runtime libraries.

The expansion browser suite covers first-turn launches, mobile layouts, both routing boards, the 20 historical timelines, equipment and corpus handoffs, a two-quarter legal dispute, all 15 experiments, distillation and replay. After `npm run build` and `npm run standalone`, you can repeat it on all three Playwright engines. Each test uses an isolated browser profile. On macOS, Firefox also gets a temporary application data directory, as described in [Mozilla bug 2060476](https://bugzilla.mozilla.org/show_bug.cgi?id=2060476).

```sh
npx playwright install chromium webkit firefox
for browser in chromium webkit firefox
do
  GAME_BROWSER="$browser" npm run test:expansion
  GAME_BROWSER="$browser" GAME_URL="file://$PWD/dist/era-of-emergence.html" npm run test:expansion
done
```

The reference run with the fixed valuation strategy won on 80/80 seeds in Standard and 9/80 in Market challenge with historical research. With early research the same counts were 80/80 and 18/80. These are reproducibility checks for the scripted policies.

### Campus artwork

The game ships 19 original district renders in [public/campus](../public/campus). The browser composites them on a Canvas with labels and controls. To regenerate them, install the `cwebp` CLI, then run [the scene generator](../artwork/campus.py) with Blender’s Python module. This workflow is optional. A normal build uses the checked-in WebP files.

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install bpy==4.3.0
.venv/bin/python artwork/campus.py
```

Pass district names such as `fleet hq science3` for a partial render. The script writes intermediate PNG files to `output/render` and replaces the corresponding WebP files. The camera projection is paired with [the map renderer](../src/ui/Map.tsx).
