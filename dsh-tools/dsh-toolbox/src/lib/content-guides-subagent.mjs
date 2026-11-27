// 子 Agent 指南。事实来源：
// https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/subagent.md
// 以及本机 dsh --profile web --dump-config 的 subagent 插件清单。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const SUBAGENT_GUIDE = {
  'guides/subagent': {
    en: {
      title: 'Subagents in DeepSeek Harness — naming, capacity, presets, and when a child stops being resumable',
      desc: 'A subagent is a child execution the parent can start, continue and enumerate. Names follow a 1–32 character rule and cannot be `lead`; the running count excludes the root; a child whose descriptor is gone stays visible as unknown but cannot be continued.',
      h1: 'Subagents in DeepSeek Harness',
      cite: 'A subagent is a child the parent agent starts, can continue later, and can discover afterwards. Creation ancestry, runtime ownership and communication all live on the subagent tree — not on the parent session.',
      lead: [
        'Eight plugins carry this in a web profile: the core `dsh-subagent`, two in-process providers (`dsh-subagent-spawn-in-process` as `spawn`, `dsh-subagent-fork-in-process` as `fork`), the `dsh-tool-subagent` family that exposes delegation to the model, `dsh-tool-subagent-control` for identity and inbox, and `dsh-agent-team` for shared tasks. Several of them ship disabled and are enabled per profile.',
        'Every backend goes through one activation call. The model-facing delegation tools use parent delivery — the result comes back as a message to the parent. Code and workflow consumers can use caller delivery and await the result without injecting anything.',
      ],
      sections: [
        S('What a child actually is', [
          'A local child is a real session with its own runtime, not a function call. It keeps the parent\'s original project, and a cold resume keeps the directory state that was logged for it.',
          'A child that has ended is still listed. What changes is whether its descriptor is available: without one it stays discoverable as `mode: \'unknown\'` and grants no continuation.',
        ]),
        S('Naming: 1–32 characters, and not `lead`', [
          'A requested name must be 1–32 lower-case letters, digits or hyphens, start with a letter, and must not be `lead` — that one is reserved for the root.',
          'Omit it and the parent gets the first free `agent-N`. Names are unique among one parent\'s children, not across the tree.',
        ]),
        S('How a child is displayed', [
          'The displayed name is slash-separated from the root — `reviewer/checker` — but only when every creator below the root is named. If any level went unnamed, the display falls back to the child session id, which is why two children can look identical in a listing while having different identities.',
        ]),
        S('Capacity counts children, not the root', [
          '`running` counts starting, resident and stopping children and excludes the root. `limit` is the configured ceiling — and it is not enforced retroactively: lower the limit after children are already running and `running` can sit above it until they finish.',
          'Observing capacity reserves nothing. It is a read, not a reservation.',
        ]),
        S('A preset can differ from the parent\'s', [
          'Not every backend supports it, but where `agentPreset` is available the child can run a different preset than the parent — that is a capability flag, not a global setting. The same call validates every requested option against the backend\'s capability flags before anything starts.',
        ]),
        S('Which directory a child starts in', [
          'A host may pass an optional `cwd` for the child\'s initial directory; a relative path resolves against the parent\'s current directory. Omit it and the parent\'s directory at admission is captured.',
          'The model-facing delegation tools pass no directory at all — so what the model "sees" as the working directory is whatever was captured, not something it chose.',
        ]),
        S('What survives a resume', [
          'Continuation is a capability of the activation, not of the name. Resuming addresses the same activation; a later activation of the same child is a different object.',
          'A child whose provider is gone still appears in the catalog. It just does not offer continuation, and nothing about that is an error.',
        ]),
        S('Two events worth watching', [
          '`subagent/start` fires when a provider has established a published child; for in-process providers the agent is resolvable during that notification. `subagent/end` pairs with it.',
          'Dispatch is keyed by the subagent tree root, so a listener registered at the root observes every activation in that tree — not just its own direct children.',
        ]),
      ],
      faq: [
        { q: 'Is a subagent a separate process?', a: 'Not necessarily. The shipped providers are in-process (`spawn` and `fork`); external backends are possible through the same activation API, which is why the request carries a provider name rather than a transport.' },
        { q: 'Why does the child show up as `agent-1`?', a: 'Because no name was requested. Omission picks the first free `agent-N` for that parent. Names are per parent, so two different parents can both have an `agent-1`.' },
        { q: 'Does lowering the concurrency limit stop running children?', a: 'No. The limit is checked when new children start; children already running continue, and `running` can remain above a lowered `limit` until they finish.' },
      ],
      related: ['guides/mcp', 'guides/skills', 'guides/cli'],
    },
    zh: {
      title: 'DeepSeek Harness 的子 Agent：命名、容量、preset，以及子任务什么时候不能再续',
      desc: '子 Agent 是父 Agent 能启动、能续、能枚举的子执行。名字 1–32 个字符、不能叫 lead；running 不计 root；描述符没了的历史子仍然可见，但不能再续。',
      h1: 'DeepSeek Harness 的子 Agent',
      cite: '子 Agent 是父 Agent 启动、之后可以继续、也还能再找到的子执行。创建血缘、运行时归属和通信都在子 Agent 树上，不在父会话里。',
      lead: [
        '一个 web profile 里有八个插件参与：核心的 `dsh-subagent`，两个进程内 provider（`dsh-subagent-spawn-in-process` 叫 `spawn`，`dsh-subagent-fork-in-process` 叫 `fork`），把委派暴露给模型的 `dsh-tool-subagent` 一族，管身份和收件箱的 `dsh-tool-subagent-control`，以及管共享任务的 `dsh-agent-team`。其中几个默认关闭，按 profile 逐个开。',
        '所有 backend 走同一次激活调用。模型面向的委派工具用 parent delivery——结果作为一条消息回到父 Agent。代码和工作流用 caller delivery，可以直接 await 结果，不往父会话里插东西。',
      ],
      sections: [
        S('子任务到底是什么', [
          '本地子 Agent 是一个有自己运行时的真实会话，不是一次函数调用。它保留父的原始 project，冷恢复时保留日志里记下的目录状态。',
          '已经结束的子 Agent 仍然在列表里。变的是它的描述符还在不在：没有描述符时它以 `mode: \'unknown\'` 可见，但不再提供续跑能力。',
        ]),
        S('命名：1–32 个字符，且不能叫 `lead`', [
          '请求的名字必须是 1–32 个小写字母、数字或连字符，以字母开头，且不能是 `lead`——那个留给 root。',
          '不传名字，父就会拿到第一个空闲的 `agent-N`。名字在一个父的子之间唯一，不是整棵树唯一。',
        ]),
        S('子任务怎么显示', [
          '显示名从 root 起用斜杠连接，形如 `reviewer/checker`——但前提是 root 之下每一层都有名字。任何一层没命名，显示就退回子会话 id。所以列表里两个看起来一样的条目，身份可能不同。',
        ]),
        S('容量只数子任务，不数 root', [
          '`running` 统计的是正在启动、驻留、正在停止的子任务，不包括 root。`limit` 是配置上限——它不会追溯执行：子任务已经在跑之后再调低 limit，`running` 会一直高于它，直到这些子任务结束。',
          '观察容量不预留任何槽位。它是读，不是占位。',
        ]),
        S('子任务可以跑和父不一样的 preset', [
          '不是每个 backend 都支持，但只要 `agentPreset` 这个能力开着，子就能跑一个区别于父的 preset——这是能力位，不是全局开关。同一次调用会在启动前用 backend 的能力位校验每一个请求选项。',
        ]),
        S('子任务从哪个目录开始', [
          '宿主可以传一个可选的 `cwd` 作为子的初始目录；相对路径相对父的当前目录解析。不传，就在接纳那一刻捕获父所在目录。',
          '模型面向的委派工具根本不传目录——所以模型「看到」的工作目录是被捕获的那个，不是它选的。',
        ]),
        S('续跑时什么会保留', [
          '续跑是这次激活的能力，不是名字的能力。恢复指向同一个激活；同一个子之后再启动一次，是另一个对象。',
          'provider 已经不在的子仍然出现在 catalog 里。只是它不提供续跑，这件事本身不算错误。',
        ]),
        S('两个值得监听的事件', [
          '`subagent/start` 在 provider 建立起一个已发布的子任务时发出；进程内 provider 在这个通知期间就能 `ctx.agents.get()` 拿到它。`subagent/end` 与它配对。',
          '事件派发以子 Agent 树的 root 为键，所以注册在 root 上的监听器能看到整棵树的所有激活，不只是它自己的直接子任务。',
        ]),
      ],
      faq: [
        { q: '子 Agent 是独立进程吗？', a: '不一定。随包发的是进程内 provider（`spawn` 和 `fork`）；外部 backend 可以走同一套激活 API，所以请求里带的是 provider 名，不是传输方式。' },
        { q: '为什么子任务显示成 `agent-1`？', a: '因为没请求名字。不传名字就取该父下第一个空闲的 `agent-N`。名字是按父算的，两个不同的父可以都有 `agent-1`。' },
        { q: '调低并发上限会停掉正在跑的子任务吗？', a: '不会。上限在启动新子任务时检查；已经在跑的继续，`running` 会高于调低后的 `limit`，直到它们结束。' },
      ],
      related: ['guides/mcp', 'guides/skills', 'guides/cli'],
    },
  },
};
