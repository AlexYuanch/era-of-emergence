# 涌现纪元 · 可选排行榜服务

在项目根目录启动。网页与比赛默认离线运行。服务只监听本机回环地址，初始数据库为空。打开大厅不会请求排行榜或创建匿名身份。

## 1. 本地试玩

建议使用 Node 24，在仓库根目录先执行 `npm ci` 安装依赖。公开的 GitHub Pages 版本与单文件版使用本地榜和回放对战。

```sh
node --import tsx server/competition/index.ts
```

另开终端启动游戏。若本地游戏已在运行，直接打开对应页面即可。

```sh
node scripts/competition/dev.mjs
curl -fsS http://127.0.0.1:8787/v1/health
```

浏览器打开 [本地游戏](http://127.0.0.1:5186/)。跳过序章，或在园区点模式大厅。完成一个历史剧本，选择“查看排名 → 连接联网榜 → 提交个人最佳 → 确认提交”。另开无痕窗口选择相同剧本和规则，即可查看已验证的回放和发起挑战。只在希望向该服务公开对局时提交。按 Ctrl+C 停止各服务。

若运行时没有启用内置 SQLite，可使用 `node --experimental-sqlite --import tsx server/competition/index.ts` 或切换到 Node 24。SQLite 被禁用时只有 HTTP 测试跳过，离线模块仍能运行。

## 2. 隔离检查

```sh
node --import tsx --test tests/competition/server.test.ts
GAME_URL=http://127.0.0.1:5186/ node --import tsx scripts/competition/online.mjs
```

HTTP 单测使用临时 SQLite。浏览器测试把两位测试者的请求定向到仅限本机的短时内存库。测试输入由合法策略生成。测试不访问真实浏览器档案，也不向已有的排行榜写入样本。

## 3. 运行参数与上线准备

| 参数 | 默认值 | 用途 |
| --- | --- | --- |
| ARENA_PORT | 8787 | HTTP 端口，绑定 127.0.0.1 |
| ARENA_DB | ~/.local/share/era-of-emergence/arena.sqlite | 独立 SQLite 文件，目录首次启动时创建。变量值请用展开后的路径 |
| ARENA_ORIGINS | 本机 5173、5186、4186 | 允许的网页 Origin，包含协议与端口，逗号分隔。默认允许 localhost 和 127.0.0.1 |
| VITE_ARENA_URL | 本机页面默认 http://127.0.0.1:8787，其他站点默认关闭 | 构建时写入客户端的服务根地址，末尾不加 /v1。远程地址要求 HTTPS |

单文件 HTML 只提供本地榜。需要联网功能时，从允许的 HTTP 或 HTTPS 页面打开已配置服务的游戏。客户端不发送 Cookie，不跟随跨站重定向。Origin 白名单限制浏览器跨站调用，匿名令牌用于确认提交者身份。

在自己的目标主机上使用同版本的代码和锁文件。以独立低权限用户运行脚本并安装 tsx，数据库和备份放在静态网站根目录以外。下例只展示环境配置，域名与目录都要换成实际值。

```sh
npm ci
npm run typecheck
npm test
VITE_ARENA_URL=https://scores.example.org node_modules/.bin/vite build --outDir output/competition/web
ARENA_ORIGINS=https://game.example.org ARENA_DB=/srv/eoe-data/arena.sqlite ARENA_PORT=8787 \
  node --import tsx server/competition/index.ts
```

静态站托管构建目录。反向代理将 HTTPS 的 /v1/ 转发到本机 127.0.0.1:8787 并保留路径、Origin 和 Authorization。限制请求体大小和请求频率，关闭请求体与授权头日志。使用进程管理器重启服务，检查 /v1/health 提供的规则号与 UTC 周。迁移或备份前先停服，并连同存在的 -wal 与 -shm 文件一同保管。公开游戏站只托管静态文件，未提供公共验分服务。

## 4. 接口

| 方法与路径 | 请求 | 结果 |
| --- | --- | --- |
| GET /v1/health | 无 | rules、week |
| POST /v1/players | JSON 空对象 | 生成 player 和 token，数据库只存令牌摘要 |
| POST /v1/runs | Bearer 令牌和含 rules、season、trace 的 JSON | 新记录 201，用户重复提交相同匿名回放时 200，并返回原卡片 |
| GET /v1/board | board、rules、season、expert、historical 五个查询参数 | 同组每人最佳，前 100 行、合格总人数及可选个人名次 |
| GET /v1/runs/回放编号 | 32 位十六进制编号 | 匿名对局，可本机重放和对战 |

```sh
curl -fsS 'http://127.0.0.1:8787/v1/board?rules=eoe-arena-1.0&season=career&board=score&expert=0&historical=1'
```

- 排行项目为 score、value、quality、users、efficiency、cost、speed、open、chapters、weekly。成本与速度数值越小越好。并列使用 1、1、3 名次。变动相对同组最近一次有效投稿前的快照。
- 赛季为 career、attention、scale、chat、embargo、open、reason 或 week-YYYY-MM-DD（UTC 周一）。周赛投稿仅接受服务器的本周。旧周仍可读。生涯的普通与专家、史实与超前两组开关均为 0 或 1，剧本与周赛统一普通史实。
- 传入的分数、排名、余额、记录时间及设备结果均不参与排名。服务器用游戏存档解析器和 act 重演全部行动，验证赛季前缀、限制、结算与达标条件。再去除公司名、模型名和改名动作，重算所有分项，检查异常值，才登记匿名可分享回放。绑定同一玩家、同一匿名记录的唯一索引防止重复写入。
- 状态码 400、401、403、409、413、415、422、429 分别对应请求格式、身份、来源、版本或周赛截止、体积、内容类型、不可重放或不合格、访问频率。每个请求体上限 512 KiB。默认每个连接来源每分钟 100 次请求、10 次创建身份、30 次投稿，每个身份每分钟 12 次投稿。超过限制返回 Retry-After。
- 匿名身份绑定浏览器来源与 API 地址。仅在确认首次投稿后创建，拒绝本地存储时退化为当前标签页身份。清除浏览器记录后无法找回旧令牌。公开内容包括匿名编号、种子、规则、操作、提交时间、验算成绩。用户手动导出的私有进度还包括对手，不能用作联网投稿。

## 5. 边界与版本

当前实现适合单机与小范围自建榜。SQLite 和回放校验使用单进程，查询在同组内排序。代理后连接地址会合并，按实际访问量在可信入口做独立限流。未启用外部账户、真人身份验证、反抄袭、付费或实时匹配。验分能证明成绩由合法指令产生，无法证明操作者、策略独创性或一次性游玩。对局提交后服务内可供他人下载。

更改经济结算、赛季起点、记分或参赛合法性时，应同步客户端和服务器并更新 src/competition/seasons.ts 的 RULES。旧分组保留在数据库中，当前进程只接受和读取当前规则。分别运行旧版本程序才能按原口径复现历史榜。用 `node --import tsx scripts/competition/freeze.ts` 检查官方策略。只有有意更新赛季版本时才使用 --write 重建两份冻结指令。
