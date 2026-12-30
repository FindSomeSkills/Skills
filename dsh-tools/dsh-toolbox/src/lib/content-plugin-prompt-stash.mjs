// dsh-prompt-pocket 插件介绍页。事实来源：插件源码、三套测试与重启后的实测。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const PROMPT_STASH_PAGE = {
  'plugins/dsh-prompt-pocket': {
    en: {
      title: 'dsh-prompt-pocket — a prompt pocket that floats in the corner',
      desc: 'A 24px dot in the corner of DeepSeek Harness. Ctrl+Shift+S saves the draft you were already typing; a click drops a saved prompt back at the caret. It adds nothing to the layout.',
      h1: 'dsh-prompt-pocket',
      cite: 'A pocket, not a library. One 24px dot, save with one keystroke, insert at the caret, and a generator that turns a rough note into a DSH prompt.',
      lead: [
        '**Automatic sync across any number of machines.** Save a prompt on the desktop, open the laptop, and it is there — no upload button, no export file. A private git repository carries it; **a public repository is refused before sync can be turned on**.',
        '**Nothing new appears in the layout.** No sidebar entry, no chip row above the composer, no panel that shifts the conversation. The dot floats, and it drags.',
        '**Saving never opens a dialog.** Press `Ctrl+Shift+S` and the draft you were already typing is kept — no copy, no paste, no title, no tags.',
      ],
      sections: [
        S('Any number of machines, synced automatically', [
          '**Automatic, not a button.** A change is pushed three seconds later; open the panel and it has already pulled. No upload, no export file, no “send to device”. **It happens in the background without interrupting typing, and a failure turns the footer red instead of failing silently.**',
          'This is the case it is built for: a desktop at home, a laptop at work, a Mac in another room, maybe a spare machine you only open once a month. **Each one points at the same private repository and keeps a full copy**, so the pocket you saved to at noon is on the machine you open at night, without thinking about it.',
                    '**Any number of devices.** Each machine points at the same private repository and keeps a full copy. Two, five, ten — nothing counts devices, and there is no server of ours in the middle.',
          '**The cadence, precisely.** Push three seconds after a change. Pull at launch, when the panel opens and the last sync is older than 30 seconds, and every five minutes. Worst case while idle: five minutes. Open the panel and it is current.',
          '**What travels:** the prompt text, its title, which drawer it belongs to (General, or a specific project), how often it was used, the previous version kept by ✦, and deletions.',
          '**What stays local:** the dot’s position, the repository URL and the git credential. Window placement is per browser, not per account.',
          '**Deletion is a tombstone.** `{"id":…,"deletedAt":…}` replaces the prompt, so the other machines delete it instead of merging it back. Tombstones are pruned after 90 days.',
          '**Same prompt edited on two machines:** the newer `updatedAt` wins, and a deletion beats an edit made before it. No merge dialog, because a dialog on every device is how a pocket becomes a chore.',
          '**Backup and restore are not a second way to sync.** Sync needs git and a network; a backup is one standalone JSON file — for a machine without git, for a safety copy before you first enable sync, and for the day sync itself goes wrong.',
          '**A public repository is refused.** Before enabling sync the plugin asks GitHub whether the repository is visible: a 200 stops it, a 404 (private) lets it through.',
        ]),
        S('What it looks like', [
          '![The prompt pocket open over a session: a search box, two drawers, one saved prompt and the floating dot](/images/dsh-prompt-pocket.png)',
          'A 320px card: one search box, two drawers, one line per prompt, and a 24px dot you can drop anywhere on screen. **The dot does not take part in layout** — it sits in a fixed overlay, so opening it never reflows the conversation.',
          'Open it with `Ctrl+Shift+P` or the dot. Type to filter; `Enter` puts a prompt at the caret, and `Alt+Enter` replaces the whole draft. To save what is in the composer, press `Ctrl+Shift+S` while typing, or click **Save current input** at the top of the panel. Either saves the selected text if there is a selection, otherwise the whole draft.',
        ]),
                S('Install: one command', [
          '**Two ways, pick one.** This section is the command you run yourself; the next one is the same job written as a prompt for DSH.',
          'DSH installs plugins through pnpm, whose `minimumReleaseAge` policy can resolve an older version, so read the latest number first and pin it. **Restart the host afterwards** — the route, the tool and the client bundle all register at startup.',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-prompt-pocket@<the version printed above>`),
        S('Let DSH install it', [
          'Paste this into DSH. **It checks the prerequisites, installs the pinned version, verifies what landed on disk, restarts the host and tells you what to look for.** It needs registry.npmjs.org and github.com; if either is unreachable it stops instead of changing anything else.',
        ], `Install the DSH plugin dsh-prompt-pocket, in this order, and stop at the first failure with the exact error:
1. Check node -v is 20 or newer and git --version works.
2. Read the latest version (it prints one number; note it):
node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. Run: dsh plugin --profile web add dsh-prompt-pocket@<the version from step 2>
4. Read ~/.dsh/profiles/web/node_modules/dsh-prompt-pocket/package.json and confirm the version matches step 2.
5. Restart the host: on Windows stop DSH021-Web and start it again; on macOS run launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
6. Open http://127.0.0.1:2081 and force-reload (Ctrl+Shift+R on Windows, Cmd+Shift+R on macOS), then confirm the plugin is on screen.
Do not use npm view: npm can refuse with EBADDEVENGINES. Needs registry.npmjs.org and github.com. If either is unreachable, stop and report the error.`),
        S('Upgrading: one command', [
          '**There is no auto-update.** The install pins an exact version and DSH has no updater daemon, so nothing changes until you run a command. That is deliberate: the plugin runs inside the host process, and swapping files under a live process leaves half the routes on the old code.',
          'Read the latest version, install it pinned, then restart the host (Windows: stop DSH021-Web and start it again; macOS: `launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web`).',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-prompt-pocket@<the version printed above>`),
        S('Upgrading: let DSH do it', [
          'Same job as a prompt, if you would rather not run the commands yourself.',
        ], `Upgrade the DSH plugin dsh-prompt-pocket:
1. Read the current version: cat ~/.dsh/profiles/web/node_modules/dsh-prompt-pocket/package.json | grep '"version"'
2. Read the latest version:
node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. If they are equal, say "already current" and change nothing.
4. Otherwise run dsh plugin --profile web add dsh-prompt-pocket@<version from step 2>.
5. Read the version on disk again and confirm it changed.
6. Restart the host: on Windows stop DSH021-Web and start it again; on macOS run launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
7. Open http://127.0.0.1:2081, force-reload, and confirm the plugin still works.
Do not use npm view: npm can refuse with EBADDEVENGINES. Needs registry.npmjs.org. If it fails, stop and show the exact error.`),
S('Requirements', [
          'DeepSeek Harness `>= 0.2.0-rc.1` and a Web profile: the pocket renders inside the composer and needs the conversation slots plus a web server.',
          'Windows, macOS and Linux run the same file. The interface language follows the DSH setting.',
          'The Desktop client is untested. The slot tree is probably the same, and “probably” is not verified, so it is not claimed.',
          'Checked on DSH 0.2.2-rc.5, 0.3.0-rc.5 and 0.4.0-rc.1 on 2026-12-28: the web profile mounted the plugin with no page or console errors, and its host routes worked.',
          'On 2026-12-29, version 1.0.25 on DSH 0.4.0-rc.1: saving the composer draft with `Ctrl+Shift+S`, saving it with the panel button, and inserting a saved prompt by clicking its row all passed. The panel now shows `Ctrl+Shift+S` above the search box, not only in a tooltip.',
          'On 2026-12-30, version 1.0.25 on DSH 0.4.0-rc.2: the live Web profile showed the floating entry, the `Ctrl+Shift+S` hint and the save button; saving the composer draft and inserting a saved prompt by clicking its row both passed; the host routes returned 200; and the 4 verification groups passed.',
        ]),
        S('What it deliberately does not do', [
          '**No tags, folders, import wizard or recycle bin.** Each one needs a panel, and a panel needs a decision every time you save; this tool exists so there is nothing to decide.',
          '**No rewriting on save.** Text stays exactly as you typed it until you press ✦.',
          '**No account and no hosted cloud.** Sync goes through a repository you own; there is no service of ours holding your prompts.',
        ]),
      ],
      faq: [
        { q: 'Where is it on screen?', a: 'Bottom-right by default, as a very faint dot. Drag it anywhere; the position is remembered per browser. Double-click is not wired — dragging is the move.' },
        { q: 'Why does it save to “this project” by default?', a: 'Because a prompt with paths and client names is worthless elsewhere. The save confirmation offers a one-click move to General, and the next save follows the drawer you last picked.' },
        { q: 'Does the generator change my prompt without asking?', a: 'No. It only runs when you click ✦ or the button on the save confirmation, and the result waits in a side-by-side view until you accept it.' },
        { q: 'What happens when I hit 500?', a: 'The least recently used prompt is dropped to make room. Nothing is archived, nothing asks you first.' },
        { q: 'Can two browsers share the list?', a: 'Yes for the data — it lives on the host. Window position is per browser, stored locally.' },
      ],
      related: ['dsh-todo-bar', 'guides/mcp', 'guides/skills'],
    },
    zh: {
      title: 'dsh-prompt-pocket — 浮在角落的提示词口袋',
      desc: 'DeepSeek Harness 角落一枚 24px 圆点。Ctrl+Shift+S 存下正在打的草稿，点一条就插回光标处，界面里不多出任何东西。',
      h1: 'dsh-prompt-pocket',
      cite: '是口袋，不是库。一枚 24px 圆点，一键保存，插到光标处，还有一个把糙话变成 DSH 提示词的生成器。',
      lead: [
        '**多台机器自动同步。** 在台式机上存一条，打开笔记本就已经在了——没有上传按钮，也不用导出文件。传输走你自己的私有 git 仓库；**公开仓库在开启前就被拒绝**。',
        '**界面里不多出任何东西。** 没有侧栏入口，没有输入框上方那排胶囊，没有会挤压对话的面板。圆点飘着，而且能拖。',
        '**保存从不弹窗。** 按 `Ctrl+Shift+S`，你正在打的那段就存进去了——不用复制、不用粘贴、不用起标题、不用选标签。',
      ],
      sections: [
        S('多少台机器都行，自动同步', [
          '**是自动的，不是按钮。** 改动后三秒推送，打开面板时已经拉过了；不用点上传，不用导出文件，也没有「发送到设备」。**后台完成，不打断你打字；失败会在面板底部标红，不会静默。**',
          '这就是它要解决的场景：家里一台台式机、公司一台笔记本、书房一台 Mac，可能还有一台一个月才开一次的备用机。**每台填同一个私有仓库地址，各自存一份完整副本**，中午在台式机上存的提示词，晚上打开另一台就在，不用想这件事。',
          '![Windows 上的提示词口袋：两条提示词，底部是备份、恢复和同步时间](/images/dsh-prompt-pocket-sync-win.png)',
          '这是 Windows 上的真实面板（界面是中文，因为这台机器的 DSH 是中文）：两条提示词，底部 `同步 · 06:41` 是最后一次合并的时间。第三台机器第一次同步后看到的也是这两条。',
          '![Mac 上的同一个口袋，两条提示词](/images/dsh-prompt-pocket-sync-mac-zh-2.png)',
          'Mac 上还是这两条，底部 `同步 · 08:22` 是它自己最后一次合并的时间——每台机器显示的是本机时间，不是另一台的时间。',
                    '**设备数量不限。** 每台机器填同一个私有仓库地址，各自存一份完整数据。两台、五台、十台都行，没有设备计数，中间也没有我们的服务器。',
          '**节奏写清楚：** 改动后三秒推送；启动拉一次，打开面板且距上次同步超过 30 秒拉一次，另外每五分钟拉一次。闲置时最坏五分钟，打开面板就是最新的。',
          '**同步的内容：** 提示词正文、标题、属于哪一档（通用 / 某个项目）、使用次数、✦ 留下的上一版、以及删除。',
          '**不同步的：** 圆点的位置、仓库地址和 git 凭据。窗口位置是每个浏览器各自的。',
          '**删除是墓碑。** `{"id":…,"deletedAt":…}` 覆盖那条提示词，其他机器据此删除，而不是合并回来。墓碑保留 90 天后清理。',
          '**同一条在两台机器上都被改过：** `updatedAt` 新的赢；删除比它之前的修改优先。没有合并对话框——每台设备都弹一次，口袋就变成负担了。',
          '**备份与恢复不是同步的替代品。** 同步要 git、要网络；备份是一份独立的 JSON，给没有 git 的机器、给第一次开同步之前的保底，也给同步出问题时留一条退路。',
          '**公开仓库直接拒绝。** 开启前问一次 GitHub：200 说明公开，停下；404 说明私有，放行。',
        ]),
        S('长什么样', [
          '![提示词口袋展开在会话上方：搜索框、两个抽屉、一条已存提示词，右下角是那颗圆点](/images/zh-dsh-prompt-pocket.png)',
          '一张 320px 的卡片：一个搜索框、两个抽屉、一行一条，和一枚能拖到屏幕任何位置的 24px 圆点。**圆点不参与布局**——它挂在固定浮层上，展开、收起都不会让对话跳一下。',
          '按 `Ctrl+Shift+P` 或点圆点打开，输入即过滤；`Enter` 把选中的提示词插到光标处，`Alt+Enter` 替换整段草稿。要把输入框里的内容存进来，打字时按 `Ctrl+Shift+S`，或点面板顶部的**存当前输入**。有选中文字就存选中的，没选中就存整段草稿。',
        ]),
                S('安装：一条命令', [
          '**两种装法，二选一。** 这一节是你在终端里自己敲的命令；下一节把同样的事写成了给 DSH 的提示词。',
          'DSH 用 pnpm 装插件，它的 `minimumReleaseAge` 策略可能解析成旧版本，所以先读最新版本号再写死安装。**装完要重启宿主**——路由、工具和客户端 bundle 都在启动时注册。',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-prompt-pocket@<上面打印的版本>`),
        S('让 DSH 装：把这段发给它', [
          '把这段发给 DSH。**它会检查前置条件、装写死的版本、核对磁盘上的版本、重启宿主，再告诉你该看什么。** 需要能访问 registry.npmjs.org 和 github.com；不通就停下，不会去改别的配置。',
        ], `帮我安装 DSH 插件 dsh-prompt-pocket，按顺序做，哪一步失败就停下把原文报给我：
1. 检查 node -v 是否 20 或更高，git --version 是否可用；
2. 查最新版本（会打印一个版本号，记下来）：
node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. 执行 dsh plugin --profile web add dsh-prompt-pocket@<第 2 步打印的版本>
4. 读 ~/.dsh/profiles/web/node_modules/dsh-prompt-pocket/package.json，确认 version 与第 2 步一致；
5. 重启宿主：Windows 停掉 DSH021-Web 再启动；macOS 执行 launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web；
6. 打开 http://127.0.0.1:2081 强刷页面（Windows Ctrl+Shift+R / macOS Cmd+Shift+R），确认插件出现在界面上。
不要用 npm view：npm 可能因为 devEngines 报 EBADDEVENGINES。需要能访问 registry.npmjs.org 和 github.com；网络不通就告诉我。`),
        S('升级：一条命令', [
          '**没有自动升级。** 安装写死精确版本，DSH 也没有更新守护进程；你不敲命令，版本不会变。这是有意的：插件跑在宿主进程里，运行中替换文件会让一半路由停在旧代码上。',
          '先读最新版本，写死安装，再重启宿主（Windows 停掉 DSH021-Web 再启动；macOS 执行 `launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web`）。',
        ], `node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
dsh plugin --profile web add dsh-prompt-pocket@<上面打印的版本>`),
        S('升级：让 DSH 做', [
          '同样的活，写成提示词，不想自己敲命令就用这段。',
        ], `帮我升级 DSH 插件 dsh-prompt-pocket：
1. 读当前版本：cat ~/.dsh/profiles/web/node_modules/dsh-prompt-pocket/package.json | grep '"version"'
2. 查最新版本（会打印版本号）：
node -e "fetch('https://registry.npmjs.org/dsh-prompt-pocket/latest').then(r=>r.json()).then(j=>console.log(j.version))"
3. 两者相同就告诉我「已是最新」，不要动任何文件；
4. 不同则执行 dsh plugin --profile web add dsh-prompt-pocket@<第 2 步的版本>；
5. 再读一次磁盘版本，确认已变；
6. 重启宿主：Windows 停掉 DSH021-Web 再启动；macOS 执行 launchctl kickstart -k gui/$(id -u)/com.deepseek.dsh.web
7. 打开 http://127.0.0.1:2081 强刷页面，确认插件还能正常用。
不要用 npm view：npm 可能因为 devEngines 报 EBADDEVENGINES。需要能访问 registry.npmjs.org；失败就停下把原文给我。`),
S('运行要求', [
          'DeepSeek Harness `>= 0.2.0-rc.1`，Web profile：口袋渲染在输入框里，要用会话插槽和 web 服务。',
          'Windows、macOS、Linux 跑的是同一份代码。界面语言跟随 DSH 的设置。',
          '桌面客户端没验证过。插槽树大概率一样，但「大概率」不等于验证过，所以不写支持。',
          '已在 2026-12-28 按 DSH 0.2.2-rc.5、0.3.0-rc.5、0.4.0-rc.1 复核：web profile 正常挂载插件，页面与控制台无报错，宿主路由工作正常。',
          '2026-12-29 在 DSH 0.4.0-rc.1 上测试 1.0.25：按 `Ctrl+Shift+S` 存输入框草稿、点面板上的按钮存草稿、点一行把已存提示词插回输入框，都通过。面板在搜索框上方直接写着 `Ctrl+Shift+S`，不再只藏在悬停提示里。',
          '2026-12-30 在 DSH 0.4.0-rc.2 上复测 1.0.25：实机 Web profile 能看到浮动入口、`Ctrl+Shift+S` 提示和保存按钮；存输入框草稿、点一行插回输入框都通过；宿主路由返回 200；4 组验证全过。',
        ]),
        S('它刻意不做什么', [
          '**不做标签、文件夹、导入向导、回收站。** 这些每一样都要求一个面板，而面板要求你每次保存都做一次决定；这个工具就是为了让你没有决定可做。',
          '**保存时什么都不改写。** 你不动 ✦，它就一个字都不动。',
          '**不做账号云。** 同步走你自己的仓库，没有我们的服务器存着你的提示词。',
        ]),
      ],
      faq: [
        { q: '它在屏幕哪儿？', a: '默认右下角，一枚很淡的圆点。按住拖到任何位置，位置按浏览器记住。没有双击手势——移动就靠拖。' },
        { q: '为什么默认存到「此项目」？', a: '因为带路径、客户名的提示词挪到别处就是废的。存完那条提示里有「改存通用」，一次点击；下次保存会跟着你上次选的那档走。' },
        { q: '生成器会偷偷改我的提示词吗？', a: '不会。不点 ✦、不点存完那条提示里的按钮，它一次都不跑；跑完也是并排等你接受。' },
        { q: '存满 500 条会怎样？', a: '淘汰最久没用的那条腾位置。不归档，不问你。' },
        { q: '两个浏览器看到的是同一份吗？', a: '数据是，它在宿主上。窗口位置是每个浏览器各自的，存在本地。' },
      ],
      related: ['dsh-todo-bar', 'guides/mcp', 'guides/skills'],
    },
  },
};
