import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'C:/Knowledge base/02-Project/dsh-toolbox/dist';
const fails = [];
const stat = { pages: 0, en: 0, zh: 0, images: 0, links: 0, prompts: 0 };

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
};

const smXml = readFileSync(`${ROOT}/sitemap.xml`, 'utf8');
const smSet = new Set(
  [...smXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace('https://www.dshtoolbox.com', '') || '/'),
);
const allHtml = walk(ROOT);
const pages = allHtml.filter((f) => {
  const rel = '/' + relative(ROOT, f).split('\\').join('/');
  const asDir = rel.replace(/index\.html$/, '');
  return smSet.has(asDir) || (asDir === '/' && smSet.has('/'));
});
stat.pages = pages.length;
stat.skipped = allHtml.length - pages.length;

const FORBIDDEN = [
  [/\bLIUY\b/, '本机用户名'],
  [/\bUsers[\\/](?!you\b)[A-Za-z0-9_.-]+/, '真实用户名路径'],
  [/Knowledge base/, '本机目录名'],
  [/npm_[A-Za-z0-9]{20,}/, 'npm token'],
  [/gho_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}/, 'GitHub token'],
  [/\uFFFD/, '乱码'],
  [/&amp;(lt|gt|amp);/, '双重转义'],
  [/\[object Object\]|>undefined<|>NaN</, '渲染异常'],
];

const internalLinks = new Set();

// 合并掉的旧地址在 public/_redirects 里写了 301，站内链接指向它们不算死链
const redirects = new Set();
try {
  for (const line of readFileSync(`${ROOT}/_redirects`, 'utf8').split('\n')) {
    const m = /^(\/[^\s]*)\s+\/[^\s]*\s+30[12]$/.exec(line.trim());
    if (m) redirects.add(m[1]);
  }
} catch {}

for (const file of pages) {
  const rel = '/' + relative(ROOT, file).split('\\').join('/');
  const html = readFileSync(file, 'utf8');
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
  const lang = /<html[^>]*lang="([A-Za-z-]+)"/.exec(html)?.[1] ?? '';
  if (lang.startsWith('zh')) stat.zh += 1; else stat.en += 1;

  for (const [re, label] of FORBIDDEN) {
    const hit = re.exec(html);
    if (hit) fails.push(`${rel} 命中${label}：${hit[0].slice(0, 24)}`);
  }

  // 正文语言纯度
  if (main) {
    const cn = (main.match(/[\u4e00-\u9fff]/g) || []).length;
    if (!lang.startsWith('zh') && cn > 0) fails.push(`${rel} 英文页含中文 ${cn} 字`);
    if (lang.startsWith('zh') && cn === 0) fails.push(`${rel} 中文页没有中文`);
  }

  // 基本结构（404/重定向壳不算）
  if (rel !== '/404.html') {
    if (!/<title>[^<]{5,}<\/title>/.test(html)) fails.push(`${rel} 缺 title`);
    if (!/<meta name="description" content="[^"]{20,}/.test(html)) fails.push(`${rel} 缺 description`);
    if (!/rel="canonical" href="https:\/\/www\.dshtoolbox\.com/.test(html)) fails.push(`${rel} canonical 缺失或不对`);
    if ((html.match(/<h1/g) || []).length !== 1) fails.push(`${rel} h1 数量 ${(html.match(/<h1/g) || []).length}`);
  }

  // 代码块围栏成对
  const fences = (main.match(/```/g) || []).length;
  if (fences % 2 !== 0) fails.push(`${rel} 代码围栏不成对（${fences} 个反引号组）`);

  // 图片：存在 + 尺寸声明一致
  for (const m of html.matchAll(/<img[^>]*>/g)) {
    const tag = m[0];
    if (!/^<img[^>]*src="\//.test(tag)) continue;
    const src = /src="([^"]+)"/.exec(tag)?.[1];
    const target = `${ROOT}${src}`;
    stat.images += 1;
    if (!existsSync(target)) { fails.push(`${rel} 图片缺失 ${src}`); continue; }
    const buf = readFileSync(target);
    if (buf.readUInt32BE(0) === 0x89504e47) {
      const w = buf.readUInt32BE(16); const h = buf.readUInt32BE(20);
      const d = /width="(\d+)"[^>]*height="(\d+)"/.exec(tag);
      if (d && (Number(d[1]) !== w || Number(d[2]) !== h)) fails.push(`${rel} 图片尺寸 ${d[1]}x${d[2]} ≠ 实际 ${w}x${h}`);
    }
    if (!/alt="[^"]{6,}"/.test(tag)) fails.push(`${rel} 图片 alt 过短 ${src}`);
  }

  // 内链收集
  for (const m of html.matchAll(/href="(\/[^"]*)"/g)) {
    const href = m[1].split('#')[0].split('?')[0];
    if (!href || href.startsWith('//')) continue;
    internalLinks.add(href);
  }

  // 页脚日期：不许出现未来日期
  const dateHit = /(?:最后更新|Last updated): (\d{4}-\d{2}-\d{2})/.exec(html);
  if (dateHit) {
    const d = dateHit[1];
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (d > today) fails.push(`${rel} 页脚日期在未来：${d}`);
    if (d < '2026-08-01') fails.push(`${rel} 页脚日期过早：${d}`);
  } else if (rel !== '/404.html') {
    fails.push(`${rel} 没有页脚日期`);
  }
}

// 内链可达（跳过 hash、外链、api）
for (const href of internalLinks) {
  stat.links += 1;
  const target = href.endsWith('/') ? `${ROOT}${href}index.html` : `${ROOT}${href}`;
  if (!existsSync(target) && !existsSync(`${ROOT}${href}/index.html`) && !redirects.has(href)) {
    fails.push(`死链 ${href}`);
  }
}

// 有 TOOL_PROMPTS 的工具页必须渲染出提示词区块
const prompts = await (async () => {
  const mod = await import('file:///C:/Knowledge%20base/02-Project/dsh-toolbox/src/lib/tool-prompts.mjs');
  return Object.keys(mod.TOOL_PROMPTS);
})();
const PAGE_OF = {
  zstd: 'tools/zstd-frame-inspector', budget: 'tools/context-budget', purge: 'tools/session-purge',
  doctor: 'tools/session-index-doctor', skills: 'tools/skill-load-audit', kit: 'tools/deai-kit',
  handoff: 'tools/handoff',
  offpeak: 'tools/offpeak',
};
for (const key of prompts) {
  const dir = PAGE_OF[key];
  if (!dir) { fails.push(`TOOL_PROMPTS 里的 ${key} 没有对应页面映射`); continue; }
  for (const lang of ['', 'zh/']) {
    const file = `${ROOT}/${lang}${dir}/index.html`;
    if (!existsSync(file)) { fails.push(`提示词页缺失 ${lang}${dir}`); continue; }
    const html = readFileSync(file, 'utf8');
    if (!/<section class="tool-prompt"/.test(html)) fails.push(`${lang}${dir} 没有提示词区块`);
    else stat.prompts += 1;
  }
}

// sitemap 与实际页面数对账
const sm = readFileSync(`${ROOT}/sitemap.xml`, 'utf8');
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const pageDirs = pages.filter((p) => !p.endsWith('404.html')).length;
if (smUrls.length !== pageDirs) fails.push(`sitemap ${smUrls.length} 条 ≠ 页面文件 ${pageDirs} 个`);

console.log(`审计页面 ${stat.pages}（跳过非页面文件 ${stat.skipped}）· 英文 ${stat.en} / 中文 ${stat.zh} · 内链 ${stat.links} · 图片 ${stat.images} · 提示词区块 ${stat.prompts}`);
console.log('');
if (fails.length === 0) console.log('✓ 全站通过');
else {
  console.log(`✗ ${fails.length} 项不合格：`);
  for (const f of fails.slice(0, 40)) console.log('  - ' + f);
  if (fails.length > 40) console.log(`  …还有 ${fails.length - 40} 项`);
}
