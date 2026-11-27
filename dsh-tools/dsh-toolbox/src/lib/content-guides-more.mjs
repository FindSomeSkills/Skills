// 两个新 Guide：android、docker。命令与参数来自本机 dsh web --help 的实际输出。
export const MORE_GUIDES = {
  'guides/android': {
    en: {
      title: 'DeepSeek Harness Android — three ways to use it on a phone',
      desc: 'No official Android app. Three paths: open the web UI from the phone, run the runtime on the phone with a community build, or reach a computer over the network. What each needs, and which one we verified.',
      h1: 'DeepSeek Harness on Android',
      cite: 'There is no official Android app. What works today is the web UI served from a computer, or a third-party Android build that runs the runtime on the phone itself.',
      lead: [
        'Three different requests hide behind "Android": read a session on the phone, run DSH without a computer at all, or reach a machine you left at home.',
        'The first needs no app and is what the rest of this page documents. The second exists as a community project. The third is a network setup, not an Android feature.',
      ],
      sections: [
        {
          h: 'Which of the three you want',
          p: [
            '1. Use DSH from the phone, runtime on a computer. Run `dsh web` bound to the machine LAN address and open that URL in the phone browser. This is the supported path and the rest of this page covers it.',
            '2. Run DSH on the phone itself. A community build exists at [dphmoblie/deepseek-harness-android](https://github.com/dphmoblie/deepseek-harness-android): it packages an Ubuntu runtime through PRoot, targets arm64-v8a, needs Android 8.0 or newer, and does not require root. It is third-party software — we do not distribute it and cannot vouch for its releases; read its README and release notes before installing.',
            '3. Reach a computer from the phone. A tunnel or a VPN into your own machine, then open the web UI. That is networking, not an Android feature, and nothing on this page changes it.',
          ],
        },
        {
          h: 'Bind it to an address the phone can see',
          p: [
            '`--host` takes one concrete local IPv4 or IPv6 literal — wildcard addresses are rejected, so `0.0.0.0` will not work. Use the machine\'s LAN address, then open the same URL on the phone.',
            'If the UI loads but its API calls are refused, add the authority the phone uses as a trusted host: `--trusted-host 192.168.1.20:8080`.',
          ],
          code: 'dsh web --host 192.168.1.20 --port 8080 --no-open\ndsh web --host 192.168.1.20 --port 8080 --trusted-host 192.168.1.20:8080',
        },
        {
          h: 'Finding the address to pass',
          p: [
            'On Windows, `ipconfig` lists the IPv4 address of the active adapter. On Linux, `ip -4 addr show` does the same. Use the one on the same network as the phone — a VPN or a second adapter will give you an address the phone cannot route to.',
          ],
          code: 'ipconfig\nip -4 addr show',
        },
        {
          h: 'What the phone can and cannot do',
          p: [
            'It can read sessions, send messages and use the tools the profile exposes, because all of that happens on the host machine.',
            'It cannot run the CLI. Anything that needs `dsh plugin`, `--dump-config` or a local file drop still needs a terminal on the host.',
          ],
        },
      ],
      faq: [
        { q: 'Is there an official Android app?', a: 'No. Neither the npm package nor the shipped profiles include a mobile build. A third-party build exists at dphmoblie/deepseek-harness-android; we do not distribute it.' },
        { q: 'Why does 0.0.0.0 not work?', a: '`--host` accepts one concrete local interface literal; wildcard addresses are rejected on purpose. Pass the LAN address instead.' },
        { q: 'Do sessions sync to the phone?', a: 'No. The phone is a browser client; sessions stay in `$DSH_HOME` on the machine running `dsh web`.' },
      ],
      related: ['guides/desktop', 'guides/install', 'guides/cli'],
    },
    zh: {
      title: 'DeepSeek Harness 手机怎么用（三条路，一条不用装 App）',
      desc: 'DSH 没有官方安卓 App。三条路：手机浏览器连电脑、用社区版在手机上跑、或者网络连回自己家那台机器。各自要什么，哪条我们验证过。',
      h1: 'DeepSeek Harness 在安卓上用',
      cite: 'DeepSeek Harness 没有官方安卓 App。现在能用的是两种：电脑上跑 `dsh web`、手机浏览器打开；或者用第三方安卓构建，直接在手机上跑运行时。',
      lead: [
        '“安卓”背后其实是三种需求：手机上读一下会话、完全不用电脑、或者连回家里那台机器。',
        '第一种不用装任何 App，也是这页后面讲的内容。第二种有社区项目。第三种是网络配置，不是安卓功能。',
      ],
      sections: [
        {
          h: '你要的是哪一种',
          p: [
            '1. 手机上用，运行时留在电脑。把 `dsh web` 绑到这台机器的局域网地址，手机浏览器打开同一个地址。这是官方支持的路，本页后面讲的就是它。',
            '2. 直接在手机上跑。社区有构建：[dphmoblie/deepseek-harness-android](https://github.com/dphmoblie/deepseek-harness-android)，用 PRoot 在用户态跑 Ubuntu，面向 arm64-v8a，要求 Android 8.0 以上，不需要 root。它是第三方软件——我们不分发，也不为它的发布背书；装之前先读它的 README 和发布说明。',
            '3. 从手机连回自己的电脑。用隧道或 VPN 进自己那台机器，再打开网页界面。这是网络配置，不是安卓功能，这页不改变它。',
          ],
        },
        {
          h: '绑到手机能访问的地址',
          p: [
            '`--host` 只接受一个具体的本机 IPv4 或 IPv6 地址，通配地址会被拒绝，所以 `0.0.0.0` 不行。填这台机器的局域网地址，然后在手机上打开同一个地址。',
            '如果界面能打开但接口被拒，把手机用的那个地址加进可信主机：`--trusted-host 192.168.1.20:8080`。',
          ],
          code: 'dsh web --host 192.168.1.20 --port 8080 --no-open\ndsh web --host 192.168.1.20 --port 8080 --trusted-host 192.168.1.20:8080',
        },
        {
          h: '先查这台机器的局域网地址',
          p: [
            'Windows 上用 `ipconfig` 看活动网卡的 IPv4 地址；Linux 上用 `ip -4 addr show`。挑和手机同网段的那个——VPN 或第二块网卡给出的地址，手机路由不到。',
          ],
          code: 'ipconfig\nip -4 addr show',
        },
        {
          h: '手机能做什么、不能做什么',
          p: [
            '能读会话、发消息、用 profile 暴露出来的工具，因为这些都发生在宿主机上。',
            '不能跑命令行。凡是需要 `dsh plugin`、`--dump-config` 或者拖本地文件的，还得在宿主机终端里做。',
          ],
        },
      ],
      faq: [
        { q: '官方有安卓 App 吗？', a: '没有。npm 包和随包 profile 里都没有移动端构建。第三方构建在 dphmoblie/deepseek-harness-android，我们不分发它。' },
        { q: '为什么 `0.0.0.0` 不行？', a: '`--host` 只接受一个具体的本机地址，通配地址是有意拒绝的。填局域网地址。' },
        { q: '会话会同步到手机吗？', a: '不会。手机是浏览器客户端，会话留在跑 `dsh web` 那台机器的 `$DSH_HOME` 里。' },
      ],
      related: ['guides/desktop', 'guides/install', 'guides/cli'],
    },
  },

  'guides/docker': {
    en: {
      title: 'DeepSeek Harness in Docker — a Dockerfile that actually boots',
      desc: 'A minimal Dockerfile for the dsh CLI on Node 24, the port mapping command, and the one flag you need because --host rejects 0.0.0.0.',
      h1: 'DeepSeek Harness in Docker',
      cite: 'There is no official DSH image: build one from `node:24-slim`, install `@deepseek-ai/dsh`, and publish port 8080 from `dsh web`.',
      lead: [
        'DSH needs Node.js 24.9.0 or newer, so the base image is `node:24-slim` rather than an older tag. Everything else is one npm install and one command.',
        'The one trap is binding: `--host` refuses wildcard addresses, so a container that runs `--host 0.0.0.0` will not start. Resolve the container interface at boot instead.',
      ],
      sections: [
        {
          h: 'Dockerfile',
          p: [
            'Sessions live in `$DSH_HOME`, which defaults to `~/.dsh` — inside the container that is `/root/.dsh`. Mount it, or every rebuild loses the session list.',
          ],
          code: 'FROM node:24-slim\nRUN npm install -g @deepseek-ai/dsh\nWORKDIR /work\nEXPOSE 8080\nCMD ["sh", "-c", "dsh web --port 8080 --no-open --host $(hostname -i)"]',
        },
        {
          h: 'Build and run',
          p: [
            'Two volumes: `dsh-home` keeps sessions between runs, and the current directory is mounted as the workspace so the agent sees your project.',
          ],
          code: 'docker build -t dsh-web .\ndocker run --rm -p 8080:8080 -v dsh-home:/root/.dsh -v "$PWD:/work" dsh-web',
        },
        {
          h: 'Why not --host 0.0.0.0',
          p: [
            '`--host` takes one concrete IPv4 or IPv6 literal of a local interface and rejects wildcard addresses. In a container the interface address is not known when you write the command, so pass `$(hostname -i)` and let the shell resolve it at start-up.',
            'If you need TLS, mount the PEM chain and key and add `--tls-cert` and `--tls-key`; both flags must be given together.',
          ],
        },
      ],
      faq: [
        { q: 'Is there an official DeepSeek Harness Docker image?', a: 'Not from the published packages we checked. The Dockerfile here builds from `node:24-slim` and installs `@deepseek-ai/dsh` from npm.' },
        { q: 'Why does the container exit immediately?', a: 'Most often the host flag: `--host 0.0.0.0` is rejected by design. Use the container interface address, or `$(hostname -i)` as above.' },
        { q: 'Where do sessions go after a rebuild?', a: 'They stay if you mount a volume at `/root/.dsh`, which is `$DSH_HOME` inside the container. Without the volume they go away with the container.' },
      ],
      related: ['guides/install', 'guides/cli', 'guides/android'],
    },
    zh: {
      title: 'DeepSeek Harness 怎么用 Docker 跑',
      desc: '给 dsh 命令行用的最小 Dockerfile（Node 24）、端口映射命令，以及因为 --host 拒绝 0.0.0.0 而必须处理的那个参数。',
      h1: '用 Docker 跑 DeepSeek Harness',
      cite: 'DSH 没有官方镜像：用 `node:24-slim` 自己构建，装 `@deepseek-ai/dsh`，从 `dsh web` 映射 8080 端口。',
      lead: [
        'DSH 要求 Node.js 24.9.0 或更高，所以基础镜像是 `node:24-slim`，不能用更老的 tag。剩下就是一次 npm 安装加一条命令。',
        '唯一的坑在绑定地址：`--host` 拒绝通配地址，容器里写 `--host 0.0.0.0` 起不来。要在启动时解析容器自己的接口地址。',
      ],
      sections: [
        {
          h: 'Dockerfile',
          p: [
            '会话存在 `$DSH_HOME`，默认 `~/.dsh`——容器里就是 `/root/.dsh`。挂出来，否则每次重建都丢会话列表。',
          ],
          code: 'FROM node:24-slim\nRUN npm install -g @deepseek-ai/dsh\nWORKDIR /work\nEXPOSE 8080\nCMD ["sh", "-c", "dsh web --port 8080 --no-open --host $(hostname -i)"]',
        },
        {
          h: '构建与运行',
          p: [
            '两个挂载：`dsh-home` 让会话跨次保留，当前目录挂成工作区，agent 就能看到你的项目。',
          ],
          code: 'docker build -t dsh-web .\ndocker run --rm -p 8080:8080 -v dsh-home:/root/.dsh -v "$PWD:/work" dsh-web',
        },
        {
          h: '为什么不能用 --host 0.0.0.0',
          p: [
            '`--host` 只接受一个具体的本机 IPv4 或 IPv6 地址，通配地址会被拒绝。容器里的接口地址写命令时还不知道，所以传 `$(hostname -i)`，让 shell 在启动时解析。',
            '要 TLS 就挂上 PEM 证书链和私钥，再加 `--tls-cert` 与 `--tls-key`；这两个参数必须一起给。',
          ],
        },
      ],
      faq: [
        { q: '官方有 DeepSeek Harness 的 Docker 镜像吗？', a: '我们核过的发布包里没有。这里的 Dockerfile 从 `node:24-slim` 构建，再从 npm 装 `@deepseek-ai/dsh`。' },
        { q: '容器刚起来就退出？', a: '多半是 host 参数：`--host 0.0.0.0` 被有意拒绝。用容器接口地址，或者像上面那样写 `$(hostname -i)`。' },
        { q: '重建后会话还在吗？', a: '挂了 `/root/.dsh` 卷就在，那是容器里的 `$DSH_HOME`；没挂就跟容器一起没了。' },
      ],
      related: ['guides/install', 'guides/cli', 'guides/android'],
    },
  },
  'guides/dsh-bus': {
    en: {
      title: 'dsh-bus — send messages between your own DSH machines',
      desc: 'A command line tool that passes prompts and replies between your own machines through a private git repository. No server, no account, no port forwarding, no truncated code fences.',
      h1: 'Send messages between your DSH machines',
      cite: 'dsh-bus writes each message into a private git repository you own, and the other machine reads it with a `git pull`. No server, no account, no port forwarding.',
      lead: [
        'Copying prompts through a chat app loses the tail of long code blocks and leaves no receipt. This keeps the text byte for byte, records a hash, and writes an ack when the other side has read it.',
        'Works with two machines or ten. Each machine registers a name once; after that it is one command to send and one to read.',
      ],
      sections: [
        {
          h: 'What one message contains',
          p: [
            'The text, the sender, the recipient, a timestamp, the byte count and a SHA-256 of the text. The receiver recomputes both numbers and refuses the message when they disagree.',
            'Attachments are recorded as a name and a hash; add `--with-paths` when you also want the sender file path. Files up to 256 KB can travel inline, stored once under their hash, and pulled back with `get`.',
          ],
        },
        {
          h: 'Install on each machine',
          p: [
            'Needs Node.js 20 or newer and git. Install the tool one of two ways — the [release package](https://github.com/FindSomeSkills/dsh-bus/releases/latest) is the one that needs no npm account — then point it at a private repository you own; that repository is the mailbox.',
          ],
          code: 'git clone https://github.com/FindSomeSkills/dsh-bus.git\n\n# or unzip dsh-bus-0.3.2.zip from Releases, cd into the folder you unzipped, then run node bin/dsh-bus.mjs help',
        },
        {
          h: 'Point it at your mailbox',
          p: [
            'One repository holds every device. Make it private: message bodies are stored as plain text. After init, ~/.dsh-bus/config.json exists and status prints configured true; after heartbeat, state/<device>/heartbeat.json appears in the repository.',
          ],
          code: 'node bin/dsh-bus.mjs init --repo https://github.com/your-name/dsh-bus-data.git --device mac-mini\nnode bin/dsh-bus.mjs heartbeat',
        },
        {
          h: 'Send, read, acknowledge',
          p: [
            'Every command prints JSON, so a session can parse the result instead of scraping a screen.',
          ],
          code: 'node bin/dsh-bus.mjs send --to mac-mini --file prompt.md\nnode bin/dsh-bus.mjs poll\nnode bin/dsh-bus.mjs ack <message id>',
        },
        {
          h: 'Compare two machines',
          p: [
            '`heartbeat` writes what this machine runs: kernel version, Node version, installed plugins with versions, bundle order, preset and permission level, plus the process listening on the web port. `diff` compares the two snapshots and names the package and the two versions when they differ.',
          ],
          code: 'node bin/dsh-bus.mjs heartbeat\nnode bin/dsh-bus.mjs diff',
        },
        {
          h: 'When the network drops',
          p: [
            'A send that cannot push is written to a local outbox and reported as queued. The next send, poll or flush retries it; each message carries an id, so the receiver shows it once even if it was pushed twice.',
          ],
        },
        {
          h: 'What it will not do',
          p: [
            'It does not move session files, merge sessions, sync credentials, or edit the other machine’s configuration. It never starts or restarts DSH — anything that needs a restart is printed as a command for you to run.',
          ],
        },
      ],
      faq: [
        { q: 'Do both machines need the same Node version?', a: 'No. Node 20 or newer on each. The heartbeat records the versions so a mismatch shows up in diff.' },
        { q: 'Where do messages live?', a: 'In the private git repository you point it at: bus/<device>/ for messages, ack/ for receipts, state/ for heartbeats. Your local cursor stays in ~/.dsh-bus and is never pushed.' },
        { q: 'Can more than two machines join?', a: 'Yes. Every machine runs init with the same repository and a different --device name; send --to "*" reaches all of them.' },
        { q: 'Is the mailbox repository public?', a: 'It must be private. Message bodies are stored as plain text.' },
      ],
      related: ['guides/install', 'guides/cli', 'guides/errors'],
    },
    zh: {
      title: 'dsh-bus：在自己几台机器之间传消息',
      desc: '用命令行把提示词和回复在自己几台机器之间传来传去，走一个私有 git 仓库。不需要服务器、不需要账号、不用开端口，长代码块也不会被截断。',
      h1: '在自己几台机器之间传消息',
      cite: 'dsh-bus 把每条消息写进你自己的私有 git 仓库，另一台机器用 `git pull` 读。不需要服务器、不需要账号、不用做端口映射。',
      lead: [
        '把提示词丢进聊天软件再粘出来，长代码块会掉尾巴，也没有回执。这个工具按字节保存原文、记下哈希，对端读过后写一条回执。',
        '两台机器能用，十台也行。每台只需注册一个名字，之后发是一条命令，读也是一条。',
      ],
      sections: [
        {
          h: '一条消息里有什么',
          p: [
            '正文、发件设备、收件设备、时间、字节数，以及正文的 SHA-256。接收端会重算字节数和哈希，对不上就拒收。',
            '附件只记文件名和哈希；要把发送端的路径也带上，加 `--with-paths`。256 KB 以内的文件可以一起带过去，按内容哈希只存一份，对端用 `get` 取回。',
          ],
        },
        {
          h: '每台机器装一次',
          p: [
            '需要 Node.js 20 或更高版本，以及 git。两种装法挑一种——[发布包](https://github.com/FindSomeSkills/dsh-bus/releases/latest) 不需要 npm 账号——然后指向你自己的一个私有仓库，那个仓库就是信箱。',
          ],
          code: 'git clone https://github.com/FindSomeSkills/dsh-bus.git\n\n# 或者下载 Releases 里的 dsh-bus-0.3.2.zip，解压后跑 node bin/dsh-bus.mjs',
        },
        {
          h: '指向你的信箱',
          p: [
            '一个仓库装下所有设备。仓库必须私有：消息正文是明文存储。init 之后会生成 ~/.dsh-bus/config.json，status 里 configured 为 true；heartbeat 之后仓库里多出 state/<设备>/heartbeat.json，这就是成功判据。',
          ],
          code: 'node bin/dsh-bus.mjs init --repo https://github.com/你的用户名/dsh-bus-data.git --device mac-mini\nnode bin/dsh-bus.mjs heartbeat',
        },
        {
          h: '发、读、回执',
          p: [
            '每条命令都输出 JSON，会话可以直接解析，不用靠人眼看屏幕再转述。',
          ],
          code: 'node bin/dsh-bus.mjs send --to mac-mini --file prompt.md\nnode bin/dsh-bus.mjs poll\nnode bin/dsh-bus.mjs ack <消息 id>',
        },
        {
          h: '对比两台机器',
          p: [
            '`heartbeat` 记录这台机器跑的是什么：内核版本、Node 版本、装了哪些插件及版本、bundles 顺序、预设与权限档位，以及监听网页端口的进程。`diff` 拿两份快照对比，版本不同时会指出包名和两边的版本号。',
          ],
          code: 'node bin/dsh-bus.mjs heartbeat\nnode bin/dsh-bus.mjs diff',
        },
        {
          h: '断网的时候',
          p: [
            '推送不出去的消息会写进本机待发队列并返回 queued。下一次 send、poll 或 flush 会重试；每条消息带 id，就算推了两次，接收端也只显示一次。',
          ],
        },
        {
          h: '它不做什么',
          p: [
            '不搬会话文件、不合并会话、不同步凭据、不改对端配置。也从不启动或重启 DSH——需要重启的操作只会打印成命令，由你自己执行。',
          ],
        },
      ],
      faq: [
        { q: '两台机器的 Node 版本要一样吗？', a: '不用，各自 20 或更高即可。心跳会记下版本，不一致时 diff 里能看到。' },
        { q: '消息存在哪？', a: '存在你指定的私有 git 仓库：消息在 bus/<设备>/，回执在 ack/，心跳在 state/。本机游标留在 ~/.dsh-bus，不推送到远端。' },
        { q: '超过两台机器能接进来吗？', a: '能。每台用同一个仓库、不同的 --device 名字跑 init；发消息时 --to 写 * 就是广播。' },
        { q: '信箱仓库能公开吗？', a: '不能。消息正文是明文存储，仓库必须私有。' },
      ],
      related: ['guides/install', 'guides/cli', 'guides/errors'],
    },
  },
};
