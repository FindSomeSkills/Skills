// Skills 指南。事实来源：
// https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md
// 以及本机 dsh --profile web --dump-config 的 skill 插件清单。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const SKILLS_GUIDE = {
  'guides/skills': {
    en: {
      title: 'Skills in DeepSeek Harness — where they load from, what the catalog shows, when edits take effect',
      desc: 'A skill is a folder with SKILL.md or a flat .md file. Six roots are scanned in rank order, names must be kebab-case, and nested SKILL.md files are never found. The model only sees the name and description until it loads the body.',
      h1: 'Skills in DeepSeek Harness',
      cite: 'A skill is a piece of reusable instruction the model pulls in on demand. It is not a plugin: nothing is installed, nothing is mounted, and the model only sees a name and a description until it asks for the body.',
      lead: [
        'The family is six packages: `dsh-skill` is the registry, `dsh-skill-filesystem` scans your directories, `dsh-tool-skill` exposes the `skill` tool and writes the catalog into the session, `dsh-skill-office` and `dsh-skill-badge` are packaged providers, and a sixth provider lives inside the Windows sandbox package for ACL diagnosis. `dsh-skill-badge` ships disabled in the CLI, so it only appears in a composed profile when you enable it.',
        'The catalog is a `<system-reminder>` injected before the first model step. It carries `name` and `description` only — no body, no path, no source.',
      ],
      sections: [
        S('The two shapes a skill can take', [
          'A directory bundle, or a flat Markdown file. Nothing else is discovered.',
        ], '.agents/skills/\n  deploy-check/\n    SKILL.md\n  quick-note.md'),
        S('Where they are loaded from', [
          'Six roots, scanned in rank order. Rank only decides duplicates inside one layer; across layers the nearest layer wins outright, and a lower rank never outranks a closer layer.',
          'Rank 600 exists only when `Config.bundledSkillDir` is configured — it is not a default root.',
        ], '100  <projectRoot>/.dsh/skills        project-dsh\n200  <projectRoot>/.agents/skills     project-agents\n300  Config.customSkillDirs           custom\n400  <dshHome>/skills                user-dsh\n500  <agentsHome>/skills             user-agents\n600  Config.bundledSkillDir          bundled (only when configured)'),
        S('Nested files are never found', [
          'Discovery does not recurse. `**/SKILL.md` is explicitly unsupported, so a skill buried at `skills/frontend/react/SKILL.md` is invisible while `skills/react/SKILL.md` is found.',
          'The most common reason a skill "does not show up" is this, not a missing restart.',
        ]),
        S('The project root is the nearest .git ancestor', [
          'For the two project ranks, `<projectRoot>` is the closest ancestor directory that contains `.git`. With no git root, the current working directory is used.',
          'That means the same skill can be found from a monorepo subdirectory, and can also disappear when you run dsh from outside the repository.',
        ]),
        S('Names must be kebab-case', [
          'The name has to match `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Uppercase, underscores and spaces are rejected as an invalid definition rather than quietly normalized.',
        ]),
        S('Frontmatter: two keys that change behaviour', [
          '`name` and `description` are required — a skill missing either is skipped silently, which is one of the reasons a skill never appears. The rest are optional, and the two that change behaviour are `disable-model-invocation` and `user-invocable`, both of which default to `true`.',
          'Setting both to `false` keeps the skill loadable only through code that calls `ctx.skills.get()` — it never enters the model catalog and never appears in a command list.',
        ], '---\nname: deploy-check\ndescription: Run the pre-deploy checklist for this repo\ndisable-model-invocation: false\nuser-invocable: true\n---'),
        S('What the model actually gets', [
          'The catalog is name plus description, XML-escaped, nothing else. Descriptions are capped at 500 characters by default (`catalogDescriptionMaxLength`), and the cap is a consumer config — a longer description is bounded, not rejected.',
          'The result is one wrapper block: `<skill_content name="…">` on the outside, with `<skill_resources>` and `<skill_instructions>` inside it — they are not siblings. Relative scripts and assets referenced in the body are resolved through the skill\'s own base directory; the directory itself is never enumerated.',
          'A user can also type `/name` in a message. That injects the same `<skill_content>` rendering without the model calling the tool, and it is the only way to reach a skill whose `disable-model-invocation` is true.',
        ]),
        S('When an edit takes effect', [
          'Existing roots are watched. Adding or removing a bundle, a flat entry, or changing a skill entry updates the catalog without a restart.',
          'Editing only the body does not produce a catalog message, and it does not need one: full definitions are never cached, so the next `skill` call rereads the file. A body edit changes the next load, not the history.',
          'Resource files inside a bundle are not catalog changes — editing a script a skill calls does not republish anything.',
        ]),
        S('Three failures worth recognising', [
          'Nothing appears: check the shape first (nested or flat), then the name (kebab-case), then the root. A missing root is followed upward one path segment at a time until the watcher can attach, so a typo in the middle of a path silently yields no candidates.',
          'A skill loads but the model never uses it: the description is what routes. A vague one-liner loses to a skill that says when to use it.',
          'Two skills with the same name: the lower rank wins inside one layer. `project-dsh` beats `project-agents`, which beats `custom`, which beats both user roots.',
        ]),
      ],
      faq: [
        { q: 'Do I need to restart dsh after adding a skill?', a: 'No. Existing roots are watched, so a new bundle or a new flat file shows up without a restart. A body-only edit does not even need the watcher, because full definitions are never cached.' },
        { q: 'Can one skill live inside another folder?', a: 'Not for discovery. Nested `**/SKILL.md` is unsupported; each skill must sit directly under one of the six roots as `<name>/SKILL.md` or `<name>.md`.' },
        { q: 'What does the model see before it loads a skill?', a: 'Only the name and description from the catalog, XML-escaped and capped at 500 characters. Body, absolute path and source stay out of the session until the tool is called.' },
      ],
      related: ['guides/mcp', 'guides/subagent', 'guides/cli'],
    },
    zh: {
      title: 'DeepSeek Harness 的 skill 从哪加载、catalog 显示什么、改完什么时候生效',
      desc: '一个 skill 就是一个装 SKILL.md 的目录，或一个扁平的 .md 文件。六个目录按优先级扫描，名字必须是 kebab-case，嵌套的 SKILL.md 永远扫不到。模型在加载正文之前只看得到名字和描述。',
      h1: 'DeepSeek Harness 的 skills',
      cite: 'skill 是一段按需取用的可复用指令。它不是插件：不装东西、不挂载，模型在看到正文之前只拿到一个名字和一段描述。',
      lead: [
        '这一族是六个包：`dsh-skill` 是注册表，`dsh-skill-filesystem` 扫你的目录，`dsh-tool-skill` 提供 `skill` 工具并把 catalog 写进会话，`dsh-skill-office` 与 `dsh-skill-badge` 是打包 provider，第六个在 Windows 沙箱包里做 ACL 诊断。`dsh-skill-badge` 在 CLI 里默认关闭，只有你显式开启才会出现在合成后的 profile 里。',
        'catalog 是第一次模型调用之前注入的一条 `<system-reminder>`，里面只有 `name` 和 `description`，没有正文、没有路径、没有来源。',
      ],
      sections: [
        S('skill 只有两种形状', [
          '一个目录包，或者一个扁平的 Markdown 文件。别的形状不会被发现。',
        ], '.agents/skills/\n  deploy-check/\n    SKILL.md\n  quick-note.md'),
        S('从哪几个目录加载', [
          '六个根目录，按 rank 顺序扫。rank 只在同一层内决定重名；跨层时最近的那层直接胜出，小的 rank 压不过更近的层。',
          'rank 600 只在配置了 `Config.bundledSkillDir` 时才存在，不是默认根。',
        ], '100  <projectRoot>/.dsh/skills        project-dsh\n200  <projectRoot>/.agents/skills     project-agents\n300  Config.customSkillDirs           custom\n400  <dshHome>/skills                user-dsh\n500  <agentsHome>/skills             user-agents\n600  Config.bundledSkillDir          bundled（仅配置后存在）'),
        S('嵌套的 SKILL.md 永远扫不到', [
          '发现过程不递归。`**/SKILL.md` 明确不支持，所以埋在 `skills/frontend/react/SKILL.md` 的 skill 是隐形的，而 `skills/react/SKILL.md` 能找到。',
          '「skill 不出现」最常见的原因就是这个，不是没重启。',
        ]),
        S('项目根是最近那个带 .git 的祖先目录', [
          '两个项目级 rank 里的 `<projectRoot>`，取的是包含 `.git` 的最近祖先目录。没有 git 根时用当前工作目录。',
          '结果是同一个 skill 在 monorepo 子目录里能找到，也可能因为你在仓库外面跑 dsh 而消失。',
        ]),
        S('名字必须是 kebab-case', [
          '名字要匹配 `^[a-z0-9]+(?:-[a-z0-9]+)*$`。大写、下划线、空格会被判成非法定义直接拒掉，不会被悄悄改写。',
        ]),
        S('frontmatter：只有两个键会改行为', [
          '`name` 和 `description` 是必填的——缺一个，这条 skill 会被静默跳过，这也是「skill 不出现」的原因之一。其余字段可选；真正改行为的是 `disable-model-invocation` 和 `user-invocable`，两个默认都是 `true`。',
          '两个都设成 `false`，这个 skill 就只能被代码里调 `ctx.skills.get()` 拿到——它不进模型 catalog，也不出现在命令列表里。',
        ], '---\nname: deploy-check\ndescription: Run the pre-deploy checklist for this repo\ndisable-model-invocation: false\nuser-invocable: true\n---'),
        S('模型到底拿到什么', [
          'catalog 里就是名字加描述，XML 转义，别的都没有。描述默认被截到 500 个字符（`catalogDescriptionMaxLength`），这个上限是消费端的配置——写长了是被截断，不是被拒绝。',
          '正文只有在模型用 `skill` 工具按名字调用时才到。结果是一个外层块：`<skill_content name="…">` 在外，`<skill_resources>` 和 `<skill_instructions>` 在它里面，不是三个并列的块。正文里引用的相对脚本和素材，通过这个 skill 自己的基础目录解析；目录本身不会被列出来。',
          '用户也可以直接在消息里打 `/name`。它注入同一份 `<skill_content>`，不需要模型去调工具；`disable-model-invocation` 设成 true 的 skill，只有这条路能到。',
        ]),
        S('改完什么时候生效', [
          '已存在的根目录有监听。加一个包、加一个扁平文件、改一个 skill 条目，catalog 会跟着变，不用重启。',
          '只改正文不会产生 catalog 消息，也不需要：完整定义从不缓存，下一次 `skill` 调用会重新读文件。改正文影响的是下一次加载，不是历史记录。',
          '包里的资源文件不算 catalog 变化——改一个被 skill 调用的脚本，不会触发任何重发。',
        ]),
        S('三种值得记住的失败', [
          '什么都没出现：先看形状（嵌套还是扁平），再看名字（kebab-case），最后看根目录。缺失的根会从最近的已存在祖先往下逐段挂监听，所以路径中间打错一个词，结果是一个候选都没有，不会有报错。',
          '能加载但模型不用：路由靠描述。一句含糊的话，比不过一个说清了「什么时候用我」的 skill。',
          '两个同名 skill：同一层里 rank 小的赢。`project-dsh` 胜过 `project-agents`，再胜过 `custom`，再胜过两个用户级根。',
        ]),
      ],
      faq: [
        { q: '加完 skill 要重启 dsh 吗？', a: '不用。已有根目录有监听，新加的包或扁平文件会自己出现。只改正文连监听都不需要，因为完整定义从不缓存。' },
        { q: '一个 skill 能放在另一个文件夹里面吗？', a: '发现过程不支持。嵌套的 `**/SKILL.md` 扫不到，每个 skill 必须直接躺在六个根之一下面，写成 `<name>/SKILL.md` 或 `<name>.md`。' },
        { q: '加载之前模型看得到什么？', a: '只有 catalog 里的名字和描述，XML 转义，上限 500 字。正文、绝对路径、来源都不进会话，直到工具被调用。' },
      ],
      related: ['guides/mcp', 'guides/subagent', 'guides/cli'],
    },
  },
};
