# Era of Emergence · 涌现纪元

**In 2017, one paper changed the world. You have ¥500,000 and a chance to rewrite history.**

[Play in your browser](https://alexyuanch.github.io/era-of-emergence/) · [Download the offline game](https://github.com/AlexYuanch/era-of-emergence/releases/latest/download/era-of-emergence.html) · [中文说明](README.zh-CN.md)

![Opening quarter of Era of Emergence, with seven districts on a white isometric campus](docs/screenshots/campus-en.webp)

You’ve just graduated. It’s June 2017, you’ve read [*Attention Is All You Need*](https://arxiv.org/abs/1706.03762), and your family has given you ¥500,000 to start an AI company. You have 39 quarters to build a world-leading lab.

**From your first GPU to artificial general intelligence.** Buy or rent compute, pick an architecture, train models and find paying customers. A cluster running training jobs has fewer hours left for inference. A fundraising round can keep the servers running while costing you the founder stake you need for a Business victory.

The game runs locally in the browser. No account, API key, live market data or actual GPU training is needed. It starts in English. Select **中文** at the top right to switch languages.

## Play your first two quarters

Try Standard mode with seed `20170612`. One turn is one quarter. Each major action costs 1 action point (AP).

| Turn | Action | What to check |
| --- | --- | --- |
| 2017 Q2 | In **Compute**, buy 4 GTX 1080 Ti cards, each paired with 32 GB of host RAM. | Hardware costs ¥41,952. RAM and GPU memory are separate limits. |
| | In **Tech tree**, research **Autoregressive pretraining**. | Spend the initial 15 research points (RP) before the run locks its architecture. |
| | In **Training**, start the **80M pilot** and end the turn. | 1.6B tokens, 512 context, data parallelism. Data costs ¥2,960. Close with ¥431,085. |
| 2017 Q3 | Choose **Label the data together**. Launch the new model in **Products** as a **Metered API** at 100%. End the turn without other changes. | In this example, 727 users bring in ¥62,020. You finish with ¥462,316 and 36 RP. |

Try the same opening with a different price or more expensive hardware. **Reports** shows the cash you’ll have after recurring bills. A negative closing balance ends the game, even if you own shares or have unused credit.

## When the competition catches up

In 2024 Q2, DeekSeep-V2 compresses its KV cache with MLA. In the simulation, this cuts your service rate by 12%. If the **live generative model** already uses MLA, the cut falls to 3%. Unlocking the technology today won’t change the architecture of yesterday’s checkpoint.

| Trace the research | See the impact on your company |
| --- | --- |
| [![MLA and its prerequisites in the tech tree](docs/screenshots/research-en.webp)](docs/screenshots/research-en.webp) | [![The 2024 Q2 price shock and the other events of that quarter](docs/screenshots/timeline-en.webp)](docs/screenshots/timeline-en.webp) |

Explore 38 technologies across architecture, systems, data and alignment. Compare Dense, Encoder and MoE workloads on 11 GPU types. Account for memory sharding, active parameters, attention cost, data quality and serving throughput. A post-training run can add alignment or reasoning methods to an existing checkpoint.

The timeline contains 163 dated records through December 18, 2026, including 113 model announcements, previews and updates. The game uses aliases such as GTP, Cdelau, GML, Miki and DeekSeep. Original publications are linked from each entry. Dates and technical descriptions are grounded in publications such as the [DeepSeek-V2 paper](https://arxiv.org/abs/2405.04434). Scores, rival behavior, demand, price shocks, fictional stocks and the December 31 outcome are simulations.

## Win in 2026 Q4

Meet all four goals in an age to earn a fourth AP each quarter of the next age. Choose an age policy and a permanent site for each project. All three project tracks share one construction slot. Check **Victories** before committing capital.

| Route | Finish the campaign with… |
| --- | --- |
| Valuation | A company worth strictly more than both final benchmarks. Net assets, annualized sales, technology, the team, users and trust all matter. |
| Science | Three research projects, including a joint evaluation of a single model’s capability, reasoning and safety. |
| Ecosystem | Three open ecosystem projects, with five distinct open releases, sustained usage and high trust. |
| Business | Three commercial projects. Go public, earn profits and retain enough founder equity. |

Any one route wins. You can earn several in the same game. A completed project still requires you to stay solvent until the final settlement. Surviving without a win has its own ending. **Turn history** lets you restart from a past quarter and explore a different decision.

Standard mode uses selected funding and IPO benchmarks. Market challenge uses a tougher market snapshot and changes hiring, research and customer expectations. See the [scoring rules](docs/simulation.md) and [source notes](docs/finance.md) for the cutoff dates and currency conversion.

## Controls and saves

- Click a building or its label. Drag the map to pan. Pinch, scroll or use the zoom buttons. Double-click empty ground to reset.
- `1`–`9` open Compute, Tech tree, Training, Products, Headquarters, Capital markets, Timeline, Victories and Reports in that order.
- `Enter` reviews outstanding decisions or settlement, `Esc` closes the panel, `?` opens the field guide, and `F` toggles fullscreen where supported.
- Undo works within the current quarter. **Settings & saves** has three manual slots and a previous-game backup. Saves live in this browser. Export a JSON file before clearing storage, changing devices or switching between the hosted and offline editions.

## Run the project

Use Node.js 22.12+ or a recent Node 24 release with npm. The browser game uses TypeScript, React, Canvas and Vite.

```sh
npm ci
npm run dev
```

To build the static site and the portable single-file edition, run the following in order. The second command writes `dist/era-of-emergence.html`. You can open it directly without a server.

```sh
npm run build
npm run standalone
npm run preview
```

### Verify a change

```sh
npm test
npm run balance
npm run stress
npx playwright install chromium
npm run build
npm run smoke
```

`LAB_SWEEP=1 npm test` includes the extended hardware and training sweep. The browser checks use real UI actions and reproducible save files. To check an existing build, set `GAME_URL` to its URL before running `npm run smoke`. See [simulation and development notes](docs/simulation.md) for the structure of a save and the campus rendering workflow.

## References

[Simulation guide](docs/simulation.md) · [实验室手册](docs/lab.md) · [行业年表与技术冲击](docs/history.md) · [资本市场与胜负口径](docs/finance.md) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt)
