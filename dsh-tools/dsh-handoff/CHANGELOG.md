# 变更记录

## 0.1.7 — 2026-12-15

### 适配

- **已在 DSH 0.3.0-rc.2（2026-12-14 版）上验证通过**：会话文件仍是 `session.v4.jsonl.zstd`（header `version: 4`，新增的
  `isSeeded` / `delegationDepth` / `agentPreset` 字段原样保留，`rebuildSession` 只改 `cwd`）；`workspace.json` 仍是
  unit v2；`session_projcache` 逐会话文件在 `storages/session_projcache/sessions/<id>.json`，格式化器按原路径读。
- 插件注册的四个槽位（`settings.section`、`sidebar.footer.action`、`shell.overlay`、
  `sidebar.workspaces.session.row.action`）在 0.3.0-rc.2 上都存在，四个注册均为 active。
- `status`：56 个会话、0 个读不了、8 个未归属、0 个路径不自洽；单元测试 24 条全过。
- 无代码改动；这一版只是把验证结论写进版本号与文档。

## 0.1.6 — 2026-11-28

### 修

- **`config` 在 macOS/Linux 上也打印 Windows 的拉起命令**（`schtasks /run /tn DSH021-Web`）。
  第一次配置的人会看到一条自己机器上根本跑不通的命令。现在按平台显示：非 Windows 直接写
  「只在 Windows 上支持；这台机器接收时需要你手动拉起」。
  这是按站点页面上那段「用一段提示词装好它」逐步走一遍时发现的——文档里写着 macOS 要手动启停，
  工具的 `config` 输出却还在讲 Windows 的计划任务。
  `bin/dsh-handoff.mjs`。

## 0.1.5 — 2026-11-28

### 修

- **导入失败也写 `status=ok`**，导致幂等守卫把失败当成功，同一张票再也进不去。
  脚本原先只看「端口回来了没有」，不看 `apply` 的退出码。现在按退出码写
  `status=ok` / `status=apply-failed`。实测：0.1.4 上第一次 apply 失败（退出 2），
  结果文件仍是 `status=ok`，第二次直接被守卫跳过，一次都没真正执行。
  `src/restart.mjs`。

## 0.1.4 — 2026-11-28

### 修

- **`apply` 不读配置里的 `cwdMap`**（0.1.3 只修了 `plan`）。影响面比看起来大：
  `receive` 发现服务在跑时，交给一次性脚本的命令只有 `apply <票> --home <home> --yes`，
  映射只能从配置里来。所以「服务在跑 → 自动停服导入」这条路在 0.1.3 上必然失败，
  报「来源 cwd … 映射表里没有对应项」，退出码 2，而且什么都不写（plan 阶段就退）。
  实测就是 Windows 收 mac 那张票时挂在这里。`bin/dsh-handoff.mjs` cmdApply。
- 用临时 home 端到端验证过：`apply` 不带 `--map`，靠配置里的映射把 `/Users/...` 导成
  `--C-Users-...-kb--/session-.../session.v4.jsonl.zstd`，附件也带过去了（新增 1）。

## 0.1.3 — 2026-11-28

### 修

- **git 推送在部分代理下被 reset**（实测：`Recv failure: Connection was reset`，同一网络里
  `ls-remote` 正常、`push` 失败）。现在联网命令（fetch/push/pull/ls-remote）失败且错误看起来像
  传输问题时，自动换 `-c http.version=HTTP/1.1` 重试一次。只重试一次，不掩盖真正的冲突或认证错误。
  `src/gittransport.mjs`。
- 0.1.2 的压缩包已由本版取代；0.1.2 的三处修复都在里面。

## 0.1.2 — 2026-11-28

macOS 侧实测反馈的三处，都是「在 Windows 上测不出来」的问题。

### 修

- **陈旧的 `session.lock` 被当成「服务在跑」**。POSIX 上 DSH 用 flock 加锁，进程退出后
  `session.lock` 文件留在原地（0 字节）。0.1.1 只要看到文件就拦，导致 mac 上正常停掉的服务
  仍然写不进去。现在用一次 `lsof -F n -- <所有锁路径>` 问「有没有进程真的持有」，分三种结果：
  持有（拦）／无人持有（放行，只在输出里提一句「N 个陈旧锁」）／查不出来（报 unknown，不猜）。
  `src/probe.mjs` 重写：`collectLockFiles` / `probeLocksWithLsof` / `probeLiveDsh`，
  锁探测可注入（测试用）。
- **`apply` 不认 `--i-stopped-dsh`**（只有 `receive` 认）。现在 `apply` 也认，并且在探测受限时
  会打印「探测受限：…」，而不是静默放行或静默拦下。`bin/dsh-handoff.mjs`。
- **`apply` 导入后不写回执**。直接 `apply` 一个仓库里的票时，发送方永远看到「等待接收」。
  现在导入成功后，如果包目录就是 `<mailbox>/outbox/<设备>/<票号>`，会补写 `.receipt-<设备>.json`
  并登记已处理。`bin/dsh-handoff.mjs`（`ticketContext`）。

### 说明

- 0.1.1 发过去的那张测试票是**空会话**（`session-08c86c04`，8 帧全是预设切换，没有一条对话），
  所以 mac 侧「会话在列表/标题/历史/fork」四条里只过了「无遗留待接收」。那不是导入机制的问题，
  是样本选错了——我选它只因为文件小，没验内容。0.1.2 之后另发一张有真实对话的票。

## 0.1.1 — 2026-11-28

macOS 侧在第 5 步 plan 卡住后修的跨平台 bug，外加几处对不上说明的地方。

### 修

- **包内路径不认反斜杠**（macOS 上 verify / plan 报「缺文件」）。Windows 打包写进
  manifest 的 `relPath` 是 `sessions\--C-...--\session-x\session.v4.jsonl.zstd`，POSIX 上
  `path.join` 把 `\` 当普通字符，拼出来的路径不存在。
  - 新增 `splitRelPath` / `resolveBundlePath`（`src/bundle.mjs:38`、`:49`）
  - `verifyBundle` 改用 resolver（`src/bundle.mjs:228`）
  - `planImport` 改用 resolver（`src/apply.mjs:48`）
  - 新打包的 manifest 一律存 posix 风格（`src/bundle.mjs:181`），旧包靠 resolver 兼容
- **`config.json` 会被提交进中转仓库**：设备名、端口、映射表属于本机配置。加入本地排除表
  （`src/gittransport.mjs:24`），并在仓库里补了 `.gitignore`，两条路都挡一遍。

### 加

- `plan` / `apply` 打印落点路径（`bin/dsh-handoff.mjs:229`、`:275`），一眼能看出
  `--Users-...--/session-x/session.v4.jsonl.zstd` 这一串对不对。
- `restart` 默认值按平台给：Windows 是 `auto`，其它平台 `manual`
  （`src/config.mjs:28`），不再给一个做不到的默认承诺。

### 说明

- `sync` / `pull` / `prune`、`inbox` 自动 `pull`、回执（`.receipt-<设备>.json`）、设备记录，
  这些在 0.1.0 之后的开发版里已经存在，0.1.0 那个压缩包没有。本次统一发 0.1.1。
- 版本号统一为 0.1.1：`package.json`、`plugin/package.json`、压缩包名。

## 0.1.0 — 2026-11-27

首个可分发包：status / pack / verify / plan / apply / config / send / inbox / receive，
面板（设置页 + 底栏胶囊 + 会话行按钮），Windows 侧自动停服务→导入→拉起。
