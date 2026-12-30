// 更新日志页。所有日期与数字来自本仓库实测记录（GSC API、sitemap sha256、逐 URL 检查），
// 不写预估、不写"即将"。
export const CHANGELOG_PAGES = {
  changelog: {
    en: {
      title: 'Changelog — what changed on this site, with dates and numbers',
      desc: 'Every change since launch on 2026-11-14: pages added or merged, sitemap counts, title and description fixes, and the search numbers at each point. Measured, not estimated.',
      h1: 'Changelog',
      cite: 'This page exists so you can see when the site changed and what the search numbers did afterwards. Dates are the day the change went live; numbers come from Google Search Console for the property www.dshtoolbox.com.',
      lead: [
        'The site went live on 2026-11-14. Everything below is either a change to the pages or a reading taken from Search Console — no forecasts.',
        'When a number is missing for a date, it is because no reading was taken that day.',
      ],
      sections: [
        {
          h: '2026-12-30 — checked against DSH 0.4.0-rc.2 and DeepSeek-V4.1-Flash-1214',
          p: [
            'DSH 0.4.0-rc.2 is the current npm latest and the running Web runtime. Its only upgrade guide covers POSIX default file modes for new text files; no session or workspace format change from 0.4.0-rc.1.',
            'The 12 tools and plugins were rechecked on the live 0.4.0-rc.2 Web profile: session files remain session.v4.jsonl.zstd with a v4 header; workspace is unit version 3 with the directory held in the default environment; per-session projcache files remain envelope version 7. Zstd Frame Inspector parsed live sessions up to 162,462,444 bytes; Session Index Doctor read the live workspace and 124 per-session projcache files; Skill Load Audit read 81 SKILL.md files. Handoff 0.1.8 passed 25 tests and its status read 126 sessions with 0 broken and 0 path mismatches. Sync Hub 0.2.0 passed 15 tests and its probe read workspace version 3. Todo Bar 0.2.5 passed all 13 verify checks. Prompt Pocket 1.0.25 passed live saving and row-click insertion tests. Waiting For Me 0.2.1 passed 19 smoke assertions and its live state route returned 200.',
            'The official DeepSeek pricing page was checked on 2026-12-30: deepseek-flash still points to DeepSeek-V4.1-Flash-1214 with 1M context, 384K maximum output, the same prices and the same peak/off-peak windows. Tool and plugin pages now show the 0.4.0-rc.2 check date and the current model.',
          ],
        },
        {
          h: '2026-12-28 — task-first layouts, a mobile menu and local plugin filtering',
          p: [
            'Interactive browser tools now show a short instruction above the controls and keep the longer explanation below. Across the five measured tools, the first actionable control at 1440×1000 moved from 451–620px to 265–310px. On the 390×844 Context Budget page it moved from 732px to 400px; the other measured first controls sit at 390–419px. Existing control IDs, validation and result calculations were not changed.',
            'The plugin directory now puts its 83 package records before the plugin-model reference. A local filter searches only entries on that page, updates the result count, hides empty groups and shows an explicit no-results message. Without JavaScript the filter stays hidden and all 83 entries remain visible. The todo-bar and prompt-pocket pages now put installation and requirements before screenshots and rationale; the Chinese-only todo screenshot was removed from the English page.',
            'The mobile header is one 69px row with a native Menu disclosure. The homepage task finder now precedes the full catalog, and at widths up to 760px the full Workbench follows the task finder. The light secondary text token moved from 4.13:1 to 4.78:1 contrast. Inline code uses a neutral surface, while code blocks keep their existing contrast and Copy button.',
          ],
        },
        {
          h: '2026-12-28 — functional audit across DSH 0.2.2-rc.5, 0.3.0-rc.5 and 0.4.0-rc.1',
          p: [
            'Zstd Frame Inspector had a real edge-case bug: a skippable frame whose declared payload ran past the end of the file was counted as valid, and reserved block types were accepted. The parser now reports truncation, invalid frame headers, reserved block types and empty files; real zstd frames from Node zlib, concatenated frames and checksum frames still parse correctly.',
            'DSH 0.4.0-rc.1 changed the workspace index to version 3, with the working directory held in the default environment rather than on the workspace record. Handoff 0.1.8 and Sync Hub 0.2.0 now read both schemas. Sync Hub ran end-to-end on real homes from all three releases: pair, upload, download, byte-identical payloads, restored per-session projcache and an idempotent second run; its existing tests cover incremental sync and conflicts. Handoff ran pack, verify, plan and apply on a real 0.4 home, with regression tests for v2. Sync Hub now reads and writes the per-session projcache files that real DSH uses, instead of expecting only a single aggregate file.',
            'De-AI Kit, Skill Load Audit and Session Index Doctor now escape uploaded names and selectors before inserting them into result HTML. The functional audit exercised all seven browser tools in a real browser with valid files, malformed zstd input, real DSH 0.2.2-rc.5 / 0.3.0-rc.5 / 0.4.0-rc.1 folders and both interface languages. The three DSH plugins were installed and exercised in isolated Web profiles of all three releases.',
          ],
        },
        {
          h: '2026-12-28 — dshtoolbox.com identity clarified on the homepage',
          p: [
            'The opening paragraph now names dshtoolbox.com and calls it an independent toolkit. A new homepage FAQ asks whether this is an official DeepSeek product or one of the GitHub projects with a similar name, answers no to both, and explains that this site provides browser tools and plugins rather than a profile-management control panel. The same answer is in the FAQPage JSON-LD.',
            'The site-wide Organization JSON-LD now adds an alternate name, a description and a disambiguating description listing the twelve tools provided here. This is a response to the 2026-12-28 ChatGPT-GEO check: nine raw brand mentions in that sample described other projects, and one of the 45 answers named this site\'s Context Budget tool. Page title and meta description were not changed in this step.',
          ],
        },
        {
          h: '2026-12-28 — every meta description rewritten to 150–160 characters',
          p: [
            'All 208 indexable pages now have a meta description between 150 and 160 characters (average 155.8): 186 pages were rewritten and 22 already in range were kept. English averages 156.5 and Chinese 155.2, so every page now meets the 150–160 character guidance in Bing Webmaster Tools. Its Recommendations panel may keep listing old pages until Bing recrawls.',
            'The rewrite changes only meta descriptions, Open Graph descriptions and schema description fields. Page titles, H1 headings, body copy, canonical URLs and links are unchanged. Community and official plugin descriptions use the current package name, version, purpose, install command, engines.dsh range and peer count from the actual registry data.',
          ],
        },
        {
          h: '2026-12-28 — Session Core mark, active navigation and accessibility / mobile fixes',
          p: [
            'The header logo on every page is now Session Core: a graphite frame with an orange core, replacing the 10px square. A slow highlight crosses inside the core only (4.8s loop); hover brightens the core; prefers-reduced-motion stops the loop; hidden tabs pause it. The 32px wordmark uses IBM Plex Mono. Favicon, 180px touch icon, 512px brand icon, OG image and Organization logo now use the same symbol.',
            'The header marks the current section. Task links, footer links and the brand now have larger click targets. Light-theme OK pills use a darker green to pass 4.5:1 contrast. The two De-AI Kit textareas have real labels. Zstd Frame Inspector hides its result cells until a file or sample is loaded. Code Copy buttons now sit above the block instead of covering the first line. Mobile horizontal overflow found on Context Budget, one guide and several plugin pages was removed.',
            'On plugin conflict pages, desktop columns now line up with their headers (Why keep it and Evidence were swapped). At 1440px and wider the table gets more room; at 760px and below each conflict becomes a labeled card instead of a seven-column squeeze. H1, titles, meta descriptions and URLs were not changed in this follow-up.',
          ],
        },
        {
          h: '2026-12-28 — homepage copy: no numbered decoration, a task finder, clearer limits',
          p: [
            'Removed the decorative 01–05 labels and slash-style section labels from the homepage, Session Workbench, tool groups and article sidebars. Visible numbering now appears only where it carries meaning: tool counts, dates, versions and real data.',
            'The tools heading now reads "DeepSeek Harness tools". The five tool groups say what each group does. A new task finder links all 12 tools from common jobs (missing session, full context window, large file, cross-machine work, and others). A short "What runs where" section separates browser-local pages from the self-hosted command-line tools and records their Node.js requirements and the DSH 0.3.0-rc.3 check date.',
            'The English title is now 59 characters and the English meta description 155; the Chinese description is 159 characters. H1 and all URLs are unchanged. FAQ adds a missing-session question and clarifies the browser vs command-line split. No pages were added; 12 tools are still live.',
          ],
        },
        {
          h: '2026-12-25 — the 14 BWT-flagged zh descriptions went to 150–160 characters',
          p: [
            'Bing Webmaster Tools still listed short meta descriptions on 2026-12-25: 14 zh URLs with 70–93 characters. Its Recommended action asks for 150–160 characters. Those 14 descriptions are now 150–160 characters (average 155.7); titles, H1, URLs and bodies were not changed.',
            'Three meta descriptions had raw angle brackets around placeholders (remove-plugin en and zh, zh guides/mcp). In HTML that closed the content attribute, so the page exposed only a fragment. The placeholders now use square brackets. Only meta description text, updated dates and this changelog entry changed.',
          ],
        },
        {
          h: '2026-12-24 — zh meta descriptions lengthened to 70–90 Hanzi',
          p: [
            'Bing Webmaster Tools flagged "meta descriptions too short" on six zh pages. The site had 56 zh pages under 70 Hanzi (19 under 60); the six it named were 65–93 and were not the shortest. All 56 zh descriptions are now 70–90 Hanzi (average 79). All 102 English descriptions were already 74+ characters and were not touched.',
            'Only the meta description changed — not titles, H1, URLs, internal links, sitemap or page bodies. It was published after the 12-21 baseline, so the next same-question retest is a changed week; no attribution is claimed from it.',
          ],
        },
        {
          h: '2026-12-24 — Waiting For Me: one inbox for what sessions need from you',
          p: [
            'New tool: /tools/waiting-for-me/ (and /zh/tools/waiting-for-me/). Each session appends one JSON line to ~/.dsh/waiting-for-me.jsonl when a human has to log in, approve or answer. The page reads that file locally, sorts by P0-P2 and due date, and lets you tick items off. No upload, no account.',
            'It exists because the yellow dot only lives on its own session: with ten sessions open you still click into each one. One JSONL file plus one page replaces that. The helper CLI is tools/waiting-for-me.mjs in the repo.',
          ],
        },
        {
          h: '2026-12-20 — three test pages were under the word floor',
          p: [
            'The three pages added on 12-10 had 433 to 500 English words — under the 600-word floor this site set for itself. Each got the missing sections: what sits in a session directory, what a plugin removal changes on disk, why the packageManager pin exists.',
            'Two pages that had impressions in the past week now link to the packageManager page: the corepack error page and the no-matching-version page. No URL changed.',
            'Search Console did not show a click rise: the seven days to 12-18 had 19 impressions and 0 clicks, average position 4.8; the week before was 25 impressions, 2 clicks, 28.9.',
          ],
        },
        {
          h: '2026-12-18 — checked again on DSH 0.3.0-rc.3',
          p: [
            'DSH 0.3.0-rc.3 was published on 2026-12-16 and is the version the tool pages now name. The rc.3 release notes list Computer Use changes: the CUA plugin is on by default, its preview got a pointer, and a few CUA bugs were fixed.',
            'What was checked here: the installed CLI reports 0.3.0-rc.3, sessions are still written as session.v4.jsonl.zstd, workspace.json still carries unit version 2, and the web profile still lists the plugins this site documents. The plugin slots themselves were last tested on rc.2.',
            'Search Console, 28 days ending 12-16: 896 impressions, 21 clicks, average position 8.9. The seven days to 12-16: 22 impressions, 2 clicks, position 13.0; the week before was 23 impressions, 1 click, position 27.6.',
            'Breadcrumbs for the error pages now carry the errors index as a middle level, and plugin detail pages carry the plugins directory. TechArticle gained a name field, and its description now comes from the page own answer paragraph instead of repeating the meta description.',
          ],
        },
        {
          h: '2026-12-15 — the 1214 model release',
          p: [
            'deepseek-flash now points at DeepSeek-V4.1-Flash-1214. The call name, price, 1M context and 384K output limit did not change. DSH moved to 0.3.0-rc.2 on 12-14.',
            'Each tool page carries the version it was checked against. The off-peak price page records its price check date, 2026-12-15.',
          ],
        },
        {
          h: '2026-12-10 — five pages for the next test batch',
          p: [
            'Five pages went live: delete-session and remove-plugin in both languages, plus the English page about the packageManager field. Three target terms that Search Console had already shown demand for; two are controls with no demand data at all.',
            'The corepack page grew from 569 to 1,171 words and its first paragraph was rewritten to answer the query on its own. Sitemap: 198 to 203 URLs.',
          ],
        },
        {
          h: '2026-12-09 — two descriptions rewritten',
          p: [
            'Two pages had meta descriptions that did not match their own content. `/guides/errors/corepack-command-not-found/` promised "fix it in one command" while the page gives two routes; its description was 167 characters and got cut, taking the fix with it. The title now says `install it with npm` and the description leads with the command in 70 characters.',
            'Across all 197 pages, meta descriptions containing literal backticks went from 3 to 0. Backticks are rendered as text in search results.',
            'Index check, same day: 196 sitemap URLs, 156 submitted and indexed, 26 discovered, 14 unknown to Google.',
          ],
        },
        {
          h: '2026-12-07 — one more tool page',
          p: [
            'A tool page for the off-peak scheduler was published in both languages. Sitemap went from 194 to 196 URLs.',
          ],
        },
        {
          h: '2026-12-04 — seventeen thin pages merged',
          p: [
            'Seventeen third-party plugin pages that neither language had indexed were merged into the directory. Each got a 301 to `/plugins/` and `/zh/plugins/`, and their cards stayed visible without a link.',
            'Sitemap went from 228 to 194 URLs; built pages from 229 to 195. Title changed from "83 records, 73 pages" to "83 records, 56 pages".',
            'The deploy script was also fixed: it had no `--branch main`, so a deployment could report success while production stayed unchanged.',
          ],
        },
        {
          h: '2026-12-03 — every URL checked one by one',
          p: [
            'All 228 sitemap URLs were inspected through the Search Console API. Result: 150 indexed, 51 discovered but not crawled, 26 unknown to Google, 1 crawled but not indexed.',
            'That reading is why the merge above targeted exactly the seventeen pages that neither language had indexed.',
          ],
        },
        {
          h: '2026-11-25 — search impressions went to zero',
          p: [
            'Impressions fell from 157 on 11-23 to 38 on 11-24 and to 0 on 11-25. They have stayed between 0 and 3 a day since. Clicks stopped the same day.',
            'No manual action is recorded in Search Console, robots.txt allows crawling, every sampled page returns 200 with a self-referencing canonical, and pages stay indexed. The drop lines up with the close of the November 2026 core update rollout.',
          ],
        },
        {
          h: '2026-11-18 to 11-23 — the first search traffic',
          p: [
            'Daily impressions rose to 104–157, peaking at 157 on 11-23. Clicks over that week: 19. Average position 8.2.',
            'Almost all of it came from one Chinese page about a `messages transport failed` error: 224 impressions and 16 clicks over 90 days, CTR 7.1%.',
          ],
        },
        {
          h: '2026-11-13 to 11-14 — submitted, then live',
          p: [
            'The sitemap was submitted to Search Console on 2026-11-13 with 228 URLs. The site went live on 2026-11-14.',
          ],
        },
      ],
    },
    zh: {
      title: '更新日志 — 这个站改了什么，带日期和数字',
      desc: '从 2026-11-14 上线起的每一次改动：加了哪些页、合并了哪些页、sitemap 条数、标题与描述的修正，以及当时对应的搜索数据。都是实测，不是估算。',
      h1: '更新日志',
      cite: '这一页的存在意义是让你看见站点什么时候变过、变完之后搜索数据怎么走。日期是改动上线的当天，数字来自 www.dshtoolbox.com 的 Search Console 读数。',
      lead: [
        '站点 2026-11-14 上线。下面每一条要么是页面改动，要么是当天取的一次读数，没有预测。',
        '某一天没有数字，是因为那天没取数。',
      ],
      sections: [
        {
          h: '2026-12-30 — 按 DSH 0.4.0-rc.2 和 DeepSeek-V4.1-Flash-1214 复核',
          p: [
            'DSH 0.4.0-rc.2 是当前 npm latest，也是实机运行的 Web 运行时。它在 0.4.0-rc.1 之后唯一的升级指南只涉及 POSIX 新建文本文件的默认权限，没有会话或工作区格式变化。',
            '12 个工具和插件已在实机 0.4.0-rc.2 Web profile 上重新核对：会话文件仍是 `session.v4.jsonl.zstd`，header 是 v4；workspace 是 unit version 3，目录由默认环境保存；逐会话 projcache 文件仍是 envelope version 7。Zstd Frame Inspector 解析了最大 162,462,444 字节的实机会话；Session Index Doctor 读取了实机 workspace 和 124 个逐会话 projcache 文件；Skill Load Audit 读取了 81 个 SKILL.md。Handoff 0.1.8 的 25 条测试全过，status 读到 126 个会话、0 坏、0 路径不自洽。Sync Hub 0.2.0 的 15 条测试全过，probe 读到 workspace version 3。Todo Bar 0.2.5 的 verify 13 项全过。Prompt Pocket 1.0.25 在实机通过保存草稿和点条目插入测试。Waiting For Me 0.2.1 的 19 条 smoke 断言全过，实机状态路由返回 200。',
            '官网 DeepSeek 价格页在 2026-12-30 复核：`deepseek-flash` 仍对应 DeepSeek-V4.1-Flash-1214，上下文 1M、输出上限 384K，价格与峰谷时段都没变。工具页和插件页已更新为 0.4.0-rc.2 的复核日期和当前模型。',
          ],
        },
        {
          h: '2026-12-28 — 操作入口前移、手机菜单与本页插件筛选',
          p: [
            '带输入操作的浏览器工具现在把短说明放在控件上方，长解释留在工具下方。五个实测工具在 1440×1000 下的首个可操作控件从 451–620px 前移到 265–310px。390×844 的 Context Budget 页面从 732px 前移到 400px；其余实测首控件在 390–419px。现有控件 id、校验逻辑和结果计算没有改。',
            '插件目录现在先列 83 条包记录，再列插件模型参考。本页筛选只查当前页面的条目，会更新结果数量、隐藏没有命中的分组，并显示明确的空结果提示。没有 JavaScript 时筛选框保持隐藏，83 条记录全部可见。todo-bar 和 prompt-pocket 两个自研插件页先给安装与运行要求，再给截图和设计理由；英文 todo-bar 页移除了只有中文界面的截图。',
            '手机导航收成 69px 单行，菜单用原生 details 展开。首页任务入口移到完整目录之前，760px 以下完整工作台跟在任务入口之后。浅色次文字对比度从 4.13:1 提到 4.78:1。段落里的行内代码改用中性底色，代码块维持原有对比度与 Copy 按钮。',
          ],
        },
        {
          h: '2026-12-28 — 在 DSH 0.2.2-rc.5、0.3.0-rc.5、0.4.0-rc.1 上做功能核验并修兼容',
          p: [
            'Zstd Frame Inspector 有一个真实的边界 bug：可跳过帧声明的负载超过文件末尾时被当成有效，保留块类型也被接受。解析器现在会报告截断、无效帧头、保留块类型和空文件；Node zlib 生成的真实 zstd 帧、多帧拼接和带校验和的帧仍解析正确。',
            'DSH 0.4.0-rc.1 把 workspace 索引升到 version 3，目录改由默认环境保存，不再放在工作区记录上。Handoff 0.1.8 和 Sync Hub 0.2.0 现在两种结构都读。Sync Hub 用三个版本真实生成的 home 端到端测了配对、上传、下载、逐字节一致的负载、恢复逐会话 projcache 和第二次同步幂等；增量与冲突继续由现有回归用例覆盖。Handoff 在真实的 0.4 home 上走完打包、校验、计划和导入，旧版 v2 有回归用例。Sync Hub 也改成读写实机使用的逐会话 projcache 文件，不再只认单个聚合文件。',
            'De-AI Kit、Skill Load Audit、Session Index Doctor 在把上传的文件名、选择器插进结果 HTML 之前先转义。这次功能检查在真实浏览器里操作了全部七个浏览器工具，覆盖有效文件、畸形 zstd、三个版本的真实 DSH 文件夹及中英界面；三个 DSH 插件也在三个版本的隔离 Web profile 中安装并实测。',
          ],
        },
        {
          h: '2026-12-28 — 首页和结构化数据说明 dshtoolbox.com 是哪一个 DSH Toolbox',
          p: [
            '首页开头现在直接写出 dshtoolbox.com，说明这是独立维护的工具集。新增的一条常见问题问：它是 DeepSeek 官方产品，还是 GitHub 上另一个同名项目？答案是都不是，并写清本站提供浏览器工具与插件，不提供 profile 管理控制面板。这条问答也进入 FAQPage JSON-LD。',
            '全站 Organization JSON-LD 补了别名、简介和用于消歧的说明，列出本站实际提供的十二个工具。这次改动依据是 2026-12-28 的 ChatGPT-GEO 检查：当轮原始命中的品牌答案里有九条在讲同名其他项目，45 条回答中有一条列到本站的 Context Budget。这一步没有改页面 title 或 meta description。',
          ],
        },
        {
          h: '2026-12-28 — 全站 208 页元描述统一改到 150–160 字符',
          p: [
            '208 个可索引页面现在每条 meta description 都在 150–160 字符之间（平均 155.8）：改写 186 页，保留 22 页原本已达标的内容。英文平均 156.5，中文平均 155.2，全站都达到 Bing Webmaster Tools 的 150–160 字符建议；Bing 重抓前，它的 Recommendations 面板可能仍列旧页面。',
            '这次只改 meta description、Open Graph 描述和结构化数据里的描述字段；页面 title、H1、正文、canonical 与链接都没动。社区与官方插件页分别依据真实的包名、当前版本、用途、安装命令、engines.dsh 区间和 peer 数量来写，不编功能。',
          ],
        },
        {
          h: '2026-12-28 — Session Core 标识、当前栏目状态与可访问性 / 手机端修复',
          p: [
            '全站 header 的标识换成 Session Core：石墨外框包着橙色核心，取代原来的 10px 小方块。高光只在橙色核心内部缓慢经过（4.8 秒一轮）；悬停时核心提亮；系统开启「减少动态效果」时停止循环；标签页隐藏时暂停。32px 标识旁的文字用 IBM Plex Mono。Favicon、180px 触屏图标、512px 品牌图标、OG 图和 Organization logo 都同步换成同一符号。',
            '导航会标出当前所在栏目。任务链接、页脚链接和品牌入口的可点击区域已加大。浅色主题的 OK 状态标签改用更深的绿色，对比度过 4.5:1。De-AI Kit 的两个文本框补上真实 label。Zstd Frame Inspector 在选择文件或载入示例前不再显示一组零值结果。代码块的 Copy 按钮移到代码上方，不再盖住第一行。Context Budget、一篇指南和几个插件页在手机上的横向溢出已修掉。',
            '插件冲突页的桌面表格现在与表头对齐（「为什么留它」和「证据强度」原来放反了）。1440px 及以上给表格更宽的空间；760px 及以下每组冲突改成带字段名的卡片，不再硬塞七列。这一轮没有改 H1、title、meta 描述或 URL。',
          ],
        },
        {
          h: '2026-12-28 — 首页去掉装饰编号，补上按问题选工具与运行边界',
          p: [
            '首页、Session Workbench、工具分组和文章侧栏里装饰性的 01–05 与斜杠式小标签已去掉。现在只在有实际含义的地方保留数字：工具数量、日期、版本和真实数据。',
            '工具区的标题改成「DeepSeek Harness 工具」。五个分组各自说明负责什么。新增「按遇到的问题找工具」，把 12 个工具按常见任务串起来（会话消失、上下文快满、文件过大、跨机器继续等）；「哪些在本机处理，哪些要自己运行」把浏览器本地页面、自托管命令行工具、当前 Node.js 要求和 DSH 0.3.0-rc.3 的核对日期分开写清。',
            '英文 title 改为 59 字符、英文 meta 描述为 155 字符；中文描述 159 字符。H1 与全部 URL 不变。FAQ 新增“会话从列表消失该用哪个工具”，并修正浏览器工具与命令行工具混写的地方。没有新增页面，仍是 12 个工具。',
          ],
        },
        {
          h: '2026-12-25 — BWT 点名的 14 个中文页 meta 提到 150–160 字符',
          p: [
            'Bing Webmaster Tools 12-25 报的元描述过短变了：共 14 个中文页，当前 70–93 字符；它的 Recommended action 明确写 150–160 characters。这 14 页的描述已改为 150–160 字符（平均 155.7），没动 title、H1、URL 或正文。',
            '另有 3 条 meta 描述里的占位符用了裸尖括号（remove-plugin 中英、zh guides/mcp），HTML 解析时会把 content 属性提前截断。占位符已改成方括号。本轮只改 meta 描述、更新日期和这条日志。',
          ],
        },
        {
          h: '2026-12-24 — 56 个中文页的 meta 描述补到 70–90 字',
          p: [
            'Bing Webmaster Tools 报了「元描述过短」，只列 6 个中文页。全站实测有 56 个中文页不足 70 个汉字（19 个不足 60 字），被点名的 6 个是 65–93 字，反而不是最短的。现在 56 个中文 meta 全部补到 70–90 个汉字（平均 79）；102 个英文页原本就 ≥74 字符，没动。',
            '只改了 meta description，没动标题、H1、URL、内链、sitemap 或正文。改动发生在 12-21 基线之后，下一次同题复测算变动周，不据此做归因。',
          ],
        },
        {
          h: '2026-12-24 — 「等我做」上线：各会话等你做的事，一列看完',
          p: [
            '新工具：/zh/tools/waiting-for-me/（英文 /tools/waiting-for-me/）。会话要你登录、点确认或回一句话时，往 ~/.dsh/waiting-for-me.jsonl 追加一行 JSON。页面在本地读这个文件，按 P0–P2 和到期日排好，点一下就勾掉；不上传，不要账号。',
            '做它是因为小黄点只长在自己的会话上：开十个会话，还得一个个点进去看。一个 JSONL 文件加一个页面替换掉这件事。配套命令行是仓库里的 tools/waiting-for-me.mjs。',
          ],
        },
        {
          h: '2026-12-20 — 三张测试页字不够',
          p: [
            '12-10 上线的三张测试页英文只有 433 到 500 词，低于本站自己定的 600 词底线。每张都补了缺的段落：会话目录里有什么、卸载插件在磁盘上改了什么、packageManager 这个钉为什么存在。',
            '上周有曝光的两页加了指向 packageManager 页的内链：corepack 报错页与 no-matching-version 页。没有改任何 URL。',
            'Search Console 上看不出点击上涨：到 12-18 的 7 天是 19 次曝光、0 点击、平均排名 4.8；前一周 25 次曝光、2 点击、28.9。',
          ],
        },
        {
          h: '2026-12-18 — 在 DSH 0.3.0-rc.3 上再核一遍',
          p: [
            'DSH 0.3.0-rc.3 于 2026-12-16 发布，工具页上的版本号已改成它。rc.3 的更新说明只列了电脑操作（CUA）的改动：CUA 插件默认启用、投屏预览加了指针、修了几个 CUA 的问题。',
            '这次核了什么：装着的命令行报 0.3.0-rc.3；会话文件仍叫 session.v4.jsonl.zstd；workspace.json 仍是 unit v2；web profile 仍然列出本站写的这几个插件。插件插槽上次是在 rc.2 上测的。',
            'Search Console 截至 12-16 的 28 天：896 次曝光、21 次点击、平均排名 8.9。截至 12-16 的 7 天：22 次曝光、2 次点击、排名 13.0；再往前一周是 23 次曝光、1 次点击、排名 27.6。',
            '报错子页的面包屑中间加了报错总览这一层，插件详情页加了插件目录这一层。TechArticle 补了 name 字段，description 改用页面自己的答案段，不再照抄 meta description。',
          ],
        },
        {
          h: '2026-12-15 — 1214 模型版本',
          p: [
            'deepseek-flash 对应的模型换成 DeepSeek-V4.1-Flash-1214。调用名、价格、100 万上下文、38.4 万输出上限都没变。DSH 在 12-14 升到 0.3.0-rc.2。',
            '每个工具页都写着它是对着哪个版本验证的。错峰调度页的价格核对日期记为 2026-12-15。',
          ],
        },
        {
          h: '2026-12-10 — 一批五张新页',
          p: [
            '五页上线：delete-session 与 remove-plugin 各中英两版，外加讲 packageManager 字段的英文页。三页对着 Search Console 已经有需求证据的词，两页是没有需求数据的对照。',
            'corepack 页正文从 569 词扩到 1,171 词，第一段改成能独立回答查询的写法。sitemap 从 198 条变成 203 条。',
          ],
        },
        {
          h: '2026-12-09 — 重写两个页面的描述',
          p: [
            '两个页面的 meta description 与页面自己说的不一致。`/guides/errors/corepack-command-not-found/` 原来写「一条命令修好」，页面实际给的是两条路；描述 167 个字符会被截断，修复动作正好被切掉。标题改成 `install it with npm`，描述把命令放在前 70 个字符内。',
            '全站 197 页里，meta description 含反引号的从 3 页降到 0 页。反引号在搜索结果里会当普通字符显示。',
            '同一天索引复核：sitemap 196 条，已编入 156、已发现 26、谷歌不知道 14。',
          ],
        },
        {
          h: '2026-12-07 — 新增一个工具页',
          p: [
            '错峰调度工具页上线，中英各一页。sitemap 从 194 条变成 196 条。',
          ],
        },
        {
          h: '2026-12-04 — 合并十七条薄页',
          p: [
            '十七条中英两种语言都没有被收录的第三方插件页并入目录页。每条 301 到 `/plugins/` 与 `/zh/plugins/`，目录里的记录保留但不再带链接。',
            'sitemap 从 228 条降到 194 条，构建页数从 229 降到 195。标题从「83 records, 73 pages」改成「83 records, 56 pages」。',
            '同时修了部署脚本：原来没有 `--branch main`，部署可能报成功但线上不变。',
          ],
        },
        {
          h: '2026-12-03 — 逐条检查全部网址',
          p: [
            '228 条 sitemap 网址用 Search Console 接口逐条查了一遍：已编入 150、已发现未抓 51、谷歌不知道 26、抓了未编 1。',
            '正是因为这次读数，12-04 的合并才只动那十七条两种语言都没收录的页。',
          ],
        },
        {
          h: '2026-11-25 — 搜索曝光归零',
          p: [
            '曝光从 11-23 的 157 次掉到 11-24 的 38 次，11-25 起归零，之后每天 0–3 次。点击同一天停止。',
            'Search Console 里没有人工处置记录，robots.txt 允许抓取，抽查页面全部 200 且 canonical 自指，页面也仍在索引里。时间点与 2026 年 11 月核心更新收尾重合。',
          ],
        },
        {
          h: '2026-11-18 到 11-23 — 第一波搜索流量',
          p: [
            '日曝光升到 104–157，11-23 达到峰值 157。那一周点击 19 次，平均排名 8.2。',
            '几乎全部来自一个中文页：`messages transport failed` 报错，90 天 224 次曝光、16 次点击，CTR 7.1%。',
          ],
        },
        {
          h: '2026-11-13 到 11-14 — 提交、上线',
          p: [
            '2026-11-13 把 sitemap 提交给 Search Console，当时 228 条网址。2026-11-14 站点上线。',
          ],
        },
      ],
    },
  },
};
