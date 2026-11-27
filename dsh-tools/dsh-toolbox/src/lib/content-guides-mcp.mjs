// MCP 指南。事实来自官方 README：
// https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/mcp/mcp-client/README.md
// 以及本机 dsh --profile web --dump-config 的插件清单（dsh-mcp-client / mcp-manager / mcp-resources）。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const MCP_GUIDE = {
  'guides/mcp': {
    en: {
      title: 'MCP servers in DeepSeek Harness — one entry per server, tools named mcp__server__tool',
      desc: 'dsh-mcp-client turns an external MCP server into native tools. Two transports, the field that decides whether a failed server blocks startup, and the environment rule that catches everyone: variables named TOKEN or SECRET never reach the child.',
      h1: 'MCP servers in DeepSeek Harness',
      cite: 'An MCP server becomes a set of native tools named `mcp__<serverName>__<toolName>`. The model calls them like any other tool; nothing about the call path is special.',
      lead: [
        'Two packages ship in every profile: `dsh-mcp-client` bridges a server, `dsh-mcp-resources` reads its resources. No server is enabled by default — an empty configuration adds no tools and no prompt text.',
        "Configuration goes in the profile patch file, one entry per server. If a server fails to connect, the harness still starts; that server's tools simply do not appear, and the failure is logged.",
      ],
      sections: [
        S('The minimal entry', [
          'One entry, one server. `serverName` is the namespace that prefixes every tool it publishes, so it has to be unique inside one registration scope.',
        ], "- id: mcp-github\n  name: '@deepseek-ai/dsh-mcp-client'\n  config:\n    serverName: github\n    transport: stdio\n    command: npx\n    args: ['-y', '@modelcontextprotocol/server-github']\n    env:\n      GITHUB_TOKEN: !!js process.env.GITHUB_TOKEN"),
        S('Two transports', [
          '`stdio` runs a local program and talks over its pipes. `streamable-http` talks to a service. For stdio, `command`, `args`, `env` and `cwd` apply; for HTTP, `url` and `headers` do.',
          'A stdio server is probed with a temporary process during negotiation before the serving process starts, so a broken command shows up at startup rather than at the first call.',
        ], "- id: mcp-web\n  name: '@deepseek-ai/dsh-mcp-client'\n  config:\n    serverName: web\n    transport: streamable-http\n    url: http://localhost:3000/mcp\n    headers:\n      Authorization: !!js '`Bearer ${process.env.MCP_TOKEN}`'"),
        S('How tools are named', [
          'A tool called `create_issue` on the server named `github` becomes `mcp__github__create_issue`. The remote `serverInfo.name` is never used — it is untrusted and can change between versions.',
          'Two servers may both publish `search`; they coexist as `mcp__github__search` and `mcp__web__search`. Two entries using the same `serverName` do not: the later one fails to load.',
          'The plain shape is not universal. A name that cannot survive the function-name contract — 64 characters at most, `[A-Za-z0-9_-]` — is normalized lossily and a 12-character SHA-256 digest is appended, so two different tools never collapse into one name. Long tool names therefore do not read as `mcp__server__tool`.',
        ]),
        S('The environment rule that catches people', [
          'A stdio child does not inherit your shell unchanged. Every ambient variable whose name contains KEY, PASSWORD, SECRET or TOKEN as a substring is dropped — that includes `MAX_TOKENS` and `TOKENIZER_PATH`, not just whole words — along with every `DSH_*` name, before the configured `env` is merged on top.',
          'So `GITHUB_TOKEN` in your shell does nothing here. It has to be written into `env` explicitly, as in the first example. This is deliberate: it keeps a stray secret from reaching a third-party process you just downloaded.',
        ]),
        S('When a server is slow, or dies', [
          'Calls time out at 60 seconds by default (`toolCallTimeoutMs`). Reconnection is on by default: the first retry waits 500 ms, the delay doubles up to 30 seconds, and after ten consecutive failures the tools are withdrawn until you reload the configuration.',
          'That ten is not a lifetime score. A connection that stays up longer than the 30-second ceiling resets the attempt budget, so a server that flaps once a day never exhausts it.',
          '`failOnStartupError: true` is the opposite posture — a server that cannot connect rejects plugin activation instead of starting with a missing tool set. Leave it off unless the profile is useless without that server.',
        ]),
        S('Serving a large tool set without paying for it every turn', [
          "Every registered tool's definition enters every request. For a server with dozens of tools, set `toolLoading: on-demand`: the system prompt then lists each tool's name and first line only, and the model loads what it needs through `mcp__<serverName>__load_tools`.",
          'A loaded tool joins only the agent that loaded it — subagents and resumed sessions start without it.',
        ], '    toolLoading: on-demand\n    catalogDescriptionMaxLength: 160'),
        S('Verifying it actually connected', [
          'The composed profile lists the plugin entry; the log carries the connection result. Then ask the model to use one tool that only that server provides.',
        ], 'dsh --profile web --dump-config | grep -A 4 mcp'),
        S('Two limits worth knowing before you plan around them', [
          'MCP prompt templates are not supported. Server instructions are passed through as literal text; the template mechanism is not. Those instructions are also capped at 32,768 UTF-8 bytes — a longer value rejects the connection instead of being truncated.',
          'OAuth entries need a browser that reaches the DSH host server directly on its own bind address and port. A browser that only reaches DSH through a proxy or a reverse proxy cannot finish the authorization callback.',
        ]),
      ],
      faq: [
        { q: 'Does adding a server cost tokens on every request?', a: 'Yes, while its tools are registered: every tool description and input schema enters each request, and the server-qualified name adds tokens to every definition and call. `toolLoading: on-demand` replaces that cost with one catalog line per tool until an agent loads it.' },
        { q: 'What happens when a server crashes mid-session?', a: 'The last known tools stay listed but calls to them fail until the server comes back. After ten consecutive failed reconnect attempts the tools are removed and reconnection stops until you reload the configuration or restart the harness.' },
        { q: 'Can I point two entries at the same server?', a: 'Not with the same `serverName` — the second entry fails to load with a clear error. Give it a different name and the two tool sets coexist under separate prefixes.' },
      ],
      related: ['guides/skills', 'guides/subagent', 'guides/cli'],
    },
    zh: {
      title: 'DeepSeek Harness 怎么接 MCP 服务器（一个 entry 一个 server）',
      desc: 'dsh-mcp-client 把外部 MCP 服务器变成原生工具，名字是 mcp__<server>__<tool>。两种传输、一个决定「服务器挂了要不要拦住启动」的字段，还有一条最容易踩的规则：名字带 TOKEN 的变量不会传进子进程。',
      h1: 'DeepSeek Harness 接 MCP 服务器',
      cite: '一个 MCP 服务器会变成一组原生工具，名字是 `mcp__<serverName>__<工具名>`。模型调用它们和调用别的工具没区别。',
      lead: [
        '每个 profile 都带两个包：`dsh-mcp-client` 负责接服务器，`dsh-mcp-resources` 负责读资源。默认不启用任何服务器——配置为空时不加工具，也不加提示词。',
        '配置写在 profile 的 patch 文件里，一个服务器一个 entry。服务器连不上时，harness 照样启动，只是那批工具不出现，失败会写进日志。',
      ],
      sections: [
        S('最小的一条配置', [
          '一个 entry 一个服务器。`serverName` 是命名空间，会加在它发布的每个工具前面，所以在同一个注册范围里必须唯一。',
        ], "- id: mcp-github\n  name: '@deepseek-ai/dsh-mcp-client'\n  config:\n    serverName: github\n    transport: stdio\n    command: npx\n    args: ['-y', '@modelcontextprotocol/server-github']\n    env:\n      GITHUB_TOKEN: !!js process.env.GITHUB_TOKEN"),
        S('两种传输', [
          '`stdio` 跑一个本地程序，走它的管道；`streamable-http` 连一个服务。stdio 用 `command`、`args`、`env`、`cwd` 四个字段，HTTP 用 `url` 和 `headers`。',
          'stdio 服务器在协商阶段会先起一个临时探针进程，所以命令写错在启动时就暴露，不会拖到第一次调用。',
        ], "- id: mcp-web\n  name: '@deepseek-ai/dsh-mcp-client'\n  config:\n    serverName: web\n    transport: streamable-http\n    url: http://localhost:3000/mcp\n    headers:\n      Authorization: !!js '`Bearer ${process.env.MCP_TOKEN}`'"),
        S('工具名怎么来的', [
          '服务器 `github` 上叫 `create_issue` 的工具，对外是 `mcp__github__create_issue`。远端自己的 `serverInfo.name` 不参与——那个值不可信，升级时还会变。',
          '两个服务器都提供 `search` 也没事，它们各自是 `mcp__github__search` 和 `mcp__web__search`。但两个 entry 用同一个 `serverName` 不行，后加载的那个会直接报错。',
          '这个形状不是永远成立。名字塞不进函数名约定——最多 64 字符、只允许 `[A-Za-z0-9_-]`——时会被有损归一化，并在末尾追加 12 位 SHA-256 摘要，防止两个不同的工具塌成同一个名字。所以长工具名看到的不是 `mcp__server__tool` 这个样子。',
        ]),
        S('最容易踩的一条：环境变量会被清掉', [
          'stdio 子进程不会原样继承你的 shell。所有名字里带 KEY、PASSWORD、SECRET、TOKEN 的变量，以及所有 `DSH_*`，都会在合并你写的 `env` 之前被丢掉。',
          '所以 shell 里 export 的 `GITHUB_TOKEN` 在这里不起作用，必须像第一个例子那样显式写进 `env`。这是有意为之：防止你刚下载的第三方进程顺手拿到别的密钥。',
        ]),
        S('服务器慢、或者挂了会怎样', [
          '单次调用默认 60 秒超时（`toolCallTimeoutMs`）。重连默认开着：第一次等 500 毫秒，之后每次翻倍，上限 30 秒；连续失败十次后工具被撤下，直到你改配置或重启。',
          '那个「十次」不是终身计数。连接稳定超过 30 秒的上限之后，尝试预算会清零，所以一天掉一次的服务器永远用不完。',
          '`failOnStartupError: true` 是反过来的姿态——连不上就拒绝插件激活，而不是带着缺失的工具集启动。除非少了它整个 profile 没意义，否则别开。',
        ]),
        S('工具很多，又不想每一轮都付 token', [
          '每个已注册工具的定义都会进每一次请求。服务器有几十个工具时，设 `toolLoading: on-demand`：系统提示只列工具名和第一行描述，模型需要时用 `mcp__<serverName>__load_tools` 加载。',
          '被加载的工具只属于加载它的那个 agent，子 agent 和恢复的会话都不会带上。',
        ], '    toolLoading: on-demand\n    catalogDescriptionMaxLength: 160'),
        S('怎么确认真的接上了', [
          '合成后的 profile 里能看到这条插件；日志里有连接结果。然后让模型调一个只有那台服务器才有的工具。',
        ], 'dsh --profile web --dump-config | grep -A 4 mcp'),
        S('两条限制，规划之前先知道', [
          '不支持 MCP 的 prompt template。服务器返回的 instructions 会作为原文进入系统提示，模板那套机制没有。这些 instructions 还有 32,768 字节上限，超了直接拒绝连接，不是截断。',
          'OAuth 那条要求浏览器能直连 DSH 宿主自己的地址和端口。只通过代理或反向代理访问 DSH 的浏览器，完不成授权回调。',
        ]),
      ],
      faq: [
        { q: '接一个服务器会一直消耗 token 吗？', a: '工具注册期间会：每个工具的描述和参数结构都进每一次请求，带服务器前缀的名字本身也会加量。`toolLoading: on-demand` 把这份开销换成每个工具一行目录，直到 agent 真的加载它。' },
        { q: '服务器中途崩了会怎样？', a: '工具还在列表里，但调用会失败，直到它恢复。连续十次重连失败后工具被撤下、重连停止，改配置或重启 harness 才恢复。' },
        { q: '两个 entry 能指向同一个服务器吗？', a: '`serverName` 不同就可以，两套工具各自带前缀并存。用同一个名字不行，后加载的会直接报错。' },
      ],
      related: ['guides/skills', 'guides/subagent', 'guides/cli'],
    },
  },
};
