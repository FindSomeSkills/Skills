// /plugins/conflicts/ 的数据。只来自 60 个插件页里已写过的 peers 与冲突说明，不新增事实。
const P = (a, b, symptom, keep, why) => ({ a, b, symptom, keep, why });

export const CONFLICTS_PAGE = {
  en: {
    title: 'Which DeepSeek Harness plugins conflict — 26 pairs and how strong the evidence is',
    desc: 'Twenty-six pairs of community plugins that collide, grouped by what they collide on, and labelled by evidence: read in the source, overlap only, or reported but not reproduced.',
    h1: 'Which DeepSeek Harness plugins conflict',
    cite: 'Most plugin conflicts come from two plugins patching the same row: a patch replaces the whole config, so the later layer wins and the earlier one silently disappears.',
    lead: [
      'Every pair below is drawn from the `peerDependencies` and the conflict note on that plugin\'s own page — all 62 plugin pages are in the directory, so each name links somewhere. Nothing here is a guess about behaviour we did not read.',
      'The four groups are: competing for one UI slot, competing for one config row, calling the same external endpoint, and doing the same job. The evidence column says how far each claim goes: code-level means both sides touch the same slot or row and we read that in the source; overlap means they do the same job without an error; unverified means we have only a report, not a reproduction.',
    ],
    groups: [
      {
        h: 'Competing for one UI slot',
        items: [
          P('dsh-dream-skin', 'dsh-claude-style',
            'Both restyle the same components. You get one look, and the other plugin still injects its stylesheet.',
            'dsh-dream-skin',
            'It patches `dsh-client-ui-theme` and the settings pages, so theme selection lives where the user looks for it; claude-style only peers the primitives.'),
          P('dsh-plugin-wallpaper-engine', 'dsh-pet',
            'Two overlays on the same surface — the wallpaper sits behind, the pet renders on top, and either can cover the other\'s controls.',
            'dsh-plugin-wallpaper-engine',
            'It owns the background layer by design; a pet is decorative and can be removed without losing layout.'),
          P('@chengze/dsh-skill-manager', 'dsh-skill-browser',
            'Two sidebar panels listing the same skills with different state. The one you toggle in is not necessarily the one the agent loads.',
            'dsh-skill-browser',
            'It peers `dsh-client-ui-slots`, reads the skill directory itself and adds call ledgers; the manager keeps a second inventory that drifts.'),
          P('dsh-skill-browser', 'dsh-toomuch-plugins',
            'The browser looks missing because its entry was folded into a collapsed group.',
            'dsh-skill-browser',
            'Fold the sidebar only if you do not need a plugin whose whole UI is that sidebar entry.'),
          P('dsh-genui', 'deep-view',
            'Both render rich blocks inside answers; a malformed block fails in one renderer and renders in the other.',
            'dsh-genui',
            'It peers `dsh-client-ui-slots` and writes the block format into the system prompt, so the producer and the renderer stay in one package.'),
          P('@yugoo-design/dsh-design-panel', 'dsh-genui',
            'Three renderers for the same block type once deep-view is in the mix; the first one to claim the block wins.',
            '@yugoo-design/dsh-design-panel',
            'Pick by output type: editable design files here, ad-hoc charts and forms in genui. Keep one per profile.'),
          P('@zhaoyang10/dsh-web-ide', 'dsh-codegraph-visualizer',
            'Both add a tab to the client; the tab strip crowds but nothing errors.',
            '@zhaoyang10/dsh-web-ide',
            'The code tab is used every session; the code graph is used when you are already debugging it.'),
        ],
      },
      {
        h: 'Competing for one config row',
        items: [
          P('@michengai/dsh-archive-manager', 'dsh-session-superagent',
            'Two plugins mutating the same session lifecycle. Archive moves a session out of the active list while the supervisor still holds it.',
            '@michengai/dsh-archive-manager',
            'It peers 16 official packages including `dsh-session-projection-cache` and `dsh-storage-domain`; the supervisor peers one and needs a narrow dsh range.'),
          P('@michengai/dsh-skills-manager', 'dsh-univer-office',
            'Both patch `@deepseek-ai/dsh-skill` rows; a patch replaces the whole row config, so the second one takes the skill list away from the first.',
            '@michengai/dsh-skills-manager',
            'Declare skills in one place. The office plugin needs the skill only for document tooling; the manager is the one whose job is the list.'),
          P('dshmarket', 'universal-plugin-hub',
            'Two installers writing the same profile package.json; the later write can drop the earlier entry without noticing it.',
            'dshmarket',
            'It patches `dsh-settings` rows and keeps its inventory in the settings surface, which is what the profile already owns.'),
          P('dsh-better-plugin-updater', 'dshmarket',
            'An update planned in one UI gets clobbered by an install from the other.',
            'dsh-better-plugin-updater',
            'It only plans and never applies without approval, so it is the safer writer to keep when you want version control.'),
          P('dsh-syn-config', 'dsh-custom-theme',
            'Config sync copies files between machines while a theme plugin writes its own config; the next sync overwrites the theme.',
            'dsh-syn-config',
            'Choose one authority for config files. If sync is on, keep themes inside it rather than editing them on both machines.'),
          P('@aiwayds/dsh-llm-proxy', 'dsh-providers-hub',
            'The proxy installs a process-global interceptor; a provider plugin with its own transport can bypass it, so neither knows what the other did.',
            '@aiwayds/dsh-llm-proxy',
            'Traffic splitting is only observable if every model call goes through the one dispatcher.'),
        ],
      },
      {
        h: 'Calling the same external endpoint',
        items: [
          P('dsh-free-search', 'dsh-free-search'.replace('free', 'modsearch') === '' ? '' : '@liustack/modsearch',
            'Two web-search providers registered at once; the model picks one and the pick is not deterministic.',
            'dsh-free-search',
            'It peers `@deepseek-ai/dsh-tools` and the command palette, so the provider is reachable from the UI; modsearch declares no peers at all.'),
          P('@xmanrui/dsh-im', '@tencent-connect/dsh-qqbot',
            'QQ messages arrive twice through two bridges, and the approval prompts differ between them.',
            '@tencent-connect/dsh-qqbot',
            'It peers `dsh-user-approval` and `@deepseek-ai/dsh-session`, so approvals round-trip through the session that will run the tool.'),
          P('ds-harness-remote', 'dsh-mobile-plugin',
            'Two entry points into the same host. One of them is the one you forget to lock down.',
            'ds-harness-remote',
            'It exposes the gateway itself over P2P with end-to-end encryption, so the boundary is one place instead of two route groups.'),
          P('ds-harness-remote', 'dshost-plugin',
            'Two relays exposing the same local UI; three credentials to revoke if one leaks.',
            'ds-harness-remote',
            'It peers `dsh-api-gateway` and the settings pages, which keeps the exposure beside the thing being exposed.'),
          P('dsh-computers', 'dsh-windows-mcp',
            'Both let the agent run things on other machines; three command tools with different sandboxes and different blast radius.',
            'dsh-computers',
            'It is built for many machines rather than one OS surface; keep windows-mcp only if every target is Windows.'),
          P('dsh-tool-database', '@mzzsfy/dsh-tool-gate',
            'The gate defers anything outside its whitelist, so the database tools are not callable until whitelisted there.',
            'dsh-tool-database',
            'Keep the database tool and add it to the gate whitelist; removing the gate would give up the prompt savings on every other turn.' ),
        ],
      },
      {
        h: 'Doing the same job',
        items: [
          P('@nanmicoder/dsh-agent-teams', 'dsh-agent-compare',
            'Both spawn agents from the chat surface; the second one to patch that row replaces the first one\'s controls.',
            '@nanmicoder/dsh-agent-teams',
            'It peers 23 packages and owns team roles; compare multiplies spend 2–4× per request and is a one-off diagnostic.'),
          P('@nanmicoder/dsh-agent-teams', '@xirang-ai/dsh-teamflow',
            'Two orchestrators describing roles for the same requirement-to-defect pipeline.',
            '@xirang-ai/dsh-teamflow',
            'If the pipeline is the product (issues, defects, handoffs), take the one that models it; otherwise stay with the generic teams.'),
          P('@mzzsfy/dsh-tool-gate', '@logictan/dsh-tool-surface',
            'Both trim the tool list, each with its own whitelist; the effective set becomes the intersection and is smaller than either intended.',
            '@mzzsfy/dsh-tool-gate',
            'One gate is enough. Two means tools can be deferred by one and never loaded by the other.'),
          P('dsh-octop-memory', 'dsh-mnemon',
            'Two context blocks injected before the same turn; they can contradict each other and the model has no way to rank them.',
            'dsh-octop-memory',
            'dsh-octop-memory writes facts back to disk at the end of the turn, and dsh-mnemon keeps nothing on disk — so when both are installed, only octop-memory is doing that write-back.'),
          P('dsh-cost-meter', 'dsh-whale-widget',
            'Two spend readouts on one screen, both calling the account API for the same numbers.',
            'dsh-cost-meter',
            'It breaks cost down per session and per day; the widget shows balance only.'),
          P('dsh-custom-theme', 'dsh-exv-flat-corners',
            'Two stylesheets setting the same radii; load order decides, not intent.',
            'dsh-custom-theme',
            'One stylesheet that you own beats one that hard-codes a single look.'),
          P('@dickpy/dsh-imagegen', 'dsh-meme',
            'Two image paths in the composer area; two buttons, not an error.',
            '@dickpy/dsh-imagegen',
            'Generation covers more than sending; keep the meme library only if sending is the common case.'),
        ],
      },
    ],
    faq: [
      { q: 'How were these pairs chosen?', a: 'From shared `peerDependencies` and from the conflict note written on both plugins\' own pages. Pairs without a shared surface were left out.' },
      { q: 'Does installing two of them break the CLI?', a: 'Not usually. Patches replace a row config, so the symptom is a missing panel or a lost entry, not a crash. A crash is more likely from an `engines.dsh` mismatch, which the boot check reports.' },
      { q: 'What is the fastest way to see what actually won?', a: '`dsh --profile web --dump-config` prints the composed tree; the row that exists once is the one that won.' },
    ],
    related: ['plugins', 'guides/errors', 'guides/cli'],
  },
  zh: {
    title: 'DSH 插件冲突：哪些不能一起装（26 对）',
    desc: '26 对会打架的社区插件，按四类分组：抢同一个界面位、抢同一个配置项、打同一个外部接口、干同一件事。每对写清症状和该留哪个。',
    h1: '哪些 DeepSeek Harness 插件不能一起装',
    cite: '插件冲突多数来自两个插件改同一行：补丁替换整行 config，后加载的赢，前一个静默消失。',
    lead: [
      '下面每一对都来自插件页里写过的 `peerDependencies` 和冲突说明，没有一条是对没读过的行为的猜测。',
      '四组分别是：抢一个界面位、抢一个配置项、打同一个外部接口、干同一件事。',
    ],
    groups: [
      {
        h: '抢同一个界面位',
        items: [
          P('dsh-dream-skin', 'dsh-claude-style', '两个都在改同一批组件。你只会看到一个外观，另一个的样式表照样注入。', 'dsh-dream-skin', '它改 `dsh-client-ui-theme` 和设置页，换主题的地方就是用户会去找的地方；claude-style 只 peer 了 primitives。'),
          P('dsh-plugin-wallpaper-engine', 'dsh-pet', '同一层界面上两个浮层：壁纸在背后，宠物在上面，谁都能盖住对方的控件。', 'dsh-plugin-wallpaper-engine', '它本身就是背景层；宠物是装饰，删掉不丢布局。'),
          P('@chengze/dsh-skill-manager', 'dsh-skill-browser', '两个侧栏面板列同一批技能、状态还不一样，你在哪个里开的，不一定就是 agent 加载的。', 'dsh-skill-browser', '它 peer 了 `dsh-client-ui-slots`，自己读技能目录，还带调用台账；manager 另存一份清单，会漂。'),
          P('dsh-skill-browser', 'dsh-toomuch-plugins', '浏览器看起来像没装，因为它的入口被折进折叠组了。', 'dsh-skill-browser', '只有当你不需要「整个界面就是那条侧栏入口」的插件时，才去折侧栏。'),
          P('dsh-genui', 'deep-view', '都在回答里渲染富块；一个畸形块在一个渲染器报错、在另一个里正常显示。', 'dsh-genui', '它 peer 了 `dsh-client-ui-slots`，还把块格式写进系统提示词，生产者和渲染器在同一个包里。'),
          P('@yugoo-design/dsh-design-panel', 'dsh-genui', '再加上 deep-view 就是三个渲染器抢同一种块，先认领的那个赢。', '@yugoo-design/dsh-design-panel', '按输出类型选：可编辑设计文件用它，临时图表表单用 genui。一个 profile 留一个。'),
          P('@zhaoyang10/dsh-web-ide', 'dsh-codegraph-visualizer', '都给客户端加标签页，标签栏会挤，但不会报错。', '@zhaoyang10/dsh-web-ide', '代码页每个会话都用；代码图谱只在你已经在查它的时候用。'),
        ],
      },
      {
        h: '抢同一个配置项',
        items: [
          P('@michengai/dsh-archive-manager', 'dsh-session-superagent', '两个插件同时改会话生命周期：归档把它移出活跃列表，看护进程还握着它。', '@michengai/dsh-archive-manager', '它 peer 了 16 个官方包，含 `dsh-session-projection-cache` 与 `dsh-storage-domain`；看护那个只 peer 一个，且区间很窄。'),
          P('@michengai/dsh-skills-manager', 'dsh-univer-office', '两个都改 `@deepseek-ai/dsh-skill` 的行，补丁替换整行 config，第二个把技能清单从第一个手里拿走。', '@michengai/dsh-skills-manager', '技能只在一处声明。office 要技能只为文档工具，manager 的本职就是这份清单。'),
          P('dshmarket', 'universal-plugin-hub', '两个安装器写同一个 profile package.json，后写的会丢掉前一条且不自知。', 'dshmarket', '它改的是 `dsh-settings` 的行，清单留在设置界面，那是 profile 本来就管的地方。'),
          P('dsh-better-plugin-updater', 'dshmarket', '在一个界面规划好的更新，会被另一个界面的安装覆盖。', 'dsh-better-plugin-updater', '它只出方案、不确认不动手；想控版本时它是更安全的写者。'),
          P('dsh-syn-config', 'dsh-custom-theme', '配置同步在机器间拷文件，主题插件却在写自己的配置，下次同步把主题盖掉。', 'dsh-syn-config', '配置只能有一个权威。开了同步，主题就要放在同步里，别两边都改。'),
          P('@aiwayds/dsh-llm-proxy', 'dsh-providers-hub', '代理装的是进程级拦截器，自带传输层的服务商插件能绕过它，于是谁都不知道对方做了什么。', '@aiwayds/dsh-llm-proxy', '只有所有模型调用都走同一个 dispatcher，分流才是可观测的。'),
        ],
      },
      {
        h: '打同一个外部接口',
        items: [
          P('dsh-free-search', '@liustack/modsearch', '同时注册两个联网搜索提供者，模型挑哪个不确定。', 'dsh-free-search', '它 peer 了 `@deepseek-ai/dsh-tools` 和命令面板，提供者在界面里够得着；modsearch 完全没声明 peer。'),
          P('@xmanrui/dsh-im', '@tencent-connect/dsh-qqbot', '同一条 QQ 消息经两条桥各到一次，审批提示还不一样。', '@tencent-connect/dsh-qqbot', '它 peer 了 `dsh-user-approval` 与 `@deepseek-ai/dsh-session`，审批走的是真正要跑工具的那个会话。'),
          P('ds-harness-remote', 'dsh-mobile-plugin', '同一台主机两个入口，总有一个你会忘了关。', 'ds-harness-remote', '它把网关本身通过点对点、端到端加密暴露出去，边界只有一处，不是两组路由。'),
          P('ds-harness-remote', 'dshost-plugin', '两个中继暴露同一个本机界面；泄露时要吊销三套凭据。', 'ds-harness-remote', '它 peer 了 `dsh-api-gateway` 与设置页，暴露的东西和被暴露的东西放在一起。'),
          P('dsh-computers', 'dsh-windows-mcp', '都让 agent 在别的机器上跑东西；三个命令工具，沙箱策略和影响面各不相同。', 'dsh-computers', '它是为「多台机器」做的，不是为一个操作系统表面；只有目标全是 Windows 才留 windows-mcp。'),
          P('dsh-tool-database', '@mzzsfy/dsh-tool-gate', '闸门把白名单外的工具延后，数据库工具不加白名单就调不到。', 'dsh-tool-database', '留数据库工具、把它加进闸门白名单；去掉闸门等于放弃其他每一轮的提示节省。'),
        ],
      },
      {
        h: '干同一件事',
        items: [
          P('@nanmicoder/dsh-agent-teams', 'dsh-agent-compare', '两边都从对话界面起 agent，后打补丁的那个把前一个的控件整行换掉。', '@nanmicoder/dsh-agent-teams', '它 peer 了 23 个包、管的是团队角色；compare 是每次请求烧 2–4 倍 token 的一次性诊断。'),
          P('@nanmicoder/dsh-agent-teams', '@xirang-ai/dsh-teamflow', '两个编排器给同一条需求到缺陷的流水线描述角色。', '@xirang-ai/dsh-teamflow', '如果流水线本身就是产品（需求、缺陷、交接），就用建模了它的那个；否则留在通用团队上。'),
          P('@mzzsfy/dsh-tool-gate', '@logictan/dsh-tool-surface', '都在裁工具清单、各有一份白名单，实际生效的是交集，比谁想的都小。', '@mzzsfy/dsh-tool-gate', '一个闸门够了。两个一起用，工具可能被一个延后、被另一个永不加载。'),
          P('dsh-octop-memory', 'dsh-mnemon', '同一轮注入两段上下文，可能互相矛盾，模型也没有排序依据。', 'dsh-octop-memory', 'dsh-octop-memory 会在轮末把事实写回磁盘，dsh-mnemon 不落盘；两个都装时，写回这件事只有 octop-memory 在做。'),
          P('dsh-cost-meter', 'dsh-whale-widget', '屏幕上两个花费读数，两边都为同一组数字打账户接口。', 'dsh-cost-meter', '它按会话和按天拆开销；挂件只显示余额。'),
          P('dsh-custom-theme', 'dsh-exv-flat-corners', '两个样式表设同一批圆角，决定结果的是加载顺序。', 'dsh-custom-theme', '一份你自己拥有的样式表，胜过一份把外观写死的。'),
          P('@dickpy/dsh-imagegen', 'dsh-meme', '输入框附近两条图片路径；两个按钮，不是报错。', '@dickpy/dsh-imagegen', '生成覆盖面比发表情包广；只有发表情包是常态时才留图库。'),
        ],
      },
    ],
    faq: [
      { q: '这些对子是怎么挑的？', a: '来自共用的 `peerDependencies` 和两个插件各自页面上写过的冲突说明。没有共用同一块界面的对子没列。' },
      { q: '两个一起装会把命令行弄崩吗？', a: '通常不会。补丁替换整行 config，症状是少一个面板或丢一条条目，不是崩。真崩更可能是 `engines.dsh` 不匹配，那种启动检查会报。' },
      { q: '最快看到底谁赢了？', a: '`dsh --profile web --dump-config` 打印合成树，只出现一次的那行就是赢家。' },
    ],
    related: ['plugins', 'guides/errors', 'guides/cli'],
  },
};

// 按包名查它在冲突页里的那一对（只查 en 数据，zh 用同一索引）
export function pairFor(pkg) {
  const en = CONFLICTS_PAGE.en.groups;
  const zh = CONFLICTS_PAGE.zh.groups;
  for (let gi = 0; gi < en.length; gi += 1) {
    const items = en[gi].items ?? [];
    for (let ii = 0; ii < items.length; ii += 1) {
      const it = items[ii];
      if (it.a !== pkg && it.b !== pkg) continue;
      const zhWhy = zh[gi]?.items?.[ii]?.why ?? it.why;
      const other = it.a === pkg ? it.b : it.a;
      return { other, keep: it.keep, why: it.why, whyZh: zhWhy };
    }
  }
  return null;
}

// 冲突页表格里的包名 → 详情页链接
export const PKG_HREF = (pkg) => '/plugins/' + pkg.replace('@deepseek-ai/', '').replace(/^@[^/]+\//, '') + '/';

// 每对的证据强度：code = 源码里能看到两方写同一 slot/row/registry；
// overlap = 做同一件事，不报错但互相遮挡；unverified = 只有插件自述或用户报告，本轮未复现。
const KIND = {
  'dsh-dream-skin|dsh-claude-style': 'code',
  'dsh-plugin-wallpaper-engine|dsh-pet': 'code',
  '@chengze/dsh-skill-manager|dsh-skill-browser': 'code',
  'dsh-skill-browser|dsh-toomuch-plugins': 'overlap',
  'dsh-genui|deep-view': 'code',
  '@yugoo-design/dsh-design-panel|dsh-genui': 'code',
  '@zhaoyang10/dsh-web-ide|dsh-codegraph-visualizer': 'overlap',
  '@michengai/dsh-archive-manager|dsh-session-superagent': 'code',
  '@michengai/dsh-skills-manager|dsh-univer-office': 'code',
  'dshmarket|universal-plugin-hub': 'code',
  'dsh-better-plugin-updater|dshmarket': 'code',
  'dsh-syn-config|dsh-custom-theme': 'unverified',
  '@aiwayds/dsh-llm-proxy|dsh-providers-hub': 'code',
  'dsh-free-search|@liustack/modsearch': 'overlap',
  '@xmanrui/dsh-im|@tencent-connect/dsh-qqbot': 'unverified',
  'ds-harness-remote|dsh-mobile-plugin': 'overlap',
  'ds-harness-remote|dshost-plugin': 'overlap',
  'dsh-computers|dsh-windows-mcp': 'overlap',
  'dsh-tool-database|@mzzsfy/dsh-tool-gate': 'code',
  '@nanmicoder/dsh-agent-teams|dsh-agent-compare': 'code',
  '@nanmicoder/dsh-agent-teams|@xirang-ai/dsh-teamflow': 'overlap',
  '@mzzsfy/dsh-tool-gate|@logictan/dsh-tool-surface': 'code',
  'dsh-octop-memory|dsh-mnemon': 'overlap',
  'dsh-cost-meter|dsh-whale-widget': 'overlap',
  'dsh-custom-theme|dsh-exv-flat-corners': 'code',
  '@dickpy/dsh-imagegen|dsh-meme': 'overlap',
};

for (const locale of Object.values(CONFLICTS_PAGE)) {
  for (const g of locale.groups) {
    for (const it of g.items) it.kind = KIND[it.a + '|' + it.b] ?? 'unverified';
  }
}
