// 五条报错各自的独立页。每页：报错原文、按概率排序的三个原因、一条命令、下一步看什么。
const S = (h, p, code) => ({ h, p, ...(code ? { code } : {}) });

export const ERROR_PAGES = {
  'guides/errors/messages-transport-failed': {
    en: {
      title: 'deepseek messages transport failed — what the error means and what to run',
      desc: 'The model request did not complete. The stage it failed at — before any output, mid-stream, or after a tool call — decides what to check. Three branches, the log fields that separate them, and the retry that proves the fix.',
      h1: 'deepseek messages transport failed',
      cite: 'Transport failed means the request to the model provider never completed — the session is intact, the network path or the provider config is not.',
      lead: ['The message appears where the request ran: the terminal that boots the profile, the desktop app log, or the container log. It is not shown in the browser tab.'],
      sections: [
        S('The error, verbatim', ['It is reported on the model call, and the session keeps the events up to that point. The wording is the same in all three stages below, so the stage has to be read from what arrived before the failure.']),
        S('Failed before any output', [
          'What you see: no assistant text at all, and the request ends after a connect wait or a wait for the first byte.',
          'Check the HTTP status in the log. 401 and 403 point at the key, 404 at the model id, 407 and 502 and 504 at a proxy in front of the provider. If the log has no status at all, the connection never completed.',
          'Read the provider, model and base URL the profile actually uses:',
        ], 'dsh --profile web --dump-config'),
        S('Failed after output started', [
          'What you see: part of the answer arrived, then the stream stopped. DSH streams model output, so an intermediary that buffers or closes idle connections can cut a long answer while short ones pass.',
          'Check whether the cut lands at a similar elapsed time on every retry. If it does, the limit sits outside DSH: try the same prompt without the proxy, or from another network, before changing model settings.',
          'A provider-side 429 during a long answer looks identical from the client. Search the log for the status code: 429 means the request was throttled, not disconnected.',
        ]),
        S('Failed after a tool call', [
          'What you see: the model asked for a tool, the tool ran, and the follow-up request failed. The first request already succeeded, so key and model are fine.',
          'Check the size and duration of the tool result. A very large result, or one that ran past a timeout, can end the turn before the follow-up request is sent. Re-run with a narrower tool input and see whether it completes.',
        ]),
        S('What to read in the log', [
          'Four fields decide most cases: HTTP status, provider name, model id, and the surface that ran the request (command line, desktop app, container). The output of `dsh --version` belongs in any report as well.',
          'Logs carry your prompts and file paths. Read them locally, keep those fields, and remove keys, tokens and personal paths before sharing.',
        ]),
        S('How you know it is fixed', ['Re-run the request that failed, in the same surface, and let it finish. A completed retry is the proof; a configuration that looks right is not.']),
      ],
      faq: [
        { q: 'Does this corrupt the session?', a: 'No. The failed request is an event like any other; the log keeps what happened before it.' },
        { q: 'Why is this not reported as a timeout?', a: 'The failure is raised at the transport layer. A timeout needs a request that stayed open long enough to expire, and these failures often end before that point.' },
        { q: 'Do I need to reinstall?', a: 'No. Nothing in this error points at the install. Reinstall only after the checks above point at a broken binary.' },
      ],
      related: ['guides/errors', 'guides/cli', 'guides/install'],
    },
    zh: {
      title: 'deepseek messages transport failed 怎么修（按失败阶段分三种）',
      desc: '模型请求没走完。先看停在哪一步：还没出字、出到一半、工具调用之后——三种情况要查的东西不一样。这页给判断依据、日志字段和重试标准。',
      h1: 'deepseek messages transport failed',
      cite: 'transport failed 的意思是发往模型服务商的请求没走完，会话本身没事，是网络路径或服务商配置出了问题。',
      lead: ['这条报错出现在请求真正跑的地方：启动 profile 的终端、桌面应用的日志，或容器日志。浏览器标签页里看不到它。'],
      sections: [
        S('报错原文', ['它以一次失败的模型调用出现，会话把之前的事件都留着。三种情况的报错文字一样，所以要看失败之前收到了什么。']),
        S('一、还没出字就失败', [
          '现象：一句回答都没有，请求在连接阶段或等第一个字节时结束。',
          '先看日志里的 HTTP 状态码。401、403 指向 key；404 多为 endpoint 或模型名不对，先核对 profile 里的 base URL 与模型名；407、502、504 指向服务商前面的代理。日志里连状态码都没有，先别下结论：可能连接没建立，也可能响应在上游被吞掉。先确认请求是否发出、endpoint 是否可达。',
          '看清 profile 实际用的是哪个服务商、哪个模型：',
        ], 'dsh --profile web --dump-config'),
        S('二、出到一半断了', [
          '现象：回答已经出来一部分，流忽然停了。DSH 是流式输出，中间设备只要缓冲或掐掉空闲连接，长回答就会被截断，短回答反而没事。',
          '连续重试几次，看断点是不是都落在差不多的秒数。是的话，限制在 DSH 之外：先换一条不走代理的网络，或换个服务商再试，别先改模型参数。',
          '服务商限流（429）在客户端看起来一样。去日志里搜状态码：429 是被限流，不是被断开。',
        ]),
        S('三、工具调用之后失败', [
          '现象：模型调了工具，工具也跑完了，紧接着的请求失败。第一个请求已经成功，说明 key 和模型没问题。',
          '看工具返回的大小和耗时。返回特别大，或跑过了超时，会让这一轮在后续请求发出前就结束。换一个范围更小的工具输入重跑，看能不能走完。',
        ]),
        S('日志里看哪几个字段', [
          '四个字段能定大部分情况：HTTP 状态码、服务商名称、模型 id、以及请求跑在哪（命令行、桌面应用、容器）。版本也要带上：`dsh --version` 的输出。',
          '日志里会有你的提问和文件路径。只在本地看，只留上面几个字段，分享前把 key、令牌和个人路径删掉。',
        ]),
        S('怎么算修好了', ['把刚才失败的那次请求，在同一个地方原样重跑一遍，让它跑完。跑完才算数；配置看起来对不算。']),
      ],
      faq: [
        { q: '会把会话弄坏吗？', a: '不会。失败的请求也是一条事件，日志照样留着它之前发生的事。' },
        { q: '为什么不是超时报错？', a: '失败报在传输层。超时需要请求撑到超时时间才成立，这类失败常常还没到那一步就结束了。' },
        { q: '需要重装吗？', a: '不需要。这条报错里没有指向安装本身的信息；只有上面几步都指向程序损坏时再重装。' },
      ],
      related: ['guides/errors', 'guides/cli', 'guides/install'],
    },
  },

  'guides/errors/corepack-command-not-found': {
    en: {
      title: 'zsh: command not found: corepack — fix it in one command',
      desc: 'Node 25 dropped corepack from the official build. If the command is missing, `corepack enable` will not help — install it with `npm i -g corepack`, or move to Node 24.',
      h1: 'zsh: command not found: corepack',
      cite: 'corepack is the shim Node uses to run pnpm for `dsh plugin`. When the command is missing, the plugin step never reaches pnpm — but why it is missing decides the fix.',
      lead: ['This is a toolchain problem, not a broken DSH install: the CLI still boots.'],
      sections: [
        S('The error, verbatim', ['The shell cannot find the command, so the plugin command stops before pnpm runs.']),
        S('Check three things first', ['Run these in the same terminal that failed. The answers decide which case below applies.'], '# macOS and Linux\nnode -v\ncorepack --version\nwhich -a node\nwhich -a corepack\n\n# Windows PowerShell\nnode -v\ncorepack --version\nwhere.exe node\nwhere.exe corepack'),
        S('Case 1 — corepack exists but the shim is not enabled', [
          'What you see: `corepack --version` prints a version, but `pnpm -v` or `dsh plugin` cannot find it.',
          'Enable the shim, then confirm pnpm resolves. If pnpm still does not resolve, enable that name only with `corepack enable pnpm`.',
        ], 'corepack enable\npnpm -v'),
        S('Case 2 — the terminal uses a different Node', [
          'What you see: `which -a node` lists more than one path, or the version printed by `node -v` is not the one you just installed. nvm, fnm, volta, Homebrew and Microsoft Store builds each put their own copy on PATH.',
          'Switch to the intended version first, then run `corepack enable` in that same shell. Enabling under one Node does not install the shim for another.',
        ], '# example with nvm\nnvm use 24\nnode -v\ncorepack enable'),
        S('Case 3 — corepack is not installed at all', [
          'What you see: `corepack --version` also reports command not found. Node 14.19.0 through 24.x ship corepack; Node 25 and newer no longer bundle it, so it has to be installed with npm.',
          'Install it, then enable the shim:',
        ], 'npm install -g corepack\ncorepack enable\npnpm -v'),
        S('Then retry the command that failed', ['Retry your original plugin command, not a different one. Success is: the command exits 0 and the package appears in the profile list.'], 'dsh plugin --profile web add @deepseek-ai/dsh-otel\ndsh plugin --profile web list'),
        S('If corepack enabled but pnpm still fails', ['Let corepack fetch the pnpm version the profile expects, then retry. If it still fails, the error belongs to pnpm resolution rather than to this page.'], 'corepack prepare pnpm@latest --activate'),
      ],
      faq: [
        { q: 'Does this affect already-installed plugins?', a: 'No. The shim is only needed when plugin management runs; installed plugins load from the profile directory.' },
        { q: 'Can I use pnpm directly?', a: 'You can run pnpm yourself in the profile directory, but `dsh plugin add` is what records the row in the profile manifest.' },
        { q: 'Is Node 25 different?', a: 'Yes. Node 25 and newer no longer ship corepack, so `npm install -g corepack` is the documented path there.' },
      ],
      related: ['guides/errors', 'guides/install', 'plugins'],
    },
    zh: {
      title: 'zsh: command not found: corepack 怎么修（先分清三种情况）',
      desc: 'Node 25 起官方发行版不再带 corepack。命令找不到时，`corepack enable` 也没用——用 `npm i -g corepack` 装上，或者换回 Node 24。',
      h1: 'zsh: command not found: corepack',
      cite: 'corepack 是 Node 用来替 `dsh plugin` 跑 pnpm 的垫片。命令找不到，插件这一步就走不到 pnpm；但为什么找不到，决定了怎么修。',
      lead: ['这是工具链的问题，不是 DSH 装坏了：命令行本身还能启动。'],
      sections: [
        S('报错原文', ['shell 找不到这个命令，插件命令在 pnpm 之前就停了。']),
        S('先确认三件事', ['在报错的那个终端里跑，结果决定下面走哪一档。'], '# macOS 与 Linux\nnode -v\ncorepack --version\nwhich -a node\nwhich -a corepack\n\n# Windows PowerShell\nnode -v\ncorepack --version\nwhere.exe node\nwhere.exe corepack'),
        S('情况一：corepack 在，但垫片没启用', [
          '现象：`corepack --version` 有版本号，但 `pnpm -v` 或 `dsh plugin` 找不到它。',
          '启用垫片，再确认 pnpm 能找到。pnpm 还是没有，就只启用这个名字：`corepack enable pnpm`。',
        ], 'corepack enable\npnpm -v'),
        S('情况二：终端用的是另一个 Node', [
          '现象：`which -a node` 列出不止一个路径，或者 `node -v` 打印的不是你刚装的那个。nvm、fnm、volta、Homebrew、微软商店版各放一份在自己的目录里。',
          '先切到目标版本，再在同一个 shell 里跑 `corepack enable`。在 A 版 Node 下启用，不会给 B 版装垫片。',
        ], '# 以 nvm 为例\nnvm use 24\nnode -v\ncorepack enable'),
        S('情况三：corepack 根本没装', [
          '现象：`corepack --version` 也报找不到。Node 14.19.0 到 24.x 随附 corepack；Node 25 起官方发行版不再随附，需要自己用 npm 装。',
          '先装 corepack，再启用垫片：',
        ], 'npm install -g corepack\ncorepack enable\npnpm -v'),
        S('然后重试刚才失败的那条命令', ['重试你原来那条插件命令，不要换一条。成功标准：命令退出码 0，并且这个包出现在 profile 的列表里。'], 'dsh plugin --profile web add @deepseek-ai/dsh-otel\ndsh plugin --profile web list'),
        S('启用了但 pnpm 仍然失败', ['让 corepack 先把 profile 需要的 pnpm 版本拉下来，再重试。仍然失败，问题在 pnpm 解析，不在这页。'], 'corepack prepare pnpm@latest --activate'),
      ],
      faq: [
        { q: '已经装好的插件会受影响吗？', a: '不会。垫片只在插件管理跑的时候需要，已装插件从 profile 目录加载。' },
        { q: '能直接用 pnpm 吗？', a: '可以在 profile 目录里自己跑 pnpm，但把这一行记进 profile 清单的是 `dsh plugin add`。' },
        { q: 'Node 25 有什么不一样？', a: 'Node 25 起官方发行版不再随附 corepack，要用 `npm install -g corepack` 自己装。' },
      ],
      related: ['guides/errors', 'guides/install', 'plugins'],
    },
  },

  'guides/errors/plugin-incompatible': {
    en: {
      title: 'Plugin X is incompatible with dsh Y — how to read the range and what allow-version does',
      desc: 'The plugin declares engines.dsh and your CLI is outside it. Upgrade dsh, install a matching plugin version, or accept the risk for one package with dsh plugin allow-version.',
      h1: 'Plugin X is incompatible with dsh Y',
      cite: 'The plugin declares an `engines.dsh` range and your CLI is outside it, so it is skipped at boot rather than loaded into a combination that may crash.',
      lead: ['The message names both versions, which is enough to decide without guessing.'],
      sections: [
        S('The error, verbatim', ['It reads like "Plugin dsh-client-ui-aqua@1.3.1 is incompatible with dsh 0.2.1-rc.2".']),
        S('What to check, most likely first', [
          'The plugin was published for a newer dsh line than yours. `engines.dsh` in its package.json is the authority, not the README.',
          'You are on a release candidate and the plugin pinned a narrow window, for example `>=0.2.2-rc.1 <0.2.3-0`.',
          'Two plugins in the same profile disagree about the range, so one of them can never load while the other is installed.',
        ]),
        S('The two real options', [
          'Upgrade dsh to a version inside the range, or install the plugin version that matched your dsh. If you accept the risk for one package, allow that single version:',
        ], 'dsh plugin allow-version <package>'),
        S('If that does not settle it', [
          'Read the range from the tarball rather than the npm page: `npm view <package> engines.dsh`.',
          'If the range excludes your dsh entirely, no allow-version will make it work; the plugin needs an update.',
        ]),
      ],
      faq: [
        { q: 'Does allow-version patch the plugin?', a: 'No. It records an exemption for that package so the boot check passes; the code is unchanged.' },
        { q: 'Where is the exemption stored?', a: 'In the profile directory, alongside the profile manifest — which is why it does not follow you to another profile.' },
      ],
      related: ['guides/errors', 'plugins', 'guides/cli'],
    },
    zh: {
      title: 'Plugin X is incompatible with dsh Y 怎么办（区间怎么看、allow-version 是什么）',
      desc: '插件声明了 engines.dsh，你的命令行不在区间内。升级 dsh、装匹配的插件版本，或用 allow-version 对单个包放行。',
      h1: 'Plugin X is incompatible with dsh Y',
      cite: '插件声明了 `engines.dsh` 区间，你的命令行在区间外，所以启动时被跳过，而不是带着一个可能崩的组合加载。',
      lead: ['报错里两个版本号都写了，够直接判断，不用猜。'],
      sections: [
        S('报错原文', ['形如 "Plugin dsh-client-ui-aqua@1.3.1 is incompatible with dsh 0.2.1-rc.2"。']),
        S('先看这几处，按概率排', [
          '插件是给更新的 dsh 线发布的。权威是它 package.json 里的 `engines.dsh`，不是 README。',
          '你在候选版上，而插件钉了很窄的窗口，比如 `>=0.2.2-rc.1 <0.2.3-0`。',
          '同一个 profile 里两个插件对区间的声明互相矛盾，只要装着一个，另一个就永远加载不了。',
        ]),
        S('只有两条真选择', ['把 dsh 升到区间内，或装回匹配你 dsh 的插件版本。愿意为单个包担风险就放行那一个版本：'], 'dsh plugin allow-version <package>'),
        S('这条没用就看下一步', [
          '从 tarball 读区间，而不是看 npm 页面：`npm view <package> engines.dsh`。',
          '区间完全不包含你的 dsh，allow-version 也救不了，得等插件更新。',
        ]),
      ],
      faq: [
        { q: 'allow-version 会改插件吗？', a: '不会。它只给这个包记一条豁免，让启动检查放行，代码没动。' },
        { q: '豁免记在哪？', a: '记在 profile 目录里、和 profile 清单放一起，所以换一个 profile 就不生效。' },
      ],
      related: ['guides/errors', 'plugins', 'guides/cli'],
    },
  },

  'guides/errors/ebadengine': {
    en: {
      title: 'EBADENGINE — the Node version is too old for DeepSeek Harness',
      desc: 'The package needs Node.js 24.9.0 or newer. npm prints EBADENGINE and may install anyway, then the CLI dies at start-up with a syntax error.',
      h1: 'EBADENGINE',
      cite: 'EBADENGINE means the Node running npm is outside the range the package declares; for DSH that floor is Node.js 24.9.0.',
      lead: ['npm often continues after this warning, which is why the failure shows up later as a syntax error.'],
      sections: [
        S('The error, verbatim', ['npm prints `EBADENGINE Unsupported engine` with the required range and your current version.']),
        S('Why it happens, most likely first', [
          'Node was installed long enough ago that the project floor moved past it.',
          'A per-project `.nvmrc` or a shell default pins an older version than the global one, so `npm install -g` runs under the wrong Node.',
          'A container image tagged `node:lts` from before the floor moved.',
        ]),
        S('The fix', ['Check what you are on, then install the current LTS and re-install DSH.'], 'node --version\nnpm install -g @deepseek-ai/dsh@latest'),
        S('If that does not settle it', [
          'If `node --version` already shows 24.9.0 or newer, the shell is resolving a different npm: compare `which npm` with `which node`.',
          'Inside a container, rebuild the image with `node:24-slim` or newer rather than mutating the running one.',
        ]),
      ],
      faq: [
        { q: 'Does EBADENGINE block the install?', a: 'Not by default. npm warns and proceeds; the failure surfaces at boot, which is why the two look unrelated.' },
        { q: 'Is Node 22 close enough?', a: 'No. The floor is 24.9.0; 22 fails at start-up with a syntax error rather than a version message.' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/docker'],
    },
    zh: {
      title: 'EBADENGINE 怎么办（DeepSeek Harness 要求 Node 24.9.0）',
      desc: '这个包要求 Node.js 24.9.0 或更高。npm 打 EBADENGINE 之后照样装，然后命令行在启动时报语法错误。',
      h1: 'EBADENGINE',
      cite: 'EBADENGINE 的意思是跑 npm 的那个 Node 不在包声明的区间里；对 DSH 来说下限是 Node.js 24.9.0。',
      lead: ['npm 常常只警告不中止，所以真正的失败会晚一步以语法错误出现。'],
      sections: [
        S('报错原文', ['npm 打印 `EBADENGINE Unsupported engine`，同时给出要求的区间和你当前的版本。']),
        S('为什么会这样，按概率排', [
          'Node 装得太久，项目的下限已经从它头上越过去了。',
          '项目里的 `.nvmrc` 或 shell 默认版本钉了更老的 Node，于是 `npm install -g` 跑在错的 Node 上。',
          '容器镜像是下限提高之前打的 `node:lts`。',
        ]),
        S('修法', ['先看当前版本，再装当前 LTS，然后重装 DSH。'], 'node --version\nnpm install -g @deepseek-ai/dsh@latest'),
        S('这条没用就看下一步', [
          '`node --version` 已经是 24.9.0 以上，说明 shell 解析到了另一个 npm：对比 `which npm` 和 `which node`。',
          '在容器里的话，用 `node:24-slim` 或更新重打镜像，别在运行中的容器里改。',
        ]),
      ],
      faq: [
        { q: 'EBADENGINE 会挡住安装吗？', a: '默认不会。npm 警告后继续，失败留到启动时才出现，所以两件事看起来没关系。' },
        { q: 'Node 22 差一点行不行？', a: '不行。下限是 24.9.0，22 会在启动时报语法错误，而不是给版本提示。' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/docker'],
    },
  },

  'guides/errors/host-wildcard-rejected': {
    en: {
      title: '--host refuses 0.0.0.0 — the bind address has to be a concrete interface',
      desc: 'dsh web takes one local IPv4 or IPv6 literal and rejects wildcards on purpose. Pass the LAN address, or resolve the container interface at boot.',
      h1: '--host refuses 0.0.0.0',
      cite: '`--host` accepts one concrete local interface address; `0.0.0.0` is a wildcard and is rejected, so a LAN or container setup that expects it fails at boot.',
      lead: ['The refusal is a policy, not a bug: binding every interface is how a local tool ends up on a public network by accident.'],
      sections: [
        S('The error, verbatim', ['It rejects the wildcard address when the profile boots, before the UI is served.']),
        S('Why people hit it, most likely first', [
          'Copying a container or reverse-proxy recipe that assumes `0.0.0.0` works for every server.',
          'Trying to reach the UI from a phone on the LAN and guessing the wildcard instead of the machine address.',
          'Running inside a container where the interface address is not known when the command is written.',
        ]),
        S('The fix', ['Pass the address you actually want to bind, and add it as a trusted host if the UI will be opened from another device.'],
          'dsh web --host 192.168.1.20 --port 8080 --no-open\ndsh web --host 192.168.1.20 --port 8080 --trusted-host 192.168.1.20:8080'),
        S('If that does not settle it', [
          'Inside a container, resolve the interface at start: `--host $(hostname -i)` in the CMD line, not a hard-coded value.',
          'If the UI loads but its API calls are refused, that is the trusted-host fence, not the bind address — add `--trusted-host`.',
        ]),
      ],
      faq: [
        { q: 'Is there a flag to allow wildcards?', a: 'No. The check rejects wildcard literals by design; bind a specific interface instead.' },
        { q: 'How do I find the right address?', a: '`ipconfig` on Windows, `ip -4 addr show` on Linux; pick the adapter on the same network as the client.' },
      ],
      related: ['guides/errors', 'guides/android', 'guides/docker'],
    },
    zh: {
      title: '--host 拒绝 0.0.0.0 怎么办（绑定地址必须是具体网卡）',
      desc: 'dsh web 只接受一个具体的本机 IPv4 或 IPv6 地址，通配地址是有意拒绝的。填局域网地址，或在容器启动时解析网卡地址。',
      h1: '--host 拒绝 0.0.0.0',
      cite: '`--host` 只接受一个具体的本机网卡地址，`0.0.0.0` 是通配地址会被拒绝，所以按容器或局域网配方写通配的会在启动时失败。',
      lead: ['这是策略不是 bug：绑所有网卡，正是本地工具一不小心暴露到公网的方式。'],
      sections: [
        S('报错原文', ['profile 启动时、界面还没服务出来之前就被拒。']),
        S('为什么会踩到，按概率排', [
          '照抄容器或反代的配方，默认以为 `0.0.0.0` 对任何服务都行。',
          '想让手机在局域网里打开，随手写了通配地址而不是这台机器的地址。',
          '在容器里跑，写命令时还不知道容器自己的网卡地址。',
        ]),
        S('修法', ['填你真正想绑的地址；要从另一台设备打开界面，再加可信主机。'],
          'dsh web --host 192.168.1.20 --port 8080 --no-open\ndsh web --host 192.168.1.20 --port 8080 --trusted-host 192.168.1.20:8080'),
        S('这条没用就看下一步', [
          '在容器里，启动时解析网卡地址：CMD 里写 `--host $(hostname -i)`，不要写死。',
          '界面能开但接口被拒，那是可信主机那道栅栏，不是绑定地址，加 `--trusted-host`。',
        ]),
      ],
      faq: [
        { q: '有没有参数能放开通配？', a: '没有。通配字面量是被设计拒绝的，绑具体网卡。' },
        { q: '怎么找该填的地址？', a: 'Windows 用 `ipconfig`，Linux 用 `ip -4 addr show`，挑和客户端同网段的那个网卡。' },
      ],
      related: ['guides/errors', 'guides/android', 'guides/docker'],
    },
  },

  'guides/errors/no-matching-version': {
    en: {
      title: 'no matching version found for @deepseek-ai/dsh — the registry is the suspect',
      desc: 'The package is real: 48 published versions, latest 0.2.2-rc.5. When npm still reports no matching version, it is reading a different registry, or a lockfile pinned to a release that no longer exists.',
      h1: 'no matching version found for @deepseek-ai/dsh@*',
      cite: 'npm resolves a version range against exactly one registry. If that registry returns no candidates, the install stops before writing anything, and the profile is left untouched.',
      lead: ['The package exists. @deepseek-ai/dsh has 48 published versions; the latest tag points at 0.2.2-rc.5, published 2026-11-18. So this message is about the resolver, not about a missing package.'],
      sections: [
        S('The error, verbatim', ['npm prints the package name and the range it tried to satisfy. The `@*` after the name is the range, not part of the package name.']),
        S('First: which registry answered', ['Run these two and compare. If the first line is not `https://registry.npmjs.org/`, the CLI is reading a mirror.'],
          'npm config get registry\nnpm view @deepseek-ai/dsh dist-tags --registry=https://registry.npmjs.org'),
        S('Case 1 — the mirror has not synced yet', [
          'What you see: the direct query against npmjs.org prints versions, but the install still fails.',
          'npmmirror and cnpm sync on a delay. A release published hours ago can still be absent from the mirror, and the mirror answers "no matching version" rather than "not synced yet".',
        ], 'npm install @deepseek-ai/dsh@latest --registry=https://registry.npmjs.org'),
        S('Case 2 — a lockfile pins a version that is gone', [
          'What you see: installing the project fails while installing the package on its own succeeds.',
          'package-lock.json and pnpm-lock.yaml record exact versions. If that version was unpublished, npm asks for it by name and gets nothing back, even though newer versions exist.',
          'Look for the pinned line before regenerating anything:',
        ], 'grep -n "deepseek-ai/dsh" package-lock.json | head\n# pnpm\ngrep -n "deepseek-ai/dsh" pnpm-lock.yaml | head'),
        S('Case 3 — the range admits nothing', ['The stable line tops out at 0.2.2-rc.5 and the alpha line at 0.2.3-alpha.2. A range like `^0.3.0` has nothing to match, and a range that only admits pre-releases has to spell the pre-release out.'],
          'npm view @deepseek-ai/dsh versions --json | tail -20'),
        S('Then retry and confirm', ['Clear the cached metadata, install by tag, and check which version landed.'],
          'npm cache clean --force\nnpm install @deepseek-ai/dsh@latest\nnpm ls @deepseek-ai/dsh'),
      ],
      faq: [
        { q: 'Is the package deprecated or renamed?', a: 'No. It is published and current: 48 versions, latest 0.2.2-rc.5. Nothing in the registry points at a rename.' },
        { q: 'Does `@*` match pre-release versions?', a: 'It matches whatever the registry advertises for that package. When nothing matches at all, the resolver never gets to compare versions — the registry returned no candidates.' },
        { q: 'Can this break an already installed profile?', a: 'No. Resolution happens before install, so a failure here leaves the profile directory exactly as it was.' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/cli'],
    },
    zh: {
      title: 'no matching version found for @deepseek-ai/dsh 怎么修（先怀疑 registry）',
      desc: '包是真的：48 个已发布版本，latest 标签指向 0.2.2-rc.5。npm 仍报找不到版本时，它在读另一个 registry，或者 lockfile 钉了一个已经不存在的版本。',
      h1: 'no matching version found for @deepseek-ai/dsh@*',
      cite: 'npm 只对一个 registry 解析版本范围。那边没有候选，安装就在写盘之前停下，profile 目录原样不动。',
      lead: ['包是存在的。@deepseek-ai/dsh 已发布 48 个版本，latest 标签指向 0.2.2-rc.5（2026-11-18 发布）。所以这条报错说的是解析器，不是包没了。'],
      sections: [
        S('报错原文', ['npm 会打出包名和它尝试满足的版本范围。名字后面的 `@*` 是范围，不是包名的一部分。']),
        S('第一步：确认是哪个 registry 在回答', ['跑这两条对比。第一行如果不是 `https://registry.npmjs.org/`，说明命令行在读镜像。'],
          'npm config get registry\nnpm view @deepseek-ai/dsh dist-tags --registry=https://registry.npmjs.org'),
        S('情况一：镜像还没同步', [
          '现象：直连 npmjs.org 能打出��本号，但安装照样失败。',
          'npmmirror、cnpm 是延迟同步的。几小时前发布的版本，镜像里可能还没有，而它给出的是「找不到匹配版本」，不是「还没同步」。',
        ], 'npm install @deepseek-ai/dsh@latest --registry=https://registry.npmjs.org'),
        S('情况二：lockfile 钉了一个已经撤掉的版本', [
          '现象：装整个项目失败，单独装这个包反而成功。',
          'package-lock.json 和 pnpm-lock.yaml 记的是精确版本。那个版本一旦被撤销发布，npm 就按名字去要，要不到——尽管更新的版本一直在。',
          '先找到那行，再决定要不要重生成：',
        ], 'grep -n "deepseek-ai/dsh" package-lock.json | head\n# pnpm\ngrep -n "deepseek-ai/dsh" pnpm-lock.yaml | head'),
        S('情况三：版本范围本身匹配不到任何东西', ['稳定线最高到 0.2.2-rc.5，alpha 线到 0.2.3-alpha.2。写 `^0.3.0` 是没有东西可匹配的；只允许预发布的范围，必须把预发布段写出来。'],
          'npm view @deepseek-ai/dsh versions --json | tail -20'),
        S('然后重试并确认', ['清掉该包的缓存元数据，按标签重装，再看落到哪个版本。'],
          'npm cache clean --force\nnpm install @deepseek-ai/dsh@latest\nnpm ls @deepseek-ai/dsh'),
      ],
      faq: [
        { q: '包被废弃或改名了吗？', a: '没有。它在正常发布：48 个版本，最新 0.2.2-rc.5。registry 里没有任何指向改名的信息。' },
        { q: '`@*` 会匹配预发布版本吗？', a: '匹配 registry 为这个包登记的内容。完全匹配不到时，解析器根本走不到版本比较——registry 一个候选都没返回。' },
        { q: '会弄坏已经装好的 profile 吗？', a: '不会。解析发生在安装之前，这一步失败，profile 目录保持原样。' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/cli'],
    },
  },

  'guides/errors/command-not-found-dsh': {
    en: {
      title: 'zsh: command not found: dsh — the binary exists, the PATH does not',
      desc: 'npm writes the dsh binary into a directory your shell never searches. Print the global prefix, check its bin folder, then either add it to PATH or reopen the shell. Three cases, one line each.',
      h1: 'zsh: command not found: dsh',
      cite: 'The CLI is installed. What is missing is either the directory npm puts binaries in, or a shell session still holding the PATH it started with.',
      lead: ['This is a PATH problem, not a failed install: the package is on disk, the shell just cannot find its entry point.'],
      sections: [
        S('The error, verbatim', ['The shell reports the command as unknown, while the install reported success. Both statements are true at once — they describe different directories.']),
        S('Confirm the binary exists', ['Print the global prefix, then look for the entry point inside its bin directory.'],
          'npm prefix -g\nls "$(npm prefix -g)/bin" | grep dsh\n\n# Windows PowerShell\nnpm prefix -g\ndir "$(npm prefix -g)" | findstr dsh'),
        S('Case 1 — the bin directory is not on PATH', ['What you see: the file is listed above, and the shell still cannot run it.'],
          'echo $PATH | tr ":" "\\n" | grep -n "$(npm prefix -g)/bin"'),
        S('Fix it for zsh', ['Append the global bin directory in the file your shell actually reads, then reload it in the current session.'],
          'echo \'export PATH="$(npm prefix -g)/bin:$PATH"\' >> ~/.zshrc\nsource ~/.zshrc\ndsh --version'),
        S('Case 2 — a Node version manager moved the prefix', [
          'What you see: it worked yesterday and does not today. nvm, fnm and volta each own a separate global prefix, so switching Node switches where binaries live.',
          'Compare the prefix under two versions before adding anything to PATH:',
        ], 'node -v\nnpm prefix -g\nnvm use 24\nnpm prefix -g'),
        S('Case 3 — it was installed locally, not globally', ['What you see: the package sits in a project node_modules, and nothing was written to the global bin.'],
          'npx dsh --version\nnpm install -g @deepseek-ai/dsh'),
        S('Then confirm', ['The version printed here should match the tag you installed.'],
          'dsh --version\nwhich dsh'),
      ],
      faq: [
        { q: 'Do I need to reinstall?', a: 'Not if the binary appears in the bin listing. Reinstalling writes the same file to the same place; the PATH is what has to change.' },
        { q: 'Why does it work in one terminal and not another?', a: 'A shell inherits the PATH it started with. A terminal opened before the install, or before an nvm switch, keeps the old one until you open a new one or reload the file.' },
        { q: 'Does this also break `dsh plugin`?', a: 'Yes. The same binary serves both, so if `dsh` is not on PATH the plugin subcommand is not reachable either.' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/cli'],
    },
    zh: {
      title: 'zsh: command not found: dsh 怎么修（二进制在，PATH 没指到）',
      desc: 'npm 把 dsh 写进了一个你的 shell 不搜的目录。打印全局前缀，看它的 bin 里有没有，再决定是加 PATH 还是重开终端。三种情况，各一条命令。',
      h1: 'zsh: command not found: dsh',
      cite: '命令行已经装上了。缺的是 npm 放二进制的那条目录，或者是一个还拿着旧 PATH 的 shell 会话。',
      lead: ['这是 PATH 的问题，不是装失败：文件在磁盘上，shell 找不到它的入口。'],
      sections: [
        S('报错原文', ['shell 说命令不存在，而安装过程报了成功。两句同时成立——它们说的是不同目录。']),
        S('先确认二进制在不在', ['打印全局前缀，再看它的 bin 目录里有没有这个入口。'],
          'npm prefix -g\nls "$(npm prefix -g)/bin" | grep dsh\n\n# Windows PowerShell\nnpm prefix -g\ndir "$(npm prefix -g)" | findstr dsh'),
        S('情况一：bin 目录不在 PATH 里', ['现象：上一步列出来了，shell 还是跑不了。'],
          'echo $PATH | tr ":" "\\n" | grep -n "$(npm prefix -g)/bin"'),
        S('zsh 的修法', ['把全局 bin 目录追加进你的 shell 真正读取的那个文件，然后当场重新加载。'],
          'echo \'export PATH="$(npm prefix -g)/bin:$PATH"\' >> ~/.zshrc\nsource ~/.zshrc\ndsh --version'),
        S('情况二：换了 Node 版本，前缀跟着换了', [
          '现象：昨天能用，今天不行。nvm、fnm、volta 各自有一个全局前缀，切 Node 就是切二进制所在目录。',
          '先对比两个版本下的前缀，再决定往 PATH 里加哪个：',
        ], 'node -v\nnpm prefix -g\nnvm use 24\nnpm prefix -g'),
        S('情况三：装成了局部依赖，不是全局', ['现象：包出现在某个项目的 node_modules 里，全局 bin 什么都没写。'],
          'npx dsh --version\nnpm install -g @deepseek-ai/dsh'),
        S('最后确认', ['这里打出的版本号，应该和刚才装的标签一致。'],
          'dsh --version\nwhich dsh'),
      ],
      faq: [
        { q: '需要重装吗？', a: '如果上一步的 bin 列表里能看到它，就不需要。重装只是把同一个文件写回同一个地方，要改的是 PATH。' },
        { q: '为什么一个终端能用、另一个不能？', a: 'shell 继承的是它启动那一刻的 PATH。装包之前、或切 nvm 之前打开的终端，会一直拿着旧的，直到你重开或重新加载配置文件。' },
        { q: '`dsh plugin` 也受影响吗？', a: '受影响。两个用的是同一个二进制，`dsh` 不在 PATH 里，插件子命令同样调不到。' },
      ],
      related: ['guides/errors', 'guides/install', 'guides/cli'],
    },
  },

  'guides/errors/profile-managed-by-electron': {
    en: {
      title: 'profile "desktop" is managed exclusively by the Electron application — what to run instead',
      desc: 'The CLI refuses to open the desktop profile because the desktop app owns it. One error line, two ways forward: use the app, or boot a different profile name for command-line work.',
      h1: 'error: profile "desktop" is managed exclusively by the Electron application',
      cite: 'The desktop profile belongs to the desktop app. The command line refuses to touch it, so this is a routing error, not a broken install.',
      lead: ['It shows up the moment the CLI parses the profile name, before any plugin loads: `dsh --profile desktop`, `dsh plugin --profile desktop`, `dsh --profile desktop --dump-config`.'],
      sections: [
        S('Why the CLI refuses', [
          'Two processes writing one profile is how settings and session indexes get corrupted. The desktop app creates `desktop` for itself and expects to be its only writer, so the command line stops at the door instead of competing.',
          'Nothing is wrong with the profile itself. Read it from the app, or leave it alone.',
        ]),
        S('Using the desktop app for that profile', [
          'Start the desktop app and do the work there. Its own logs and settings live under the same profile name, so anything you would have run from the CLI belongs in its interface.',
        ]),
        S('Using the command line anyway: pick another profile', [
          'Command-line work wants its own profile. Name one, and boot it:',
        ], 'dsh --profile work --version'),
        S('Fixing scripts that hardcode desktop', [
          'Scripts and shortcuts copied from the desktop app often carry `--profile desktop`. Replace that argument with the profile the script should own, and keep desktop out of automation.',
          'If you need the same plugins, install them into the new profile:',
        ], 'dsh plugin --profile work add @deepseek-ai/dsh-web-app'),
        S('What not to do', [
          'Do not rename or delete the `desktop` profile directory to get around the check. The app looks the profile up by name; a renamed directory is a new empty profile to it, and the sessions under the old path are no longer where it looks.',
          'Do not point two terminals at the same profile to "share" a session. The profile is not a lock; it is a directory that assumes one writer.',
        ]),
        S('How you know it is fixed', [
          'The error line is gone and the command reaches the work it was asked to do: `dsh --profile work --version` prints a version, or the desktop app opens with its own sessions intact.',
        ]),
      ],
      faq: [
        { q: 'Can I enable CLI access to the desktop profile?', a: 'No. There is no flag for it; the check runs before any configuration is read.' },
        { q: 'Does the new profile start empty?', a: 'It starts with the default layout for the profile you boot. Plugins and settings are per profile, so install what you need there.' },
        { q: 'Are my desktop sessions lost?', a: 'No. They stay under the desktop profile, which the app still owns.' },
      ],
      related: ['guides/errors', 'guides/cli', 'guides/install'],
    },
    zh: {
      title: 'profile "desktop" 被桌面应用独占：命令行该怎么改',
      desc: '命令行拒绝打开 desktop profile，因为那个 profile 归桌面应用管。这是一条路由错误，不是装坏了：要么用桌面应用，要么给命令行换一个 profile 名。',
      h1: 'error: profile "desktop" is managed exclusively by the Electron application',
      cite: 'desktop 这个 profile 属于桌面应用，命令行不去碰它。所以这是「走错入口」，不是安装坏了。',
      lead: ['它在 CLI 解析 profile 名字的那一刻就出现，还没加载任何插件：`dsh --profile desktop`、`dsh plugin --profile desktop`、`dsh --profile desktop --dump-config` 都一样。'],
      sections: [
        S('为什么命令行不让用', [
          '两个进程同时写一个 profile，设置和会话索引就是这么坏的。desktop 由桌面应用创建并独占，命令行在门口就停下，而不是去抢写。',
          'profile 本身没问题。要么从桌面应用里读，要么别动它。',
        ]),
        S('用桌面应用做这件事', [
          '打开桌面应用，在里面操作。它的日志和设置都在这个名字下，你原本想在命令行做的事，对应到它的界面里。',
        ]),
        S('一定要用命令行：换一个 profile 名', [
          '命令行的活该有自己的 profile。起一个名字，直接启动：',
        ], 'dsh --profile work --version'),
        S('修掉写死 desktop 的脚本', [
          '从桌面应用抄来的脚本和快捷方式里常带 `--profile desktop`。把那个参数换成脚本该用的 profile，desktop 留给应用自己。',
          '如果新 profile 也要同样的插件，装进去：',
        ], 'dsh plugin --profile work add @deepseek-ai/dsh-web-app'),
        S('不要做的两件事', [
          '不要靠改名或删除 `desktop` 目录绕过检查。应用是按名字找 profile 的，改过名的目录对它是全新空 profile，旧路径下的会话它也不会再去读。',
          '不要让两个终端指向同一个 profile「共用」会话。profile 不是锁，它只是一个假设只有一个写入者的目录。',
        ]),
        S('怎么算修好', [
          '报错消失，命令真正跑到了它该做的事：`dsh --profile work --version` 打出号码，或桌面应用打开后自己的会话都还在。',
        ]),
      ],
      faq: [
        { q: '能不能开个开关让命令行用 desktop？', a: '不能。检查发生在读任何配置之前，没有对应的 flag。' },
        { q: '新 profile 是空的吗？', a: '它带着你启动的那个 profile 的默认布局。插件和设置按 profile 分开，需要什么装进去。' },
        { q: '桌面端的会话会丢吗？', a: '不会。它们还在 desktop profile 里，仍归桌面应用管。' },
      ],
      related: ['guides/errors', 'guides/cli', 'guides/install'],
    },
  },
};
