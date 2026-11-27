// 两个新工具的文案（与 content.mjs 合并，避免动那个大对象）
export const EXTRA_COPY = {
  en: {
    doctor: {
      title: 'DeepSeek Harness Session Missing From List — Find the Gap',
      desc: 'Compare sessions/ against workspace.json and session_projcache.json in a DSH folder. Read-only; shows what is out of sync and the fix.',
      h1: 'Why a DeepSeek Harness session is missing from the list',
      lede: 'In DSH a session file and a session list entry are two different things. When they disagree the symptom is always the same — “my session is gone”. Three cases look identical from the outside: the file is gone, the file is on disk but the index has no entry, or the index is fine and the session still will not open. This page finds only the second one, and it reads the folder listing and the index files — never the payload bytes.',

      cite: 'Session Index Doctor is a browser page that finds DSH sessions which exist on disk but never appear in the session list.',
      pick: 'Choose your DSH data folder',
      hint: 'Reads the folder listing and storages/*.json only. Payload bytes are never opened.',
      empty: 'Pick a folder to run the check.',
      rerun: 'Re-run',
      checksH: 'What it checks',
      kpis: {
        sessions: 'Sessions on disk',
        payloads: 'Payload files',
        bytes: 'Payload size',
        listed: 'Ids in index',
        rows: 'Projcache rows',
        issues: 'Issues',
      },
      health: {
        clean: 'Index and disk agree',
        degraded: 'Usable, with warnings',
        broken: 'Some sessions will not appear',
      },
      issues: {
        'payload-not-listed': {
          title: 'Payload on disk, missing from the session list',
          detail: 'The classic “the file is there but DSH does not show it” case: the folder exists, the index never learned the id.',
          fix: 'Add each session id to the matching workspace entry in storages/workspace.json → tables.workspaces.<id>.sessionIds.',
        },
        'listed-no-payload': {
          title: 'Listed in the index, nothing on disk',
          detail: 'These entries open into nothing. Usually a restored index or a half-copied folder.',
          fix: 'Remove those ids from sessionIds, or restore the missing session folder.',
        },
        'no-projcache-row': {
          title: 'No title: payload without a projcache row',
          detail: 'Titles and turn stats live in session_projcache.json, not in the workspace index.',
          fix: 'Sync storages/session_projcache.json alongside sessions, or open the session once so DSH rebuilds the row.',
        },
        'projcache-no-payload': {
          title: 'Projcache row without a payload',
          detail: 'Stats exist for a folder that is gone. Harmless until DSH tries to open it.',
          fix: 'Drop the stale row, or restore the payload folder.',
        },
        'mixed-format': {
          title: 'Both session formats in one folder',
          detail: 'v4 and legacy payloads side by side. DSH picks one; the other goes stale. Any sync tool must treat them as separate.',
          fix: 'Decide which build you use, then drop the other payload when you no longer need the old one.',
        },
        'archived-but-listed': {
          title: 'Archived, yet still in the active list',
          detail: 'archivedSessionIds should not also appear inside a workspace sessionIds array.',
          fix: 'Remove the id from sessionIds and keep it in archivedSessionIds.',
        },
        'archived-with-payload': {
          title: 'Archived sessions still use disk space',
          detail: 'Archiving hides a session; it does not delete it.',
          fix: 'Nothing to fix. Delete the folder only if you are sure you will never reopen it.',
        },
        'pinned-not-listed': {
          title: 'Pinned, but not in any workspace list',
          detail: 'A pin on an unlisted session does nothing visible.',
          fix: 'Re-add the session id to its workspace, or drop the pin.',
        },
      },
      note: 'Read-only by design: this page cannot write to your folder. Every fix is an instruction you run yourself.',
      faq: [
        { q: 'Which folder do I pick?', a: 'The DSH data root — ~/.dsh for the web or terminal build, ~/.ohdsh for the desktop build. The page finds storages/ and sessions/ underneath.' },
        { q: 'Does it upload my sessions?', a: 'No. Only the folder listing and the two index JSON files are read; payloads are not opened at all.' },
        { q: 'Can it fix the problem for me?', a: 'Not yet, and on purpose. It reports exactly which id is missing where, so the edit is one line in one file.' },
      ],
    },
    skills: {
      title: 'DeepSeek Harness Skill Load Audit — What Costs Context',
      desc: 'Pick your skills folder: tokens each skill injects, which descriptions are copy-pasted, which skills are dead weight. Runs locally.',
      h1: 'Which DeepSeek Harness skill costs the most context',
      lede: 'Every installed skill costs context before you use it. This estimates the bill: resident cost (name + description) and full cost (the whole SKILL.md). The numbers are character-based estimates, not the model tokenizer, and a big file is not automatically the one to remove — check whether you still use it first.',

      cite: 'Skill Load Audit is a browser page that ranks installed DSH skills by the context they cost before you use them.',
      pick: 'Choose your skills folder',
      hint: 'Reads SKILL.md files only. Token counts are estimates: CJK ≈ 1 token per character, other text ≈ 4 characters per token.',
      empty: 'Pick a folder to run the audit.',
      kpis: {
        skills: 'Skills',
        bytes: 'Total size',
        resident: 'Resident tokens',
        full: 'Full tokens',
        duplicates: 'Duplicate descriptions',
      },
      tableH: 'Cost per skill',
      cols: ['Skill', 'Description', 'Size', 'Tokens', 'Share'],
      findingsH: 'Findings',
      findings: {
        duplicated: 'Identical descriptions (usually a copy-paste)',
        noFrontmatter: 'Missing frontmatter',
        noDescription: 'Missing description',
        longDescription: 'Very long description',
        none: 'No structural problems found.',
      },
      note: 'Estimates, not measurements. Use it to rank skills against each other, not to predict a bill to the token.',
      faq: [
        { q: 'Why two numbers?', a: 'The catalog cost (name + description) is paid on every session; the full cost is paid when the skill actually loads. A big skill with a short description is cheap until you use it.' },
        { q: 'What is a healthy total?', a: 'Depends on your window. As a rule of thumb, keep resident cost under a few percent of the window and archive anything you have not used in a month.' },
        { q: 'Does it read my whole drive?', a: 'No. It only reads the files inside the folder you pick, and only files named SKILL.md.' },
      ],
    },
  },

  zh: {
    doctor: {
      title: 'dsh 技能占多少上下文（技能开销审计）',
      desc: '把 DSH 数据目录交给它，对比 sessions/ 与 storages/workspace.json、session_projcache.json，找出哪一边缺了什么。只读，不上传。',
      h1: '为什么 DeepSeek Harness 会话不在列表里',
      lede: '在 DSH 里，「会话文件」和「会话列表条目」是两回事。两边不一致时症状永远是同一个——「我的会话不见了」。外表看是三种情况：文件真的没了、文件在但索引里没这一条、索引没问题但会话仍然打不开。这页只能查第二种，而且只读目录和索引文件，不打开会话内容。',

      cite: 'Session Index Doctor 是一个浏览器页面，找出那些在磁盘上存在、却永远不出现在会话列表里的 DSH 会话。',
      pick: '选择你的 DSH 数据目录',
      hint: '只读目录清单和 storages/*.json，会话负载的字节完全不会打开。',
      empty: '选一个目录开始检查。',
      rerun: '重新检查',
      checksH: '它检查什么',
      kpis: {
        sessions: '磁盘上的会话',
        payloads: '负载文件',
        bytes: '负载体积',
        listed: '索引里的 ID',
        rows: 'Projcache 行',
        issues: '问题数',
      },
      health: {
        clean: '索引与磁盘一致',
        degraded: '可用，但有警告',
        broken: '有会话不会显示',
      },
      issues: {
        'payload-not-listed': {
          title: '磁盘上有负载，但不在会话列表里',
          detail: '最典型的「文件在、DSH 不显示」：目录存在，但索引从没记录过这个 id。',
          fix: '把每个会话 id 补进 storages/workspace.json → tables.workspaces.<id>.sessionIds。',
        },
        'listed-no-payload': {
          title: '索引里有，磁盘上没有',
          detail: '这些条目点开是空的。通常是索引被恢复过，或目录只拷了一半。',
          fix: '把这些 id 从 sessionIds 里删掉，或把缺失的会话目录恢复回来。',
        },
        'no-projcache-row': {
          title: '没有标题：有负载但没有 projcache 行',
          detail: '标题和回合统计存在 session_projcache.json 里，不在 workspace 索引里。',
          fix: '同步时把 storages/session_projcache.json 一起带上，或者打开该会话一次让 DSH 重建。',
        },
        'projcache-no-payload': {
          title: '有 projcache 行，但没有负载',
          detail: '统计还在，目录没了。DSH 尝试打开时会出错或静默失败。',
          fix: '删掉过期行，或恢复对应的负载目录。',
        },
        'mixed-format': {
          title: '同一目录并存两种会话格式',
          detail: 'v4 和旧格式并排。DSH 只会用一个，另一个会变旧。任何同步工具都必须把它们分开处理。',
          fix: '确定你用的是哪个版本，不再需要旧格式时删掉那一份。',
        },
        'archived-but-listed': {
          title: '已归档，却还挂在活跃列表里',
          detail: 'archivedSessionIds 里的 id 不应该同时出现在某个工作区的 sessionIds 数组里。',
          fix: '从 sessionIds 里移除该 id，只保留在 archivedSessionIds。',
        },
        'archived-with-payload': {
          title: '归档的会话仍然占磁盘',
          detail: '归档只是隐藏，并不删除。',
          fix: '不用修。确认永远不再打开再删目录。',
        },
        'pinned-not-listed': {
          title: '已置顶，但不在任何工作区列表里',
          detail: '置顶一个不在列表里的会话，界面上看不到效果。',
          fix: '把该 id 加回工作区，或取消置顶。',
        },
      },
      note: '故意做成只读：这个页面无法写你的目录。每条修复都写成你自己执行的指令。',
      faq: [
        { q: '该选哪个目录？', a: 'DSH 数据根目录——网页版/终端版是 ~/.dsh，桌面版是 ~/.ohdsh。页面会自己去找下面的 storages/ 和 sessions/。' },
        { q: '会上传我的会话吗？', a: '不会。只读目录清单和两个索引 JSON，负载文件根本不会打开。' },
        { q: '能直接帮我修好吗？', a: '暂时不能，而且是故意的。它会精确告诉你是哪个 id 缺在哪，改一行就能修。' },
      ],
    },
    skills: {
      title: 'DeepSeek Harness 技能开销审计 — 谁最吃上下文',
      desc: '选技能目录，看每个技能注入多少 token：常驻成本（名字 + 描述）和全量成本（整个 SKILL.md），并标出哪些描述是复制粘贴。本地运行，不上传。',
      h1: '哪个 DeepSeek Harness 技能最吃上下文',
      lede: '每个装上的技能，在你用它之前就在花上下文。这里估算这笔账：常驻成本（名字 + 描述）和全量成本（整个 SKILL.md）。数字按字符估算，不是模型的 tokenizer；文件大不等于该删，先看你还用不用它。',

      cite: 'Skill Load Audit 是一个浏览器页面，按上下文开销给已安装的 DSH 技能排名。',
      pick: '选择你的技能目录',
      hint: '只读 SKILL.md。token 数是估算：中文约 1 字 1 token，其它文本约 4 字符 1 token。',
      empty: '选一个目录开始审计。',
      kpis: {
        skills: '技能数',
        bytes: '总体积',
        resident: '常驻 tokens',
        full: '全量 tokens',
        duplicates: '重复描述',
      },
      tableH: '单个技能成本',
      cols: ['技能', '描述', '体积', 'Tokens', '占比'],
      findingsH: '发现',
      findings: {
        duplicated: '描述完全相同（通常是复制粘贴）',
        noFrontmatter: '缺 frontmatter',
        noDescription: '缺描述',
        longDescription: '描述过长',
        none: '没有发现结构性问题。',
      },
      note: '是估算不是实测。用它给技能排座次，不要用它预测到 token 的账单。',
      faq: [
        { q: '为什么要两个数？', a: '目录成本（名字+描述）每个会话都要付；全量成本只在技能真正加载时才付。一个体积大但描述短的技能，不用它就很便宜。' },
        { q: '多少算健康？', a: '取决于你的窗口。经验上常驻成本控制在窗口的几个百分点内，一个月没用过的技能就归档。' },
        { q: '会读我整个硬盘吗？', a: '不会。只读你选的那个目录里的文件，而且只读名字是 SKILL.md 的文件。' },
      ],
    },
  },
};
