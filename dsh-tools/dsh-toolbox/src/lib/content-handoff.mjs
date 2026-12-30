// 接力（dsh-handoff）页面文案。中英各一份，结构对称，英文页不出现中文。
// 每条结论都对应一次实测：Windows 0.2.2-rc.5 / macOS 0.2.2-rc.5，2026-11-28；
// 2026-12-18 在 DSH 0.3.0-rc.3（2026-12-16 版）复核：会话文件仍叫 session.v4.jsonl.zstd、workspace 仍 unit v2。12-15 在 rc.2 上测过插件槽位。
// 2026-12-30 在 DSH 0.4.0-rc.2 用真实 home 复测：workspace unit v3、目录在默认环境、会话 v4；Handoff 0.1.8 只读 status 通过（126 会话、0 坏、0 路径不自洽），25 条测试全过。

export const HANDOFF = {
  en: {
    title: 'dsh-handoff — carry a DSH session to another machine',
    desc: 'Move one DSH session to another computer and keep talking to it: rewrite the header cwd, carry the attachments, file it into the right workspace, and judge conflicts by frame.',
    h1: 'Carry a session to the other machine',
    status: 'v0.1.8 · Windows and macOS · DSH 0.4.0-rc.2 checked',
    lede:
      'A session file is not portable on its own. Its first line records an absolute cwd, and DSH derives both the folder it must live in and the workspace it belongs to from that one string. Copy the file without changing it and the session either fails the identity check or lands outside every workspace. This tool rewrites that single field, moves the file to the matching folder, copies the attachments it references, and adds the id to the workspace that owns that path.',
      setupH: 'First run',
      setupLead: 'Four steps, once per machine. After that it is two commands.',
      setup: [
        {
          h: 'Prepare the mailbox',
          p: 'A private git repository both machines can push to; session bytes never go anywhere else. A synced folder works too — the tool only cares about the directory layout.',
          code: 'git clone <your-private-repo> ~/.dsh/handoff',
        },
        {
          h: 'Install',
          p: 'Node.js 22.15 or newer, plus git. No other dependencies.',
          code: 'npm i -g @mrwilliam/dsh-handoff\ndsh-handoff status',
        },
        {
          h: 'Say which machine this is',
          p: 'The device name becomes part of the ticket path, so the two machines must differ. The port is what the tool probes before writing anything.',
          code: 'dsh-handoff config --device my-mac --mailbox ~/.dsh/handoff --port 2081 --restart manual',
        },
        {
          h: 'Map the other folder onto this one',
          p: 'Longest prefix wins and the prefix must stop on a path boundary. With no matching entry the import stops at exit 2 instead of guessing. Paths go in full; in JSON a backslash is written twice.',
          code: 'dsh-handoff config --map ./map.json\n\n# map.json\necho \'{"cwdMap":[{"from":"<source cwd>","to":"<local path>"}]}\' > map.json',
        },
      ],
      panelH: 'Three places in the interface',
      panelLead: 'The plugin adds a settings page, a badge in the sidebar foot, and one button at the end of each session row. Nothing else changes.',
      panel: [
        ['Settings then Handoff', 'Always there: mailbox path, waiting tickets, sent tickets with their receipts, last result.'],
        ['Sidebar foot badge', 'Only when there is something to do — a waiting ticket, a failed receive, or a fresh one for ten minutes.'],
        ['The session row arrow', 'Hover a session and click it. That session goes into the mailbox.'],
      ],
      conflictH: 'Both machines changed the same session',
      conflictP: 'Decided by bytes, not by time. If your copy is a prefix of the incoming one, yours is older and gets replaced. If neither is a prefix they diverged: your file is left untouched and the incoming copy lands beside it as session.<id>.incoming-<stamp>. Keeping both is deliberate — the tool cannot know which branch you meant to keep.',
      troubleH: 'When something goes wrong',
      trouble: [
        ['Receive exits 4', 'The tool found signs that DSH is in use. Stop it properly. Only when you are certain it is stopped and the probe is wrong, --i-stopped-dsh skips the check.'],
        ['The mapping reports no matching entry', 'The source cwd is not under any mapped prefix. Add one, and keep the prefix on a path boundary.'],
        ['A ticket never appears', 'The mailbox is a git repository: pull it. inbox and receive do that for you; a folder copied by hand needs the sender to push.'],
        ['The session lands ungrouped', 'No workspace on this machine owns that path. Open that folder in the app once, or add the id to storages/workspace.json and keep a backup.'],
      ],
      removeH: 'Removing it',
      removeP: 'Uninstalling the command line leaves the mailbox and the imported sessions alone. The plugin is a single directory inside the profile.',
      removeCode: 'npm rm -g @mrwilliam/dsh-handoff\ndash plugin --profile web remove dsh-handoff-panel',
      reqH: 'Requirements and licence',
    reqP: 'Node.js 22.15 or newer and git on both machines. Session format v4. Checked on 2026-12-30 against DSH 0.4.0-rc.2: sessions are still session.v4.jsonl.zstd. Workspace is unit version 3 in 0.4.0-rc.2, with the directory held in the default environment; Handoff also reads the older version 2 layout and writes membership without rewriting the environment tables. MIT licensed; the source is one directory in the Skills repository.',
    stepsH: 'Three commands and one click',
    steps: [
      {
        n: 'send',
        h: 'Send one session',
        p: 'Mark a ticket inside the mailbox repository. The session file is copied byte for byte — the header is not touched on this side, so the original keeps its hash.',
        code: 'node bin/dsh-handoff.mjs send --ids session-6d75550c\ngit push',
      },
      {
        n: 'receive',
        h: 'Receive on the other machine',
        p: 'The header cwd is rewritten against your mapping table, the file lands under the folder that path implies, attachments are copied by sha256, and the workspace index gets the id. When this machine is running DSH, a one-shot scheduled task stops it, imports, starts it again and checks the port — about fifteen seconds.',
        code: 'node bin/dsh-handoff.mjs inbox\nnode bin/dsh-handoff.mjs receive <ticket> --yes',
      },
      {
        n: 'conflict',
        h: 'Two machines, same session',
        p: 'Judged by frames, not timestamps: whoever is a byte prefix of the other is the older copy. A real divergence keeps your local file untouched and stores the incoming one beside it — nothing is merged, nothing is overwritten.',
        code: 'node bin/dsh-handoff.mjs plan <ticket>',
      },
    ],
    boundsH: 'What it will not do',
    bounds: [
      'It does not merge two divergent session files. Both are kept; picking one is your call.',
      'It does not sync whole accounts: profiles, skills, scheduled tasks and credentials stay where they are.',
      'It does not write while DSH is up, because the workspace index is one JSON file the host keeps in memory. The receive path stops the service first.',
      'It does not create workspaces. If no workspace owns the target path, the id is left out and the session shows up ungrouped.',
    ],
    limitsH: 'Platforms',
    limits: [
      ['Windows', 'Full path: stop on receive, import, start again, verify the port.'],
      ['macOS', 'Import works; stopping and starting DSH is manual, the restart helper is Windows only.'],
      ['Both', 'Session format v4. Keep the two installs on the same minor version; a much older engine refuses a newer log.'],
    ],
    getH: 'Get it',
    getP:
      'Single file, no dependencies beyond Node.js 22.15 and git. The mailbox is a private git repository you own — session bytes never leave your machines for anyone else.',
    getCode: 'npm i -g @mrwilliam/dsh-handoff\ndsh-handoff status',
    getAlt: 'No global install wanted? Take the zip from the mailbox repository and run it in place.',
    proofH: 'What was actually verified',
    proof: [
      'A 511-frame session went from macOS to Windows: the header cwd was rewritten to the mapped path on the receiving machine, 1 attachment was copied, the workspace index grew by one, and DSH own session list reported it as current with its original title.',
      'The same in reverse: a 16-frame session went from Windows to macOS, and its two turns were readable after the import.',
      'Both directions left receipts: each side wrote .receipt-<device>.json and the sender saw "received by" in its own inbox.',
      'Sending never changes the source file: its sha256 matched the exported manifest after the transfer.',
    ],
  },

  zh: {
    title: '接力 dsh-handoff — 把一个 DSH 会话搬到另一台机器继续用',
    desc: '把一个 DSH 会话搬到另一台电脑接着聊：改写 header 里的 cwd、带上附件、归进对应工作区，冲突按帧判新旧；在浏览器里打开即可用。',
    h1: '把一个会话搬到另一台机器',
    status: 'v0.1.8 · Windows 与 macOS · 已在 DSH 0.4.0-rc.2 上复核',
    lede:
      '会话文件本身不便携。第一行记着一个绝对路径，DSH 用它推导文件该放哪、归哪个工作区；原样拷过去，要么过不了身份校验，要么落在所有工作区之外。这个工具只改那一个字段，把文件挪到对应的目录，拷上它引用的附件，再把 id 写进管这个路径的工作区。',
      setupH: '第一次配置',
      setupLead: '每台机器做一次，四步。之后日常只有两条命令。',
      setup: [
        {
          h: '准备中转',
          p: '一个两台机器都能推的私有 git 仓库，会话字节只走这里。用同步文件夹也行，工具只认目录结构。',
          code: 'git clone <你的私有仓库> ~/.dsh/handoff',
        },
        {
          h: '装上',
          p: '需要 Node.js 22.15 或更高版本，以及 git。没有别的依赖。',
          code: 'npm i -g @mrwilliam/dsh-handoff\ndash-handoff status',
        },
        {
          h: '告诉它这台机器是谁',
          p: '设备名会成为票路径的一部分，两台必须不一样。端口是写盘前要探测的那个。',
          code: 'dsh-handoff config --device my-mac --mailbox ~/.dsh/handoff --port 2081 --restart manual',
        },
        {
          h: '把对方的目录映射到本机',
          p: '最长前缀优先，前缀必须停在路径段边界上。没有命中时导入以退出码 2 停下，不会猜。路径写绝对路径；JSON 里反斜杠要写两个。',
          code: 'dsh-handoff config --map ./map.json\n\n# map.json\necho \'{"cwdMap":[{"from":"<来源 cwd>","to":"<本机路径>"}]}\' > map.json',
        },
      ],
      panelH: '界面里的三个位置',
      panelLead: '插件加了设置页、侧栏底部一个角标、每个会话行末尾一个按钮。别的地方都不动。',
      panel: [
        ['设置 → 接力', '一直在：中转路径、待接收、已发出的票与回执、上次结果。'],
        ['侧栏底部角标', '只在有事时出现——有待接收、上次失败、或刚收完（保留十分钟）。'],
        ['会话行末尾的箭头', '悬停会话点一下，这个会话进中转。'],
      ],
      conflictH: '两台都改过同一个会话',
      conflictP: '按字节判，不看时间。你的副本如果是来件的前缀，你这份就旧、会被替换；互不为前缀就是真分叉——你的文件一字节不动，来件另存为 session.<id>.incoming-<时间戳>。保留两份是刻意的：工具没法知道你本来想留哪一支。',
      troubleH: '出问题时',
      trouble: [
        ['接收报 exit 4', '工具发现了 DSH 正在使用的迹象。老老实实停掉。只有确认已停、只是探测判错时，才用 --i-stopped-dsh 跳过检查。'],
        ['映射报 no matching entry', '来源 cwd 不在任何前缀之下。补一条，前缀要停在路径段边界上。'],
        ['票一直不出现', '中转是 git 仓库，先 pull。inbox 和 receive 会自己拉；手工拷进去的票需要发送方推上去。'],
        ['会话落在未分组', '本机没有工作区认这个路径。在应用里把那个目录打开一次，或把 id 写进 storages/workspace.json 并留备份。'],
      ],
      removeH: '卸载',
      removeP: '卸掉命令行不会动中转仓库和已导入的会话；插件只是 profile 里的一个目录。',
      removeCode: 'npm rm -g @mrwilliam/dsh-handoff\ndash plugin --profile web remove dsh-handoff-panel',
      reqH: '要求与许可',
    reqP: '两台机器都要 Node.js 22.15 或更高版本和 git；会话格式 v4；已在 2026-12-30 按 DSH 0.4.0-rc.2 复核：会话文件仍是 session.v4.jsonl.zstd。workspace 在 0.4.0-rc.2 是 unit version 3，目录由默认环境保存；Handoff 也读旧的 version 2，只补会话归属，不改环境表。MIT 许可，源码是 Skills 仓库里的一个目录。',
    stepsH: '三条命令，一次点击',
    steps: [
      {
        n: 'send',
        h: '发出去',
        p: '在中转仓库里放一张票。会话文件逐字节复制，这一侧不改 header，所以原件哈希不变。',
        code: 'node bin/dsh-handoff.mjs send --ids session-6d75550c\ngit push',
      },
      {
        n: 'receive',
        h: '那边收下来',
        p: '按你的映射表改写 header 的 cwd，文件落到这个路径对应的目录，附件按 sha256 拷过去，工作区索引补上 id。如果本机 DSH 正开着，一次性计划任务会先停它、导入、再拉起来并验端口，大约十五秒。',
        code: 'node bin/dsh-handoff.mjs inbox\nnode bin/dsh-handoff.mjs receive <票号> --yes',
      },
      {
        n: 'conflict',
        h: '两边都改过',
        p: '按帧判，不看时间戳：谁是谁的字节前缀，谁就旧。真分叉时本地文件一个字节不动，来件另存一份——不合并，也不覆盖。',
        code: 'node bin/dsh-handoff.mjs plan <票号>',
      },
    ],
    boundsH: '它不做的事',
    bounds: [
      '不合并两份分叉的会话文件。两份都留着，用哪份你定。',
      '不同步整个账号：profiles、skills、定时任务、凭据都留在原地。',
      '不在 DSH 运行时写入——工作区索引是一整个 JSON，宿主内存里有同一份。接收那条路会先停服务。',
      '不新建工作区。目标路径没有对应工作区时，id 不写，会话会落在未分组的桶里。',
    ],
    limitsH: '两个平台',
    limits: [
      ['Windows', '完整：接收时停服务、导入、再拉起、验端口。'],
      ['macOS', '导入能用；停和起要手动，自动拉起只做了 Windows。'],
      ['共同', '会话格式 v4。两台机器的版本别差太远，旧引擎读新日志会整份报错。'],
    ],
    getH: '怎么拿到',
    getP:
      '单文件，除 Node.js 22.15 和 git 之外没有依赖。中转是你自己的私有 git 仓库，会话字节只在你自己的机器之间走。',
    getCode: 'npm i -g @mrwilliam/dsh-handoff\ndsh-handoff status',
    getAlt: '不想装到全局：从中转仓库取 zip，解压后直接跑。',
    proofH: '实际验过的',
    proof: [
      '一个 511 帧的会话从 macOS 到 Windows：header 的 cwd 改成映射后的本机路径，附件拷了 1 个，工作区索引 +1，DSH 自己的会话列表报它 current，标题是原来的。',
      '反方向也走了：16 帧的会话从 Windows 到 macOS，导入后两轮对话都能翻到。',
      '两个方向都留了回执：各自写 .receipt-<设备>.json，发送方在自己的 inbox 里看到「已被接收」。',
      '发送不动源文件：传完之后它的 sha256 和导出清单里的一致。',
    ],
  },
};
