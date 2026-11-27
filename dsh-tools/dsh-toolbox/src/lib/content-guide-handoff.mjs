// 「接力」的完整上手文章。工具页讲它是什么、怎么装；这篇讲照着做的时候会在哪一步卡住。
// 事实都来自 2026-11-27 到 28 的两台真机（Windows + macOS）来回。

export const HANDOFF_GUIDE = {
  en: {
    title: 'Moving a DSH session between two machines, step by step',
    desc: 'What breaks when you copy a session, how the mailbox works, the one window where you must stop the service, and what to check after the import.',
    h1: 'Moving a DSH session between two machines',
    lede:
      'This is the walkthrough I wish I had when I started: not what the tool does, but the order of steps, the one moment DSH must be stopped, and the three things that silently go wrong afterwards. Every number here comes from a real Windows and macOS pair.',
    sections: [
      {
        h: 'Why a copied session does not open',
        p: [
          'A session file is a multi-frame zstd stream. Frame zero is one JSON line and it records the absolute working directory: `"cwd":"C:\\\\Users\\\\you\\\\my project"`.',
          'Two things follow from that string. The folder the file must live in (`sessions/--<projectKey>--/<id>/`), where the project key is derived from the path. And the workspace it belongs to, which is an entry in `storages/workspace.json` pointing at the same path.',
          'Copy the file to another machine and both are wrong. The app either refuses the file outright or lists it and cannot place it. Neither failure mentions the cwd, which is why people conclude the file is corrupt.',
        ],
      },
      {
        h: 'The mailbox is a directory, not a service',
        p: [
          'A ticket is a folder: `outbox/<device>/<stamp>/` with an envelope, a manifest, the session files, and any attachments it references. That is the whole protocol.',
          'I use a private git repository as the transport, so `sync` commits and pushes and `pull` only fetches. A synced folder works the same way; the tool never opens a port and never talks to a server.',
          'Local state stays local: `seen.json`, `devices.json`, and `config.json` are excluded from the repository, because they differ per machine and would collide on every merge.',
        ],
        code: 'git clone <your-private-repo> ~/.dsh/handoff\nnpm i -g @mrwilliam/dsh-handoff\ndash-handoff status',
      },
      {
        h: 'The one window where DSH must stop',
        p: [
          'The workspace index is a single JSON file the running app keeps in memory and rewrites as a whole. Write it while DSH is up and your change survives until the next save, then disappears. No error.',
          'So the import has two phases. On Windows the tool handles it: it schedules a one-shot task that stops the service, imports, starts it again, and checks the port — about fifteen seconds, and the page drops once while it happens.',
          'On macOS the restart helper is not implemented, so `--restart manual` is the honest setting: you stop DSH, run the import, start it again. If the tool still reports exit 4, it found something that looks like a live session; stop it properly rather than skipping the check.',
        ],
        code: 'dsh-handoff inbox\ndash-handoff receive <ticket> --yes',
      },
      {
        h: 'Three things that go wrong after the import',
        p: [
          'The session opens but sits in no workspace. Nothing owned that path on this machine yet. Open that project folder in the app once — the next save adds it.',
          'The attachments are missing. Copy them from the ticket with the tool rather than by hand: they are content-addressed, and older installs used three different subfolders (`file-objects`, `objects`, `files`).',
          'The sender still shows "waiting". Your receipt (`​.receipt-<device>.json`) was written inside the ticket folder on your machine and has not been pushed yet. Run `sync`.',
        ],
      },
      {
        h: 'When both machines wrote to the same session',
        p: [
          'Do not compare timestamps; clocks lie, and a suspended laptop makes them lie more. Files are append-only, so the honest test is a byte-prefix test: if one file is a prefix of the other, it is the older one.',
          'If neither is a prefix the session diverged. Your file is left untouched and the incoming copy lands beside it as `session.<id>.incoming-<stamp>`. Picking one is a human decision; the tool does not guess.',
        ],
        code: 'dsh-handoff plan <ticket>\ndash-handoff apply <ticket> --yes',
      },
      {
        h: 'What to check before you trust it',
        p: [
          'Open the imported session, scroll up, and confirm the history is there — not just that the title matches.',
          'Fork it once and send a message. That is the real test: a fork reuses the working directory, so a successful reply proves the mapped path exists and is writable.',
          'Check the source machine: its file hash should be unchanged after sending. The tool only rewrites the header on the receiving side, so the original keeps its identity.',
        ],
      },
      {
        h: 'The tool, and the prompt that installs it',
        p: [
          'Everything above is what the tool automates: [Handoff](/tools/handoff/). That page also carries a ready-made prompt you paste into DSH to install and verify it on a machine.',
        ],
      },
    ],
  },

  zh: {
    title: '把一个 DSH 会话搬到另一台机器：按顺序做',
    desc: '拷贝会话为什么会打不开、中转目录长什么样、唯一必须停服务的那一段、导入之后要查哪三件事。',
    h1: '把一个会话搬到另一台机器',
    lede:
      '这篇不是介绍工具，是顺序：先做什么、哪一段必须停 DSH、事后哪三处会静悄悄出错。下面的数字都来自一台 Windows 和一台 macOS 的来回实测。',
    sections: [
      {
        h: '原样拷过去为什么会打不开',
        p: [
          '会话文件是多帧 zstd 拼接，第一帧是一行 JSON，里面记着绝对工作目录：`"cwd":"C:\\\\Users\\\\you\\\\my project"`。',
          '这一行决定两件事：文件该放哪个目录（`sessions/--<projectKey>--/<id>/`，projectKey 由路径算出来），以及它属于哪个工作区（`storages/workspace.json` 里指向同一路径的条目）。',
          '拷到另一台机器，这两件都错。应用要么直接拒收，要么列出来但放不进去。两种失败都不提 cwd，所以人容易得出「文件坏了」的结论。',
        ],
      },
      {
        h: '中转就是一个目录，不是服务',
        p: [
          '一张票就是一个文件夹：`outbox/<设备>/<时间戳>/`，里面有信封、清单、会话文件、以及它引用的附件。整套协议就这些。',
          '我用一个私有 git 仓库当中转，所以 `sync` 是提交并推送、`pull` 只管拉。同步文件夹一样能用——工具从不监听端口，也不访问服务器。',
          '本机状态留在本机：`seen.json`、`devices.json`、`config.json` 都不进仓库，因为它们逐机不同，每次合并都会撞。',
        ],
        code: 'git clone <你的私有仓库> ~/.dsh/handoff\nnpm i -g @mrwilliam/dsh-handoff\ndash-handoff status',
      },
      {
        h: '唯一必须停服务的那一段',
        p: [
          '工作区索引是一个 JSON 文件，运行中的应用把它放在内存里、整文件重写。跑着的时候改它，你的改动会留到宿主下一次保存，然后消失——不报错。',
          '所以导入分两段。Windows 上工具自己处理：排一个一次性计划任务，停服务、导入、再拉起、验端口，约十五秒，期间页面会断一次。',
          'macOS 没有实现自动拉起，所以 `--restart manual` 才是诚实的设置：你停 DSH、跑导入、再起来。如果工具仍报 exit 4，说明它发现了像活跃会话的迹象；老老实实停掉，别绕过检查。',
        ],
        code: 'dsh-handoff inbox\ndash-handoff receive <票号> --yes',
      },
      {
        h: '导入之后会静悄悄出问题的地方',
        p: [
          '会话能打开，但不在任何工作区里。因为这台机器上还没有工作区认那个路径。在应用里把那个项目目录打开一次，下一次保存就加上了。',
          '附件不见了。别手工拷，用工具从票里带：附件是内容寻址的，老版本用过三种子目录（`file-objects`、`objects`、`files`）。',
          '发送方那边还显示「等待对方接收」。回执（`.receipt-<设备>.json`）写在你本机的票目录里，还没推上去。跑一次 `sync`。',
        ],
      },
      {
        h: '两台都改过同一个会话时',
        p: [
          '别比时间戳，时钟会骗人，休眠过的机器骗得更狠。文件是追加写的，所以诚实的判法是字节前缀：谁是谁的前缀，谁就旧。',
          '互不为前缀就是真分叉。你的文件一字节不动，来件另存为 `session.<id>.incoming-<时间戳>`。留哪一份是人来定的，工具不猜。',
        ],
        code: 'dsh-handoff plan <票号>\ndash-handoff apply <票号> --yes',
      },
      {
        h: '信它之前要查什么',
        p: [
          '打开导入的会话往上翻，确认历史真的在——不只是标题对得上。',
          '对它 fork 一次，发一句话。这才是真检验：fork 复用同一个工作目录，能正常回复就说明映射出来的路径存在且可写。',
          '回头查发送方：传完之后它的文件哈希应该没变。工具只在接收侧改 header，原件保持原样。',
        ],
      },
      {
        h: '工具页面，以及那段安装提示词',
        p: [
          '上面这些流程就是它在自动化：[接力](/zh/tools/handoff/)。那一页还有一段可以直接粘给 DSH 的提示词，装完并验一遍；不想装到全局的话，同一页也写了 zip 的用法。',
        ],
      },
    ],
  },
};
