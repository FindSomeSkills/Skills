// 一篇讲 Sync Hub 怎么跑起来的文章，同时是「安装方式」的补充说明。
export const SYNC_HUB_GUIDE = {
  'guides/sync-dsh-sessions': {
    en: {
      title: 'Syncing DSH sessions across machines with Sync Hub',
      desc: 'How DSH Sync Hub moves sessions between a desktop and a laptop: six commands, what it merges, what it refuses to touch, and what is still missing.',
      h1: 'Syncing DSH sessions across machines',
      lede: [
        'A session written on the desktop does not exist on the laptop. Sync Hub fixes that with a small server and an agent you run yourself — no account, no cloud, no plugin.',
      ],
      sections: [
        {
          h: 'What it actually moves',
          p: [
            'Session files are treated as opaque bytes: `session*.jsonl.zstd` is hashed, split into fixed chunks, and shipped. It never parses zstd or JSONL, so a change in the session format cannot corrupt the sync.',
            'Two index files are different. `workspace.json` and `session_projcache.json` are merged semantically, because a whole-file last-write-wins would drop sessions and make them vanish from the list.',
          ],
        },
        {
          h: 'Run it in six commands',
          p: [
            'There is nothing to install: clone the repository, start the hub on one machine, pair the other one, then sync. Node 20 or newer, no third-party packages.',
          ],
          code: `git clone https://github.com/FindSomeSkills/Skills.git dsh-skills
cd dsh-skills/dsh-tools/dsh-sync-hub
node src/hub/server.mjs                      # listens on 7788 by default
node src/agent/cli.mjs code --hub http://127.0.0.1:7788
# on the other machine:
node src/agent/cli.mjs pair --hub http://<first machine>:7788 --code <code> --name my-laptop
node src/agent/cli.mjs sync --hub http://<first machine>:7788 --home ~/.dsh`,
        },
        {
          h: 'Conflicts keep both copies',
          p: [
            '**Nothing is overwritten silently.** When both sides changed, the hub stores a conflict copy and leaves the local file untouched. You decide what to keep; the tool does not guess.',
            'Credentials are refused by name before any upload: `.credentials*`, `*.pem`, `*.key`, `id_rsa` and paths under `profiles/**/cred*` are on a hard blacklist.',
          ],
        },
        {
          h: 'What is not there yet',
          p: [
            'The web console and a PWA are not built. Neither is version history with one-click restore, nor live push over SSE. What works today is the sync path itself: pair, first transfer, pull, incremental, conflict.',
            'An incremental run compares whole-chunk prefixes only; the trailing partial chunk changes on every append, so it is excluded. In a measured append of 10 KB, 28,928 bytes moved — an 81.9% saving.',
          ],
        },
        {
          h: 'Paste this instead of typing',
          p: [
            'If you would rather have DSH run it, paste this and it will report each step back:',
          ],
          code: `Start DSH Sync Hub on this machine, in this order, and stop at the first failure with the exact error:
1. git clone https://github.com/FindSomeSkills/Skills.git dsh-skills
2. cd dsh-skills/dsh-tools/dsh-sync-hub
3. node src/hub/server.mjs   (note the address it prints; 7788 by default)
4. Create a one-time pairing code: node src/agent/cli.mjs code --hub http://127.0.0.1:7788
5. Pair the other machine: node src/agent/cli.mjs pair --hub http://<first machine>:7788 --code <code> --name <device>
Paste back the output of step 3 and the code from step 4 before continuing. Do not modify anything under ~/.dsh.`,
        },
        {
          h: 'Updating',
          p: [
            'There is no version number to check. Pull the repository and restart the server:',
            'Pairing failures and stuck syncs belong in GitHub Discussions: https://github.com/FindSomeSkills/Skills/discussions/2 — include the output of `code`, the hub log, and the state.json under `~/.dshsync/` with the token removed.',
          ],
          code: `git -C dsh-skills pull
cd dsh-skills/dsh-tools/dsh-sync-hub
node src/hub/server.mjs`,
        },
      ],
    },
    zh: {
      title: '用 Sync Hub 跨设备同步 DSH 会话',
      desc: 'DSH Sync Hub 怎么在台式机和笔记本之间搬会话：六条命令、它合并什么、拒绝碰什么，以及现在还缺什么。',
      h1: '跨设备同步 DSH 会话',
      lede: [
        '在台式机上写下的会话，笔记本上不存在。Sync Hub 用一个你自己跑的小服务端加一个 agent 解决这件事——不要账号、不走云、也不是插件。',
      ],
      sections: [
        {
          h: '它到底搬什么',
          p: [
            '会话文件被当成不透明字节：`session*.jsonl.zstd` 只做 hash、定长分块、搬运。它不解 zstd、不解 JSONL，所以会话格式变化不会把同步弄坏。',
            '两个索引文件不一样。`workspace.json` 和 `session_projcache.json` 走语义合并，因为整文件 last-write-wins 会丢会话——列表里直接消失。',
          ],
        },
        {
          h: '六条命令跑起来',
          p: [
            '没有安装步骤：克隆仓库，一台机器起服务端，另一台配对，然后同步。需要 Node 20 或更高，没有第三方依赖。',
          ],
          code: `git clone https://github.com/FindSomeSkills/Skills.git dsh-skills
cd dsh-skills/dsh-tools/dsh-sync-hub
node src/hub/server.mjs                      # 默认监听 7788
node src/agent/cli.mjs code --hub http://127.0.0.1:7788
# 另一台机器：
node src/agent/cli.mjs pair --hub http://<第一台地址>:7788 --code <码> --name my-laptop
node src/agent/cli.mjs sync --hub http://<第一台地址>:7788 --home ~/.dsh`,
        },
        {
          h: '冲突留双份',
          p: [
            '**绝不静默覆盖。** 两边都改过时，Hub 存一份冲突副本，本地文件保持原样。留哪份由你决定，工具不替你猜。',
            '凭据在上传前按名字拒掉：`.credentials*`、`*.pem`、`*.key`、`id_rsa`，以及 `profiles/**/cred*` 下的路径，都在硬黑名单里。',
          ],
        },
        {
          h: '还没有的部分',
          p: [
            'Web 控制台和 PWA 没做，版本历史与一键恢复没做，SSE 实时推送也没做。现在能用的是同步链路本身：配对、首传、拉取、增量、冲突。',
            '增量只比较完整块前缀；末尾半块每次追加都会变，所以不参与比较。实测追加 10 KB 时只传 28,928 字节，省 81.9%。',
          ],
        },
        {
          h: '不想自己敲，把这段发给 DSH',
          p: ['它会按顺序跑，并把每一步的输出贴回来：'],
          code: `帮我把 DSH Sync Hub 跑起来，按顺序做，哪一步失败就停下把原文报给我：
1. git clone https://github.com/FindSomeSkills/Skills.git dsh-skills
2. cd dsh-skills/dsh-tools/dsh-sync-hub
3. node src/hub/server.mjs   （记下监听的地址，默认 7788）
4. 生成一次性配对码：node src/agent/cli.mjs code --hub http://127.0.0.1:7788
5. 另一台设备配对：node src/agent/cli.mjs pair --hub http://<第一台地址>:7788 --code <码> --name <设备名>
6. 同步：node src/agent/cli.mjs sync --hub http://<第一台地址>:7788 --home ~/.dsh
先把第 3 步的输出和第 4 步的码贴给我，再继续。不要改 ~/.dsh 里的任何文件。`,
        },
        {
          h: '更新',
          p: ['没有版本号可查。拉仓库，重启服务端：', '配对失败、同步卡住这类问题，去 GitHub Discussions 提：https://github.com/FindSomeSkills/Skills/discussions/2 —— 附上 `code` 的输出、hub 日志、以及去掉 token 的 `~/.dshsync/` 下的 state.json。'],
          code: `git -C dsh-skills pull
cd dsh-skills/dsh-tools/dsh-sync-hub
node src/hub/server.mjs`,
        },
      ],
    },
  },
};
