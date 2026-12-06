// 六个纯页面工具的「使用提示词」。它们没有 npm 包、没有独立仓库，
// 所以不写安装命令；这里写的是把页面交给 DSH 或同事时可以直接粘的那段话。
export const TOOL_PROMPTS = {
  offpeak: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/offpeak/',
      steps: [
        '打开页面，看最上面那一行结论：是五折还是全价',
        '如果我要靠代码判断，取 `rule.json` 里的时段与节假日表，自己算，不要缓存结论',
        '把结论和「核对日期」一起告诉我；日期早于官方最新公告时提醒我重新核对',
      ],
      note: '页面只回答「此刻是不是五折」，不预测、不劝你什么时候干活。规则编译在页面里，不请求接口。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/offpeak/',
      steps: [
        'Open the page and read the answer at the top: half price or full price',
        'If code is doing the deciding, take the schedule and holiday table from `rule.json` and compute it yourself — do not cache the answer',
        'Report the answer together with the checked date, and warn me when that date is older than the latest official announcement',
      ],
      note: 'The page answers one question: is it half price right now. No forecast, no advice. The rule is compiled into the page; nothing is fetched.',
    },
  },
  handoff: {
    zh: {
      mode: 'cli',
      url: 'https://www.dshtoolbox.com/zh/tools/handoff/',
      steps: [
        '确认本机有 Node.js 22.15 或更高版本，以及 git',
        '装命令行：`npm i -g @mrwilliam/dsh-handoff`',
        '配这台机器：`dsh-handoff config --device <这台机器名> --mailbox <中转仓库路径> --port <本机 DSH 端口> --restart manual`',
        '配映射表：把对方的项目目录映射到本机目录（路径写绝对路径，JSON 里反斜杠写两个）',
        '跑 `dsh-handoff status`，确认能列出本机会话且「路径不自洽」为 0',
      ],
      note: '命令行工具，会写本机的 ~/.dsh。装之前先看它要改什么：只改会话 header 的 cwd、附件、工作区索引。',
      closing: '装好后把 `status` 的输出和 `config` 的结果贴给我；哪一步报错就停下贴原文，不要自己加参数绕过。以后升级用 `npm i -g @mrwilliam/dsh-handoff@latest`，装完重跑一次 status。',
    },
    en: {
      mode: 'cli',
      url: 'https://www.dshtoolbox.com/tools/handoff/',
      steps: [
        'Check this machine has Node.js 22.15 or newer, and git',
        'Install the command line: `npm i -g @mrwilliam/dsh-handoff`',
        'Tell it which machine this is: `dsh-handoff config --device <this machine> --mailbox <mailbox repo path> --port <local DSH port> --restart manual`',
        'Add the path mapping: the other machine folder onto a local one (absolute paths; a backslash in JSON is written twice)',
        'Run `dsh-handoff status` and confirm it lists the local sessions with zero inconsistent paths',
      ],
      note: 'A command line tool that writes inside ~/.dsh. Before installing, know what it touches: the header cwd, attachments, and the workspace index.',
      closing: 'Paste back the `status` output and the `config` result. If a step fails, stop and paste the error instead of adding flags to get past it. To upgrade later: `npm i -g @mrwilliam/dsh-handoff@latest`, then run status again.',
    },
  },
  zstd: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/zstd-frame-inspector/',
      steps: [
        '把 .zstd 会话文件拖进页面（文件在 `~/.dsh/sessions/` 下）',
        '看它列出多少个帧、每帧多大、最后一个帧是不是还没写完',
        '告诉我这个文件能不能安全截断，以及截断到哪个字节',
      ],
      note: '页面只读本地文件，不上传。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/zstd-frame-inspector/',
      steps: [
        'Drag the .zstd session file into the page (it lives under `~/.dsh/sessions/`)',
        'Read how many frames it holds, their sizes, and whether the last one is still open',
        'Tell me whether this file can be truncated safely, and at which byte',
      ],
      note: 'The page reads the file locally; nothing is uploaded.',
    },
  },
  budget: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/context-budget/',
      steps: [
        '按我的模型填窗口大小，按当前会话填已用 token',
        '填每轮平均消耗（含 tool 结果）',
        '告诉我还能撑几轮、第几轮之前必须压缩',
      ],
      note: '数字来自你自己的会话，页面只做计算。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/context-budget/',
      steps: [
        'Enter the model window size and the tokens this session has already used',
        'Enter the average cost per turn, tool results included',
        'Tell me how many turns are left and before which turn I must compact',
      ],
      note: 'The numbers come from your session; the page only does the arithmetic.',
    },
  },
  purge: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/session-purge/',
      steps: [
        '把会话目录路径填进去，让页面按大小排序',
        '挑出要删的那几个，复制它给出的备份命令',
        '先备份、再删除，删完告诉我腾出了多少空间',
      ],
      note: '页面不删除任何文件，命令由你自己执行。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/session-purge/',
      steps: [
        'Point it at the sessions directory and sort by size',
        'Pick the ones to remove and copy the backup command it prints',
        'Back up first, delete second, then tell me how much space came back',
      ],
      note: 'The page deletes nothing; you run the commands.',
    },
  },
  doctor: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/session-index-doctor/',
      steps: [
        '把会话存储路径填进去',
        '看哪些会话 id 在磁盘上却不在列表里',
        '按它给的顺序把索引补回去，再确认列表能看见',
      ],
      note: '只读扫描，不改索引。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/session-index-doctor/',
      steps: [
        'Point it at the session store',
        'Read which session ids exist on disk but never reach the list',
        'Repair the index in the order it prints, then confirm the list shows them',
      ],
      note: 'Read-only scan; the index is not modified.',
    },
  },
  skills: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/skill-load-audit/',
      steps: [
        '把技能目录填进去',
        '按上下文占用排序，找出最重的几个',
        '给出先归档哪几个、归档后省下多少 token',
      ],
      note: '只统计，不移动文件。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/skill-load-audit/',
      steps: [
        'Point it at the skills directory',
        'Sort by context cost and find the heaviest ones',
        'Say which to archive first and how many tokens that saves',
      ],
      note: 'It measures; it does not move files.',
    },
  },
  kit: {
    zh: {
      url: 'https://www.dshtoolbox.com/zh/tools/deai-kit/',
      steps: [
        '把我这段文字（或这段界面代码）粘进检查器',
        '按它标出的位置逐条看：模板词、绝对化断言、间距不在栅格',
        '只改真问题，别为了清空报告把句子改坏',
      ],
      note: '确定性检查，不调模型。',
    },
    en: {
      url: 'https://www.dshtoolbox.com/tools/deai-kit/',
      steps: [
        'Paste the text (or the UI code) into the checker',
        'Walk the flagged lines: template words, absolute claims, off-grid spacing',
        'Fix only the real ones; do not damage the sentence to empty the report',
      ],
      note: 'Deterministic checks, no model call.',
    },
  },
};
