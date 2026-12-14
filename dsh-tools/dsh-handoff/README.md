# dsh-handoff

把 DSH 会话从一台机器搬到另一台接着用。跨 Windows / macOS 时，会话文件里的 `header.cwd` 是绝对路径，DSH 用它推导该放哪、归哪个工作区；推导不出来就当损坏或游离在工作区外。这个工具改这几处，别的不动。

零第三方依赖，Node.js 22.15 或更高（用到内置 zstd）。

## 面板（已装进 web profile）

三个入口，各管一件事：

| 入口 | 位置 | 什么时候出现 |
| --- | --- | --- |
| 设置页 | 设置 → 接力 | 一直在。查状态、看已发出的票、接收 |
| 底栏胶囊 | 侧栏底部 `⇄ N 个待接收` | 有待接收 / 上次失败 / 刚收完（10 分钟内） |
| 会话行按钮 | 会话行悬停的 `⇄` | 悬停就有。点一下把这个会话投出去 |

常驻入口放设置页，底栏只做通知——两头都占会变成噪音，只留通知又会找不到。

面板是薄壳：Host 半边把 `/dsh-handoff/state|send|receive` 三个路由挂在本机 Web 服务上，逻辑全部调用 `src/` 里的同一套函数，不复制一份。路由只服务回环地址，绑到局域网时返回 403。

装的是本地链接（`plugin_manager install_bundle` 指向这个目录），改 `plugin/client.js` 刷新页面就生效。

## 命令

```bash
# 看本机有什么
node bin/dsh-handoff.mjs status

# 本机配置（设备名、中转目录、服务端口、怎么重启服务）
node bin/dsh-handoff.mjs config
node bin/dsh-handoff.mjs config --device my-pc --mailbox "D:\OneDrive\dsh-handoff" --port 2081 \
    --start "schtasks /run /tn DSH021-Web" --map ./map.json

# 发
node bin/dsh-handoff.mjs send --ids session-a,session-b          # 或 --cwd <路径> / --all
node bin/dsh-handoff.mjs send --all --to my-mac

# 收
node bin/dsh-handoff.mjs inbox                                   # 有哪些票、上次接收结果
node bin/dsh-handoff.mjs receive --all --yes                      # 收最早的一张
node bin/dsh-handoff.mjs receive 20261127072842-714386d5 --yes    # 收指定的
```

低级命令（手工搬包时用）：`pack --out <目录>` / `verify <目录>` / `plan <目录>` / `apply <目录> --yes`。

`--home` 指定另一个 DSH 目录，默认 `$DSH_HOME`，再退回 `~/.dsh`。

## 传输：私有 git 仓库

中转目录就是一个 git 仓库（当前：`https://github.com/FindSomeSkills/dsh-handoff-mailbox`，**私有**）。

```bash
node bin/dsh-handoff.mjs sync      # 提交 + 拉 + 推（不 force、不 reset）
node bin/dsh-handoff.mjs pull      # 只拉
node bin/dsh-handoff.mjs prune     # 看过期的票，加 --yes 才删，删完记得 sync
```

`inbox` 和 `receive` 会自己先拉一次——离线时拉取失败只提示一句，不影响收发本机已有的票。

会冲突的只有共享内容（票），而一张票只由发送方写；本地状态 `seen.json` / `devices.json` 用 `.git/info/exclude` 排除（不是 `.gitignore`：那个要提交，两台机器各自 init 会在合并时撞「双方都新增同一文件」）。

git 的硬规矩写死在代码里：不 `--force`、不 `reset --hard`、不 `rebase`；拉取只 fast-forward，真分叉才普通 merge，冲突自动 `merge --abort` 并如实报错，不留半截状态。每次提交带自己的身份（`dsh-handoff <handoff@localhost>`），不依赖本机 git config。

**仓库必须是私有的**：里面是会话字节原文，公开等于把对话内容发出去。

## 也可以用一个文件夹

不想用 git 就把 `mailboxDir` 指到一个同步盘目录（OneDrive / iCloud / 坚果云），tool 不关心传输层，只认目录结构。

## 传输：一个文件夹

中转目录（默认 `~/.dsh/handoff`，建议指向同步盘）里的结构：

```
<mailbox>/
  outbox/<设备>/<时间戳>-<随机>/
      envelope.json     谁发的、发给谁（空=广播）、几个会话
      manifest.json     包清单
      sessions/…        原字节
      attachments/…     附件
  seen.json             本机处理过的票
```

谁写进 `outbox/<自己>/`，别的设备扫别人的目录。同一台机器看不到自己发的票。半截的票（没有 `envelope.json`）直接跳过，不会写坏东西。

## 接收时服务在跑：交给独立进程

`config.restart = auto`（默认）时，`receive` 不会自己去停服务——它正跑在那个宿主里，停了就是自杀。它做的是：

1. 生成一个一次性的 cmd 脚本
2. 登记成计划任务 `DSH-Handoff-Receive` 并立即 `/run`
3. 立刻返回，界面告诉你「几秒后会断一下」

由任务计划程序执行的脚本按顺序做：按端口找宿主进程 → `taskkill /T /F` → 等端口释放 → `apply` → 登记票号 → **脱离启动**服务 → 等端口回来 → 写结果 → 删掉自己这个任务。

结果落在 `<DSH_HOME>/handoff/last-receive.json`：

```
status=ok
ticket=20261127072842-714386d5
applyExit=0
http=401
```

`restart = manual` 时不安排，只打印「先停掉它，再跑 apply」。

探测端口上有没有宿主分三种结果：**找到进程号 / 查过没有 / 查不出来**。最后一种不能当成「没在跑」——那会在服务运行时直接写文件，而 workspace.json 是整文件写，写进去会被宿主下一次保存覆盖。查不出来时工具拒绝写入，要求你先停 DSH 再带 `--i-stopped-dsh` 重跑。macOS 上自动拉起还没实现，服务在跑时只提示你手动停。

三条从实测里学来的约束，都写进代码了：

- **启动服务必须脱离**（`start "" /b`），否则启动命令一阻塞，脚本就停在那一行，结果文件和自删都轮不到执行。
- **不能给启动命令加输出重定向**。`start /b` 的子进程会继承句柄，被拉起的服务会一直占着日志文件，之后所有 `>> 日志` 全部「文件被占用」，连删任务那行都跑不到——任务就会永久留在计划任务列表里。
- **每张票一个日志文件**（`receive-<票号>.log`）。共用一个文件时，后启动的实例写不进去。
- 脚本开头有幂等检查：同一张票已经 `status=ok` 就只删任务退出。万一任务的触发时间到了又跑一次，也不会白重启一轮服务。

## 导入时改 header 的规矩

会话文件是多帧 zstd 拼接，**第一帧必须恰好一行** header（唯一换行在末尾）。违反这条不会报错，会话会从列表里消失——在 Windows / DSH 0.2.2-rc.5 上实测过。

改写只做三件事：解第一帧、只替换 `"cwd"` 的字符串值、重新压成独立一帧，后面所有正文帧的字节原样拼回去（断言：帧数不变、正文逐字节相同）。

## 同 id 冲突

会话日志是 append-only，判新旧不看时间戳，看帧：

| 情况 | 判定 | 处理 |
| --- | --- | --- |
| 字节相同 | identical | 跳过 |
| 本地是来件的前缀（来件更长） | local-prefix | 用更长的来件 |
| 来件是本地的前缀（本地更长） | incoming-prefix | 保留本地 |
| 同一帧内容不同 | diverge | 本地不动，来件另存 `.incoming-<时间戳>` |

真分叉不合并。两份内容没有可靠的先后关系，猜错就是丢数据。

## 附件与工作区

附件内容寻址，`attachments/v1/{file-objects,objects,files}/<哈希前两位>/<哈希>`。三个子目录历史上都用过，找的时候三处都查；写统一进 `objects/`，同一个哈希不会重复拷。

工作区只做「加 id」：不新建、不改标题。写前备份成 `.bak-handoff-<时间戳>`，临时文件再改名。找不到 path 对得上的工作区就跳过并报出来。

注意：全新的 DSH 目录首次启动会按 cwd 自动 bootstrap 工作区并认领会话（实测 3 条全部自动归位），所以「写 sessionIds」在**已经有数据的机器**上才必需——第二台机器的真实情形。

## 已验证（2026-11-27，本机 Windows，DSH 0.2.2-rc.5）

- `status` 真机：36 个会话、0 个读不了、8 个未归属、0 个路径不自洽
- `send` 两个真会话 → 包落到 `~\.dsh\handoff\outbox\DESKTOP-UOTSEKL\<票号>\`
- `receive` 打到临时 DSH 目录（映射到另一个真实目录）：**完整跑通一次自动重启**
  - `stop pid=15876` → `apply exit=0` → `已登记票` → `start detached` → `OK http=401` → 计划任务自删
  - 结果文件 `status=ok / applyExit=0 / http=401`
  - 票进 `seen.json`，会话文件落地，服务端口恢复
- 单元测试 16 条全过（`node --test test/handoff.test.mjs test/transport.test.mjs`）

## 已验证（2026-12-15，DSH 0.3.0-rc.2，2026-12-14 发布）

- 会话格式仍是 v4（`session.v4.jsonl.zstd`，header `version: 4`）：新增的 `isSeeded` / `delegationDepth` / `agentPreset` 字段原样保留，只改 `cwd`
- `workspace.json` 仍是 unit v2；`session_projcache` 为逐会话文件（`storages/session_projcache/sessions/<id>.json`）
- 插件槽位 `settings.section` / `sidebar.footer.action` / `shell.overlay` / `sidebar.workspaces.session.row.action` 都在，四个注册都是 active
- `status` 真机：56 个会话、0 个读不了、8 个未归属、0 个路径不自洽
- 单元测试 24 条全过

## 还没做

- **停服窗口里的诊断**：apply 失败时只能事后翻 `receive-<票号>.log`。要加一条：停服前先把
  计划（每张票的目标 cwd、落点、映射命中哪一条）写进日志，这样挂在哪一步一眼可见。
  （2026-11-28 用户确认要加，排在下一次改动。）

- 冲突的「两张卡选一张」：现在分叉时只在命令行里报出来，面板上还看不到。
- 把发送动作也放进会话的「...」菜单（无悬停设备看不到行内按钮）。
- macOS 侧的拉起方式（`launchctl` / 手工），现在只实现了 Windows 的计划任务。
- 附件只在合成数据和单个真会话上验过，5.4 GB 大库没跑。

## 不做的事

- 不读、不写、不打包 `.credentials.yaml`
- 不新建工作区、不改工作区标题
- 不自动删任何东西（分叉的旧版本一直留着）
- 不同步 `session.lock`、`*.tmp-handoff` 这类运行时文件
- 不替用户决定「哪份更新」
