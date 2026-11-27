// 能力 seam 合并页：10 个 seam 包原本各有一页（中英各一），内容单薄、模板雷同。
// 合并成一页，用真实 npm 数据把差异讲清楚；原地址 301 到这里。
import { PLUGINS } from './content-plugins.mjs';
import { PLUGIN_DETAILS } from './content-plugin-details.mjs';
import PLUGIN_FACTS from './plugin-facts.json' with { type: 'json' };

const SEAMS = PLUGINS.filter((p) => p.kind === 'seam');

const kb = (n) => (n ? Math.round(n / 1024) + ' KB' : null);
const day = (iso) => (iso ? iso.slice(0, 10) : null);

function factsLine(p, zh) {
  const f = PLUGIN_FACTS[p.pkg];
  if (!f) return null;
  const bits = [];
  if (f.version) bits.push((zh ? 'npm 最新 ' : 'npm latest ') + f.version);
  if (f.published) bits.push((zh ? '发布于 ' : 'published ') + day(f.published));
  if (f.unpacked) bits.push((zh ? '解包 ' : 'unpacked ') + kb(f.unpacked));
  if (typeof f.weekly === 'number') bits.push((zh ? '上周下载 ' : 'weekly downloads ') + f.weekly.toLocaleString('en-US'));
  return bits.join(zh ? '；' : ', ') + (zh ? '。' : '.');
}

function sectionFor(p, zh) {
  const detail = PLUGIN_DETAILS[p.slug]?.[zh ? 'zh' : 'en'];
  const p1 = zh ? p.zh : p.en;
  const out = [p1];
  const f = factsLine(p, zh);
  if (f) out.push(f);
  if (detail?.when) out.push(detail.when);
  if (detail?.breaks) out.push(detail.breaks);
  return {
    h: p.pkg,
    p: out,
    code: `dsh plugin --profile web add ${p.pkg}`,
  };
}

export const SEAM_PAGE = {
  'guides/capability-seams': {
    en: {
      title: 'The ten capability seams in DeepSeek Harness — what each one swaps',
      desc: 'A seam is the swap-in point for one capability: filesystem, shell, sandbox, sessions, compaction, tools, skills, jobs, web transport, workspaces. Ten packages, one table, real npm data.',
      h1: 'The ten capability seams',
      cite: 'A seam is one replaceable capability. The bundle you boot picks a default for each; another package can take that place without touching the rest of the harness.',
      lead: [
        'These ten packages were separate pages until now. They shared a template, said almost the same thing, and most of them never got indexed. This page is the merge: one description of what a seam is, then each package with the facts that actually differ — version, publish date, size, downloads.',
        'None of them is installed on its own in normal use. A bundle names the seam it wants, or a plugin replaces one. `dsh plugin add` still works if you are debugging a swap.',
      ],
      sections: [
        {
          h: 'What a seam decides',
          p: [
            'The filesystem seam decides where files are read and written. The shell seam decides what runs commands. The sandbox seam decides what isolates them. The session seam decides where conversation history lives; compaction decides what gets dropped when the window fills.',
            'The rest follow the same shape: tools decides which tool list is sent, skills decides what loads into context, jobs decides how background work is tracked, web is the HTTP transport, workspace is the project boundary.',
          ],
        },
        ...SEAMS.map((p) => sectionFor(p, false)),
        {
          h: 'When to install one directly',
          p: [
            'Almost never. A profile boots a bundle, the bundle names its seams, and pnpm resolves the tree. Adding a seam by hand is for two cases: you are testing a replacement, or you are pinning a version because a newer one broke something.',
            'Removing one is worse than adding one: the bundle that names it will fail to resolve, and the harness refuses to boot rather than guess.',
          ],
        },
      ],
      faq: [
        { q: 'Can two seams of the same kind coexist?', a: 'No. A seam is a single slot; the last one that resolves wins, which is why swapping is a config choice and not a stack.' },
        { q: 'Do these numbers update?', a: 'They are pulled from the npm registry at build time. The page does not refresh itself; check the package page for live values.' },
        { q: 'Where did the individual pages go?', a: 'They redirect here. Their content was three paragraphs each and mostly identical; this page carries the differences.' },
      ],
      related: ['plugins/dsh-base', 'guides/cli', 'reference'],
    },
    zh: {
      title: 'DeepSeek Harness 的十个能力 seam —— 每个换的是什么',
      desc: 'seam 是一项能力的替换点：文件系统、shell、沙箱、会话、压缩、工具、技能、任务、网络、工作区。十个包合成一页，带 npm 真实数据。',
      h1: '十个能力 seam',
      cite: 'seam 是一项可替换的能力。你启动的 bundle 为每个 seam 选好默认实现，别的包可以顶上去，其余部分不用动。',
      lead: [
        '这十个包原来各有一页，模板一样、说的几乎是同一件事，大多还没被收录。这一页是合并：先说清 seam 是什么，再逐个讲真正不同的部分——版本、发布时间、体积、下载量。',
        '正常使用时它们都不需要单独安装。bundle 会点名它要的 seam，或者由某个插件替换掉。调试替换时，`dsh plugin add` 照样可用。',
      ],
      sections: [
        {
          h: 'seam 决定什么',
          p: [
            '文件系统 seam 决定文件读写的落点，shell seam 决定命令怎么跑，沙箱 seam 决定拿什么隔离，会话 seam 决定历史存在哪，压缩 seam 决定窗口满了先丢什么。',
            '其余几个是同一形状：工具 seam 决定发出去的工具清单，技能 seam 决定往上下文里加载什么，任务 seam 决定后台工作怎么跟踪，网络 seam 是 HTTP 传输，工作区 seam 是项目边界。',
          ],
        },
        ...SEAMS.map((p) => sectionFor(p, true)),
        {
          h: '什么时候直接装一个',
          p: [
            '基本不。profile 启动一个 bundle，bundle 点名它的 seam，pnpm 解析依赖树。手动加 seam 只用于两种情况：你在试一个替换实现，或者要钉住版本，因为新版本弄坏了东西。',
            '删掉一个比加一个更糟：点名它的 bundle 解析不到依赖，harness 会直接拒绝启动，而不是猜一个实现。',
          ],
        },
      ],
      faq: [
        { q: '同一类 seam 能装两个吗？', a: '不能。seam 是单个坑位，最后解析到的那个生效，所以替换是配置选择，不是叠加。' },
        { q: '这些数字会自己更新吗？', a: '构建时从 npm registry 拉的，页面不会自己刷新；要看实时值去 npm 包页。' },
        { q: '原来那些单页去哪了？', a: '301 到这一页。它们每个只有三段，内容高度雷同；差异都搬到这页来了。' },
      ],
      related: ['plugins/dsh-base', 'guides/cli', 'reference'],
    },
  },
};
