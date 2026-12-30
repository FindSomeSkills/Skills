// dsh-todo-bar 插件介绍页。事实来源：插件自身源码与 26 项测试。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const TODO_BAR_PAGE = {
  'plugins/dsh-todo-bar': {
    en: {
      title: 'dsh-todo-bar — a todo bar you never have to open',
      desc: 'A floating todo list pinned over the DeepSeek Harness interface. Drag it anywhere, it remembers. Shows today\'s date, what is left, and the scheduled tasks the host already has queued.',
      h1: 'dsh-todo-bar',
      cite: 'A todo bar that floats over the interface. You do not open it — it is already there. Drag it anywhere, double-click to reset, collapse it to a single line when it is in the way.',
      lead: [
        '**Every other todo plugin in this ecosystem asks you to click a sidebar icon first.** That is one decision too many when the point is to remember something.',
        '**This one lives in the overlay layer.** Open any session, it is on screen. **Drag it to a corner you are not using, and it stays there across restarts.**',
      ],
      sections: [
        S('What it shows', [
          'Three things, in one 360px card: today\'s date and weekday, how many manual items are still open, and the scheduled tasks the host has queued for today.',
          '**Scheduled tasks sit in the same card as your own list** — no other plugin in this ecosystem does that. They are read-only: they belong to the scheduler, and the bar only shows what today is already committed to, **so you stop double-booking yourself.**',
        ]),
        S('Adding an item takes one line', [
          '**There is no separate time field.** Write the clock time at the start and it is pulled out:',
          '`09:30` and `9:30` both work, so does the Chinese colon `9：30`. A single-digit hour is normalized to two digits so sorting stays correct.',
          '**Times that cannot exist are not treated as times.** `10:99` and `25:00` stay in the body text where you can see them, instead of silently corrupting the sort order.',
        ], '09:30 submit the GSC entries\n08:00 head out\nbuy milk'),
        S('Finishing something removes it', [
          '**Tick the box and the row disappears after 0.9 seconds.** Scheduled tasks behave the same way — they leave the list once they run. **A list that keeps its finished rows turns into an archive nobody reads.**',
        ]),
        S('Crossing midnight', [
          '**At local midnight the whole of yesterday moves into an archive** (last 30 days kept on disk), and **only the unfinished items are carried into the new day**, tagged with the date they came from.',
          'Finished items do not follow you forward. Yesterday is yesterday.',
        ]),
        S('The model can read and write it', [
          'A `daily_brief` tool is registered against the same file the bar renders, so the two can never disagree.',
          'Ask the agent to add something and it lands on the bar. Ask what is left and it reads the same list you are looking at.',
        ], 'ops: list / add / toggle / edit / remove / clearDone'),
        S('Where the data lives', [
          '`$DSH_HOME/dsh-todo-bar/state.json`, default `~/.dsh/dsh-todo-bar/state.json`.',
          'One file, shared by every profile and every browser pointed at this host. Writes go through a temporary file and a rename, so a crash mid-write cannot leave a half-written document. A damaged file is renamed to `state.json.corrupt-<timestamp>.bak` and replaced with an empty day.',
        ]),
        S('Privacy', [
          'Nothing leaves the machine. No account, no network call, no telemetry. Scheduling data is read from the host\'s own store and never written back.',
        ]),
                S('Install: one command', [
          '**Two ways, pick one.** This section is the command you run yourself; the next one is the same job written as a prompt for DSH.',
          'DSH installs plugins through pnpm, whose `minimumReleaseAge` policy can resolve an older version, so read the latest number first and pin it. **Restart the host afterwards** — the route, the tool and the client bundle all register at startup.',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-todo-bar@<the version printed above>`),
        S('Let DSH install it', [
          'Paste this into DSH. **It checks the prerequisites, installs the pinned version, verifies what landed on disk, restarts the host and tells you what to look for.** It needs registry.npmjs.org and github.com; if either is unreachable it stops instead of changing anything else.',
        ], `Install the DSH plugin dsh-todo-bar, in this order, and stop at the first failure with the exact error:
1. Check node -v is 20 or newer and git --version works.
2. Read the latest version (it prints one number; note it):
node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. Run: dsh plugin --profile web add dsh-todo-bar@<the version from step 2>
4. Read ~/.dsh/profiles/web/node_modules/dsh-todo-bar/package.json and confirm the version matches step 2.
5. Restart the host: on Windows stop DSH021-Web and start it again; on macOS run launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
6. Open http://127.0.0.1:2081 and force-reload (Ctrl+Shift+R on Windows, Cmd+Shift+R on macOS), then confirm the plugin is on screen.
Do not use npm view: npm can refuse with EBADDEVENGINES. Needs registry.npmjs.org and github.com. If either is unreachable, stop and report the error.`),
        S('Upgrading: one command', [
          '**There is no auto-update.** The install pins an exact version and DSH has no updater daemon, so nothing changes until you run a command. That is deliberate: the plugin runs inside the host process, and swapping files under a live process leaves half the routes on the old code.',
          'Read the latest version, install it pinned, then restart the host (Windows: stop DSH021-Web and start it again; macOS: `launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web`).',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-todo-bar@<the version printed above>`),
        S('Upgrading: let DSH do it', [
          'Same job as a prompt, if you would rather not run the commands yourself.',
        ], `Upgrade the DSH plugin dsh-todo-bar:
1. Read the current version: cat ~/.dsh/profiles/web/node_modules/dsh-todo-bar/package.json | grep '"version"'
2. Read the latest version:
node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. If they are equal, say "already current" and change nothing.
4. Otherwise run dsh plugin --profile web add dsh-todo-bar@<version from step 2>.
5. Read the version on disk again and confirm it changed.
6. Restart the host: on Windows stop DSH021-Web and start it again; on macOS run launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
7. Open http://127.0.0.1:2081, force-reload, and confirm the plugin still works.
Do not use npm view: npm can refuse with EBADDEVENGINES. Needs registry.npmjs.org. If it fails, stop and show the exact error.`),
S('Requirements', [
          'DeepSeek Harness `>= 0.2.0-rc.1` for the `shell.overlay` slot and `ctx.webServer`. A Web profile is required: CLI-only profiles have no web server, so the browser half has nothing to render into.',
          'No platform code. Windows, macOS and Linux run the same file; the interface language follows whatever DSH is set to.',
          'The Desktop client is untested. The slot tree is probably the same, but "probably" is not "verified", so it is not claimed.',
          'Checked on DSH 0.2.2-rc.5, 0.3.0-rc.5 and 0.4.0-rc.1 on 2026-12-28: the web profile mounted the plugin with no page or console errors, and its host routes worked.',
          'On 2026-12-30, version 0.2.5 on DSH 0.4.0-rc.2: the live Web profile rendered the bar, and all 13 checks in `scripts/verify.mjs` passed (unit tests, HTTP routes, add/edit/toggle/remove, schedule aggregation, midnight rollover, corruption recovery and atomic writes).',
        ]),
        S('What it deliberately does not do', [
          '**No reminders** — DSH already schedules work, and a second reminder system would fight it.',
          'No categories, no Gantt charts, no time tracking, no Markdown view. Those exist in other plugins and this one is not trying to replace them.',
          'No history browser. The archive keeps 30 days on disk, but the bar does not render past days: reading old lists is a different job from remembering today.',
        ]),
      ],
      faq: [
        { q: 'Where is it on screen after install?', a: 'Bottom-right of the window, floating above the interface. If you do not see it, the client bundle is cached — force reload the page with Ctrl+Shift+R.' },
        { q: 'Can I move it somewhere less annoying?', a: 'Yes. Drag the title bar anywhere on screen; the position is saved and restored on the next load. Double-click the title bar to send it back to the corner.' },
        { q: 'Why do I only see some of my scheduled tasks?', a: 'Only today\'s are listed, because a list of ten future tasks buries what you have to do now. The footer tells you the total and when the next one fires.' },
        { q: 'Does it work if I use several browsers?', a: 'Yes for the data — it lives on the host, so every browser sees the same list. The window position is per browser, stored where that browser can read it.' },
        { q: 'What happens to my list if I switch language?', a: 'Nothing. The interface text changes, the data does not. Language follows the DSH setting; the plugin does not keep its own language preference.' },
      ],
      related: ['guides/mcp', 'guides/skills', 'guides/subagent'],
    },
    zh: {
      title: 'dsh-todo-bar — 一条不用打开的待办栏',
      desc: '浮在 DeepSeek Harness 界面上的待办条。能拖到任何位置并记住，显示今天的日期、还剩几项，以及宿主里已经排好的自动化任务。装插件，当前窗口就有。360px 卡片并排显示日期、待办和自动化任务；时间写在待办开头，跨零点只带未完成项过去，数据在 ~/.dsh/dsh-todo-bar/state.json。',
      h1: 'dsh-todo-bar',
      cite: '一条浮在界面上的待办条。你不用打开它，它一直在。拖到任何位置都行，双击归位，挡事的时候收起来只剩一行。',
      lead: [
        '**这个生态里其他待办插件都要先点一下侧栏图标。** 当目的就是「别忘事」的时候，多这一步就是多余的一步。',
        '**这个挂在浮层上。** 随便开哪个会话，它都在屏幕上。**拖到你不用的角落，重启也还在那儿。**',
      ],
      sections: [
        S('它显示什么', [
          '![浮在会话上方的待办条](/images/dsh-todo-bar.png)',
          '一张 360px 的卡片里放三样：今天是几号星期几、手动待办还剩几项、宿主今天排了哪些自动化任务。',
          '**自动化任务和你自己的清单摆在同一张卡里**——这个生态里没别人做。它们是只读的：归 DSH 的定时器管，这条栏只负责让你看见今天已经承诺了什么，**避免自己跟自己撞车**。',
        ]),
        S('加一条只用一行', [
          '**没有单独的时间输入框。** 把时间写在开头，它自己摘出来：',
          '`09:30` 和 `9:30` 都认，中文冒号 `9：30` 也认。一位数的小时会被补成两位，否则排序会错。',
          '**不存在的时间不当时间处理。** `10:99`、`25:00` 原样留在正文里让你看见，而不是悄悄把排序搞乱。',
        ], '09:30 提交 GSC 10 条\n8:00出去玩\n买牛奶'),
        S('做完就消失', [
          '**勾上复选框，0.9 秒后这一行自己没了。** 自动化任务也是这个行为——跑完就不在列表里。**留住已完成条目的清单，最后都会变成没人看的档案。**',
        ]),
        S('跨零点怎么处理', [
          '**本地零点一到，昨天整份进归档**（磁盘上留最近 30 天），**只有没做完的带进新的一天**，并标上它从哪天来的。',
          '做完的不会跟过来。昨天就是昨天。',
        ]),
        S('模型也能读写', [
          '注册了一个 `daily_brief` 工具，和界面用的是同一份文件，两边不可能对不上。',
          '让 agent 加一条，它就出现在栏上；问它还剩什么，它读的就是你正在看的这份。',
        ], '操作：list / add / toggle / edit / remove / clearDone'),
        S('数据在哪', [
          '`$DSH_HOME/dsh-todo-bar/state.json`，默认 `~/.dsh/dsh-todo-bar/state.json`。',
          '一个文件，所有 profile、所有连到这台机器的浏览器共用。写入走临时文件 + rename，写到一半断电不会留下半个 JSON。文件坏了会改名成 `state.json.corrupt-<时间戳>.bak` 再重建空清单。',
        ]),
        S('隐私', [
          '什么都不出这台机器。不需要账号、不发网络请求、没有埋点。定时任务数据只从宿主自己的存储里读，不写回去。',
        ]),
                S('安装：一条命令', [
          '**两种装法，二选一。** 这一节是你在终端里自己敲的命令；下一节把同样的事写成了给 DSH 的提示词。',
          'DSH 用 pnpm 装插件，它的 `minimumReleaseAge` 策略可能解析成旧版本，所以先读最新版本号再写死安装。**装完要重启宿主**——路由、工具和客户端 bundle 都在启动时注册。',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-todo-bar@<上面打印的版本>`),
        S('让 DSH 装：把这段发给它', [
          '把这段发给 DSH。**它会检查前置条件、装写死的版本、核对磁盘上的版本、重启宿主，再告诉你该看什么。** 需要能访问 registry.npmjs.org 和 github.com；不通就停下，不会去改别的配置。',
        ], `帮我安装 DSH 插件 dsh-todo-bar，按顺序做，哪一步失败就停下把原文报给我：
1. 检查 node -v 是否 20 或更高，git --version 是否可用；
2. 查最新版本（会打印一个版本号，记下来）：
node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. 执行 dsh plugin --profile web add dsh-todo-bar@<第 2 步打印的版本>
4. 读 ~/.dsh/profiles/web/node_modules/dsh-todo-bar/package.json，确认 version 与第 2 步一致；
5. 重启宿主：Windows 停掉 DSH021-Web 再启动；macOS 执行 launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web；
6. 打开 http://127.0.0.1:2081 强刷页面（Windows Ctrl+Shift+R / macOS Cmd+Shift+R），确认插件出现在界面上。
不要用 npm view：npm 可能因为 devEngines 报 EBADDEVENGINES。需要能访问 registry.npmjs.org 和 github.com；网络不通就告诉我。`),
        S('升级：一条命令', [
          '**没有自动升级。** 安装写死精确版本，DSH 也没有更新守护进程；你不敲命令，版本不会变。这是有意的：插件跑在宿主进程里，运行中替换文件会让一半路由停在旧代码上。',
          '先读最新版本，写死安装，再重启宿主（Windows 停掉 DSH021-Web 再启动；macOS 执行 `launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web`）。',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-todo-bar@<上面打印的版本>`),
        S('升级：让 DSH 做', [
          '同样的活，写成提示词，不想自己敲命令就用这段。',
        ], `帮我升级 DSH 插件 dsh-todo-bar：
1. 读当前版本：cat ~/.dsh/profiles/web/node_modules/dsh-todo-bar/package.json | grep '"version"'
2. 查最新版本（会打印版本号）：
node -e "fetch('https://registry.npmjs.org/dsh-todo-bar/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. 两者相同就告诉我「已是最新」，不要动任何文件；
4. 不同则执行 dsh plugin --profile web add dsh-todo-bar@<第 2 步的版本>；
5. 再读一次磁盘版本，确认已变；
6. 重启宿主：Windows 停掉 DSH021-Web 再启动；macOS 执行 launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
7. 打开 http://127.0.0.1:2081 强刷页面，确认插件还能正常用。
不要用 npm view：npm 可能因为 devEngines 报 EBADDEVENGINES。需要能访问 registry.npmjs.org；失败就停下把原文给我。`),
S('运行要求', [
          '需要 DeepSeek Harness `>= 0.2.0-rc.1`，因为要用 `shell.overlay` 插槽和 `ctx.webServer`。必须是 Web profile：纯命令行的 profile 没有 web server，浏览器那一半无处可挂。',
          '没有平台相关代码。Windows、macOS、Linux 跑的是同一份文件；界面语言跟随 DSH 的设置。',
          'Desktop 客户端没测过。插槽树大概率一样，但「大概率」不等于验证过，所以不写支持。',
          '已在 2026-12-28 按 DSH 0.2.2-rc.5、0.3.0-rc.5、0.4.0-rc.1 复核：web profile 正常挂载插件，页面与控制台无报错，宿主路由工作正常。',
          '2026-12-30 在 DSH 0.4.0-rc.2 上复测 0.2.5：实机 Web profile 正常渲染待办栏，`scripts/verify.mjs` 的 13 项全过（单元测试、HTTP 路由、增改勾删、计划任务聚合、跨天归档、损坏恢复、原子写入）。',
        ]),
        S('它刻意不做什么', [
          '**不做提醒。** DSH 自己会排任务，再加一套提醒只会打架。',
          '不做分类、不做甘特图、不做耗时统计、不做 Markdown 视图。这些别的插件都有，这个不打算替代它们。',
          '不做历史浏览。归档在磁盘上留 30 天，但界面不渲染过去的日期：翻旧账和记住今天是两件事。',
        ]),
      ],
      faq: [
        { q: '装完在屏幕哪儿？', a: '窗口右下角，浮在界面之上。如果没看到，多半是客户端 bundle 被缓存了，按 Ctrl+Shift+R 强制刷新。' },
        { q: '能挪到不碍事的地方吗？', a: '能。按住标题栏拖到屏幕上任何位置，位置会存下来，下次打开还在。双击标题栏回到角落。' },
        { q: '为什么只看到一部分自动化任务？', a: '只列今天到期的。未来十条全摆出来会把今天真正要做的埋掉。底部那行写了总数和下一个什么时候触发。' },
        { q: '换浏览器数据还在吗？', a: '数据在，它存在宿主上，哪个浏览器看到的都是同一份。窗口位置是每个浏览器各自的，存在本地。' },
        { q: '切换语言，清单会变吗？', a: '不会。变的是界面文字，数据不动。语言跟随 DSH 的设置，插件不存自己的语言偏好。' },
      ],
      related: ['guides/mcp', 'guides/skills', 'guides/subagent'],
    },
  },
};
