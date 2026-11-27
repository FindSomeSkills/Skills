// 全站体检：链接、资源、sitemap 一致性、中英配对、本机路径泄漏、占位符残留。
// 用法：node scripts/audit-site.mjs
import { promises as fs } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const issues = [];
const notes = [];
const add = (kind, msg) => issues.push({ kind, msg });

async function walk(dir, out = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = await walk(DIST);
const htmls = files.filter((f) => f.endsWith('.html'));
console.log('HTML 页面:', htmls.length, '| 全部文件:', files.length);

// 能响应的 URL 集合：/x/ → dist/x/index.html，/y.png → dist/y.png
const urls = new Set();
for (const f of files) {
  const rel = '/' + path.relative(DIST, f).split(path.sep).join('/');
  urls.add(rel);
  if (rel.endsWith('/index.html')) urls.add(rel.slice(0, -'index.html'.length));
}

// 1. 逐页抽链接与资源，查站内的是否有对应文件
const broken = new Map();
const external = new Set();
for (const f of htmls) {
  const html = await fs.readFile(f, 'utf8');
  const page = '/' + path.relative(DIST, f).split(path.sep).join('/').replace(/index\.html$/, '');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (!u || u.startsWith('#') || u.startsWith('mailto:') || u.startsWith('data:')) continue;
    if (/^https?:\/\//.test(u)) {
      if (!u.includes('dshtoolbox.com')) external.add(u);
      continue;
    }
    if (!u.startsWith('/')) continue;
    const clean = u.split('#')[0].split('?')[0];
    if (!clean) continue;
    if (!urls.has(clean) && !urls.has(clean + '/') && !urls.has(clean + 'index.html')) {
      if (!broken.has(clean)) broken.set(clean, new Set());
      broken.get(clean).add(page);
    }
  }
}

if (broken.size) {
  for (const [u, pages] of [...broken].slice(0, 20)) {
    add('死链', `${u}  ← 出现于 ${[...pages].slice(0, 3).join(', ')}${pages.size > 3 ? ' 等 ' + pages.size + ' 页' : ''}`);
  }
  if (broken.size > 20) add('死链', `共 ${broken.size} 个，只列前 20`);
} else {
  notes.push('内链与资源：零死链');
}

// 2. sitemap 与实际页面
const sitemap = await fs.readFile(path.join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const missing = locs.filter((l) => {
  const p = new URL(l).pathname;
  return !urls.has(p) && !urls.has(p + 'index.html');
});
if (missing.length) {
  missing.slice(0, 10).forEach((m) => add('sitemap 指向不存在的页', m));
} else {
  notes.push(`sitemap ${locs.length} 条，全部有对应页面`);
}

// 3. 有页面但没进 sitemap（排除 404 和 noindex）
const noindexPages = [];
for (const f of htmls) {
  const html = await fs.readFile(f, 'utf8');
  if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html)) {
    noindexPages.push('/' + path.relative(DIST, f).split(path.sep).join('/'));
  }
}
const locPaths = new Set(locs.map((l) => new URL(l).pathname));
const orphans = ['/' + path.relative(DIST, path.join(DIST, 'index.html'))];
for (const f of htmls) {
  const p = '/' + path.relative(DIST, f).split(path.sep).join('/').replace(/index\.html$/, '');
  if (p === '/404/') continue;
  // 搜索引擎验证文件本就不进 sitemap
  if (p.startsWith('/baidu_verify') || p.startsWith('/google') || p.startsWith('/BingSiteAuth')) continue;
  if (noindexPages.includes('/' + path.relative(DIST, f).split(path.sep).join('/'))) continue;
  if (!locPaths.has(p)) orphans.push(p);
}
if (orphans.length > 1) {
  orphans.slice(1, 10).forEach((p) => add('页面未进 sitemap', p));
}

// 4. 中英配对：有 /zh/x/ 必有 /x/
const zhOnly = [];
for (const f of htmls) {
  const p = '/' + path.relative(DIST, f).split(path.sep).join('/').replace(/index\.html$/, '');
  if (!p.startsWith('/zh/')) continue;
  const en = p.replace(/^\/zh/, '');
  if (en === '/') continue;
  if (!urls.has(en) && !urls.has(en + 'index.html')) zhOnly.push(p);
}
if (zhOnly.length) {
  zhOnly.slice(0, 10).forEach((p) => add('中文页缺英文对应', p));
} else {
  notes.push('中英页面：全部配对');
}

// 5. 本机路径泄漏
const leaks = [];
for (const f of htmls) {
  const html = await fs.readFile(f, 'utf8');
  // C:\Users\you\my project 是教学示例里的通用占位，不算泄漏。
  // 只报真实用户名（you 之外的）和本项目目录名。
  const hits = html.match(/C:\\Users\\(?!you\b)[A-Za-z0-9._-]+|C:\/Users\/(?!you\b)|Knowledge base/g);
  if (hits) leaks.push('/' + path.relative(DIST, f).split(path.sep).join('/'));
}
if (leaks.length) leaks.slice(0, 10).forEach((p) => add('泄漏本机路径', p));
else notes.push('本机路径泄漏：零');

// 6. 占位符与未完成标记
const placeholders = [];
for (const f of htmls) {
  const html = await fs.readFile(f, 'utf8');
  if (/TODO:|FIXME|lorem ipsum|示例文本待补/.test(html)) {
    placeholders.push('/' + path.relative(DIST, f).split(path.sep).join('/'));
  }
}
if (placeholders.length) placeholders.slice(0, 10).forEach((p) => add('占位符残留', p));
else notes.push('占位符：零');

// 7. 图片资源
const imgs = files.filter((f) => /\.(png|jpg|jpeg|svg|webp|avif)$/i.test(f));
let bigImages = [];
for (const f of imgs) {
  const st = await fs.stat(f);
  if (st.size > 400 * 1024) bigImages.push(['/' + path.relative(DIST, f).split(path.sep).join('/'), Math.round(st.size / 1024)]);
}
if (bigImages.length) bigImages.slice(0, 10).forEach(([p, kb]) => add('图片偏大（>400KB）', `${p} — ${kb}KB`));
notes.push(`图片资源 ${imgs.length} 个`);

// 结果
console.log('');
if (notes.length) {
  console.log('通过：');
  notes.forEach((n) => console.log('  ✓ ' + n));
}
console.log('');
if (issues.length === 0) {
  console.log('没有发现问题。');
} else {
  console.log('发现 ' + issues.length + ' 处：');
  const byKind = {};
  for (const i of issues) (byKind[i.kind] ||= []).push(i.msg);
  for (const [k, v] of Object.entries(byKind)) {
    console.log('');
    console.log('【' + k + '】' + v.length + ' 处');
    v.forEach((m) => console.log('  · ' + m));
  }
}
