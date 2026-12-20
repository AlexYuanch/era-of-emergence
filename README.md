# Era of Emergence · 涌现纪元

**In 2017, one paper changed the world. You have ¥500,000 and a chance to rewrite history.**

[**Play now**](https://alexyuanch.github.io/era-of-emergence/?lang=en) · [中文试玩](https://alexyuanch.github.io/era-of-emergence/?lang=zh) · [59-second demo](https://github.com/AlexYuanch/era-of-emergence/releases/download/v1.1.0/era-of-emergence-preview.mp4) · [Offline game](https://github.com/AlexYuanch/era-of-emergence/releases/latest/download/era-of-emergence.html) · [Report a bug](https://github.com/AlexYuanch/era-of-emergence/issues/new) · [中文说明](README.zh-CN.md)

[![Opening quarter on a seven-district campus. Click to play Era of Emergence.](docs/screenshots/campus-en.webp)](https://alexyuanch.github.io/era-of-emergence/?lang=en)

It’s June 2017. You’ve just graduated and read [*Attention Is All You Need*](https://arxiv.org/abs/1706.03762). Your first GPUs arrive. Do you train a better model or put those chips to work for a customer who can pay the rent?

## [v1.1.0](https://github.com/AlexYuanch/era-of-emergence/releases/tag/v1.1.0) · Pick a game

| Mode | Your goal |
| --- | --- |
| **Career** | Build an AI company over 39 quarters. Win through valuation, science, ecosystem or business. |
| **Historical challenges** | Pick one of six turning points. Earn three stars in four quarters. |
| **Arena** | Play the weekly challenge or race a friend’s replay on the same seed. |

**Got four turns?** [Open the game](https://alexyuanch.github.io/era-of-emergence/?lang=en) and choose **Skip tutorial → Historical challenges → Attention revolution**. For a guided start, follow the prologue into the tutorial.

| Mode selection | Historical challenges |
| --- | --- |
| [![Career, historical challenges and arena](docs/screenshots/lobby-en.webp)](docs/screenshots/lobby-en.webp) | [![Select goals under a compute embargo](docs/screenshots/challenges-en.webp)](docs/screenshots/challenges-en.webp) |

Play locally in a browser without an account, API key or dedicated GPU. Training, financing and trading are simulated. Both the hosted and offline editions support local leaderboards and replay exchange. [Host your own online leaderboard](server/competition/README.md).

<a id="play-your-first-two-quarters"></a>

## Reach your first customers

A new career defaults to the historical research calendar. In Standard mode with seed `20170612`, select **Quick start** and compare the following openings. Each costs 3 AP including hardware, research and training. The launch slot consumes compute and a ¥9,000 fee.

| Strategy | Model | First users | Revenue | Closing cash |
| --- | --- | ---: | ---: | ---: |
| Developer API | 80M Dense | 463 | ¥39,207 | ¥457,333 |
| Open community | 60M Dense | 1,000 | ¥15,770 | ¥458,130 |
| Enterprise search | 120M Encoder | 228 | ¥85,760 | ¥449,853 |

To build the first setup manually, buy 4 GTX 1080 Ti cards with 32 GB of host RAM each for ¥41,952. Research **Subword vocabulary** for 8 RP. Start the **80M pilot** with ¥2,605 of data. Launch it this quarter using the developer API. Contracts open next quarter. A negative closing cash balance ends your run.

| `V` Operations | `B` Experiments |
| --- | --- |
| [![Allocate compute and preview sales](docs/screenshots/operations-en.webp)](docs/screenshots/operations-en.webp) | [![Share KV heads and compare memory](docs/screenshots/experiment-en.webp)](docs/screenshots/experiment-en.webp) |

Press `7` and choose **History map → [Evolution](docs/screenshots/evolution-en.webp)**. Compare chips, open a source or use a dataset across 20 timelines. Orange checks mark actions in your current run.

Solve one of 15 visual experiments per quarter for 4 RP. Try 24 pilots with trade-offs across training, serving, pricing and demand.

## When the competition catches up

In 2024 Q2, DeekSeep-V2 compresses its KV cache with MLA. In the simulation, this cuts your service rate by 12%. If the **live generative model** already uses MLA, the cut falls to 3%. Unlocking the technology today won’t change the architecture of yesterday’s checkpoint.

| Trace the research | See the impact on your company |
| --- | --- |
| [![MLA and its prerequisites in the tech tree](docs/screenshots/research-en.webp)](docs/screenshots/research-en.webp) | [![The 2024 Q2 price shock and the other events of that quarter](docs/screenshots/timeline-en.webp)](docs/screenshots/timeline-en.webp) |

Explore 38 technologies across architecture, systems, data and alignment. Compare Dense, Encoder and MoE workloads on 28 accelerators (15 GPUs, 7 TPUs, 3 NPUs and 3 Trainium generations). Account for memory sharding, active parameters, attention cost, data quality and serving throughput. A post-training run can add alignment or reasoning methods to an existing checkpoint. Distillation produces a smaller student from one of your own versions.

The timeline contains 335 dated records through December 18, 2026, including 113 model announcements, previews and updates. The game uses aliases such as GTP, Cdelau, GML, Miki and DeekSeep. Original publications are linked from each entry. Dates and technical descriptions are grounded in publications such as the [DeepSeek-V2 paper](https://arxiv.org/abs/2405.04434). Scores, rival behavior, demand, price shocks, fictional stocks and the December 31 outcome are simulations.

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

A saved career resumes automatically. In the top right, use the grid to return to the lobby, the waveform to toggle sound and the language switch to select English or Chinese. Animations respect your system’s reduced motion setting.

- Click a building or its label. Drag the map to pan. Pinch, scroll or use the zoom buttons. Double-click empty ground to reset.
- `1`–`9` open Compute, Tech tree, Training, Products, Headquarters, Capital markets, Timeline, Victories and Reports in that order.
- `0` opens the data center, `V` toggles Operations, `B` opens trials and experiments, `E` opens Evaluation, `M` opens contracts and `L` changes map layers.
- `Enter` reviews outstanding decisions or settlement, `Esc` closes the panel, `?` opens the field guide, and `F` toggles fullscreen where supported.
- Undo works within the current quarter. **Settings & saves** has three manual slots and a previous-game backup. Saves live in this browser. Export a JSON file before clearing storage, changing devices or switching between the hosted and offline editions.

Found an issue? [Report it here](https://github.com/AlexYuanch/era-of-emergence/issues/new) with your browser, game mode, quarter and steps to reproduce. You can keep your save private.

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
npm run test:expansion
node scripts/onboarding.mjs
npm run standalone
GAME_URL="file://$PWD/dist/era-of-emergence.html" node --import tsx scripts/competition/smoke.mjs
```

`LAB_SWEEP=1 npm test` includes the extended hardware and training sweep. The browser checks use real UI actions and reproducible save files. To check an existing build, set `GAME_URL` to its URL before running `npm run smoke`. See [simulation and development notes](docs/simulation.md) for the structure of a save and the campus rendering workflow.

## References

[Simulation guide](docs/simulation.md) · [实验室手册](docs/lab.md) · [行业年表与技术冲击](docs/history.md) · [资本市场与胜负口径](docs/finance.md) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt)
