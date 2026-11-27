// 站点基线检查 v2：只挡倒退，不挡新增。
//
// v1（2026-11-23 封版）拿「总数」当身份：URLS 222、tools 6。结果是每加一个工具都必须
// 重签基线，重签时又顺手把别的漂移一起盖章成通过——2026-11-28 就撞上了这件事：
// 新增一个工具导致 4 项计数不等，而同时存在的 10 个死链和 190 处过期版本号也一并被"合法化"。
//
// v2 改成按清单比对：
//   硬失败（挡倒退）  基线里的 URL 在站上消失 / 中英不再镜像 / 目录页链接点进去没有页面 / robots 变了
//   只报告（不挡）    新增的 URL、分节计数变化、版本号过期数（registry 天天往前走，不算倒退）
//   重签（--sign）    只在你确实想删页面时用，写新清单并在 FREEZE.md 记一笔
//
// 用法：
//   node scripts/check-baseline.mjs            读缓存，比对清单与一致性
//   node scripts/check-baseline.mjs --full     额外重跑 audit-versions.mjs 与 registry 抽查（约 20 秒）
//   node scripts/check-baseline.mjs --sign     把当前 sitemap 清单写进基线（删页面时才用）
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const FULL = process.argv.includes('--full');
const SIGN = process.argv.includes('--sign');
const BASE = path.join(ROOT, 'artifacts', 'site-baseline.json');
const SITEMAP = path.join(ROOT, 'dist', 'sitemap.xml');
const AUDIT = path.join(ROOT, 'artifacts', 'plugin-versions.json');
const ROBOTS = path.join(ROOT, 'dist', 'robots.txt');
const PLUGIN_DIR_PAGE = path.join(ROOT, 'dist', 'plugins', 'index.html');
const PLUGIN_DIST = path.join(ROOT, 'dist', 'plugins');

const diffs = [];
const notes = [];
const fail = (label, got, want) => diffs.push(`${label}: 站上 ${got} / 基线 ${want}`);
const note = (line) => notes.push(line);

function localDate() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function read(file, what) {
  if (!fs.existsSync(file)) {
    console.error('缺少 ' + what + '：' + path.relative(ROOT, file));
    process.exit(2);
  }
  return fs.readFileSync(file, 'utf8');
}

const baseline = JSON.parse(read(BASE, '基线文件'));

// ---- 缓存时效判定 ----
const META = path.join(ROOT, 'artifacts', 'plugin-versions.meta.json');
const MAX_CACHE_DAYS = 7;
let cacheAsOf = null;
if (fs.existsSync(META)) {
  try {
    cacheAsOf = JSON.parse(fs.readFileSync(META, 'utf8')).asOf ?? null;
  } catch {
    cacheAsOf = null;
  }
}
const ageDays = cacheAsOf
  ? Math.floor((Date.parse(localDate() + 'T00:00:00Z') - Date.parse(cacheAsOf + 'T00:00:00Z')) / 86400000)
  : null;

let mode;
let fullBecause = '-';
if (FULL) {
  mode = 'full';
  fullBecause = '--full';
} else if (!cacheAsOf) {
  mode = 'full';
  fullBecause = '缺元数据';
} else if (ageDays > MAX_CACHE_DAYS) {
  mode = 'full';
  fullBecause = '超期';
} else {
  mode = 'cache';
}
console.log(`CACHE_ASOF: ${cacheAsOf ?? 'none'}  MODE: ${mode}  FULL_BECAUSE: ${fullBecause}`);

// ---- 1. sitemap 清单 ----
const xml = read(SITEMAP, 'sitemap');
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
const isZh = (u) => u.includes('/zh/');
const zhLocs = locs.filter(isZh);
const enLocs = locs.filter((u) => !isZh(u));

const sectionOf = (u) => {
  const p = u.replace(/^https?:\/\/[^/]+/, '');
  if (/\/plugins\//.test(p)) return 'plugins';
  if (/\/guides\//.test(p)) return 'guides';
  if (/\/tools\//.test(p)) return 'tools';
  if (/\/compare\//.test(p)) return 'compare';
  if (/\/sync-hub\/?$/.test(p)) return 'syncHub';
  if (/\/reference\/?$/.test(p)) return 'reference';
  if (p === '/' || p === '') return 'home';
  return 'other';
};
const sectionCounts = {};
for (const u of enLocs) sectionCounts[sectionOf(u)] = (sectionCounts[sectionOf(u)] ?? 0) + 1;

const baselineUrls = Array.isArray(baseline.sitemap?.urls)
  ? baseline.sitemap.urls
  : (SIGN ? [] : null); // 首次 --sign 时按空清单算，只为写进 v2 格式
if (!baselineUrls) {
  console.error('基线里没有 sitemap.urls 清单，跑一次 --sign 生成（v2 格式）');
  process.exit(2);
}

const setBase = new Set(baselineUrls);
const setSite = new Set(locs);
const removedUrls = [...setBase].filter((u) => !setSite.has(u)).sort();
const addedUrls = [...setSite].filter((u) => !setBase.has(u)).sort();

if (removedUrls.length > 0) {
  fail('URLS_REMOVED', removedUrls.length, 0);
  for (const u of removedUrls.slice(0, 10)) note(`  消失：${u}`);
}
if (addedUrls.length > 0) {
  note(`新增 ${addedUrls.length} 个 URL（不拦）`);
  for (const u of addedUrls.slice(0, 10)) note(`  + ${u}`);
  if (addedUrls.length > 10) note(`  …还有 ${addedUrls.length - 10} 个`);
}

// 中英镜像：硬失败。少一条就是有一边的页面漏了。
const setEn = new Set(enLocs);
const setZh = new Set(zhLocs.map((u) => u.replace('/zh', '')));
const broken = [...setEn].filter((u) => !setZh.has(u));
const brokenZh = [...setZh].filter((u) => !setEn.has(u));
if (broken.length + brokenZh.length > 0) {
  fail('MIRROR', `broken x${broken.length + brokenZh.length}`, 'ok');
  for (const u of [...broken, ...brokenZh].slice(0, 8)) note(`  无镜像：${u}`);
}

// ---- 2. 目录页链接一致性（v2 新增：这一项才会抓死链）----
let dirEn = 0;
let deadLinks = [];
try {
  const dirHtml = read(PLUGIN_DIR_PAGE, '目录页');
  const slugs = [...new Set([...dirHtml.matchAll(/href="\/plugins\/([a-z0-9][a-z0-9._-]*)\/"/g)].map((m) => m[1]))];
  dirEn = slugs.length;
  deadLinks = slugs.filter((s) => !fs.existsSync(path.join(PLUGIN_DIST, s, 'index.html')));
} catch {
  fail('DIRECTORY_PAGE', 'missing', 'dist/plugins/index.html');
}
if (deadLinks.length > 0) {
  fail('DIRECTORY_DEAD_LINKS', deadLinks.length, 0);
  note(`  点进去没有页面：${deadLinks.join(', ')}`);
}
if (baseline.sitemap?.bySection?.plugins && sectionCounts.plugins < baseline.sitemap.bySection.plugins) {
  note(`plugins 分节 ${baseline.sitemap.bySection.plugins} → ${sectionCounts.plugins}（比基线少，只报告）`);
}

// ---- 3. 版本审计：过期只报告 ----
let audit = null;
if (mode === 'full') {
  const r = spawnSync('node', ['scripts/audit-versions.mjs'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const line = String(r.stdout || '')
    .split('\n')
    .find((l) => l.startsWith('SLOTS:'));
  if (!line) {
    console.error('审计脚本没有输出汇总行');
    process.exit(2);
  }
  const m = line.match(
    /SLOTS:\s*(\d+)\s+CHECKED:\s*(\d+)\s+MISSING:\s*(\d+)\s+DIFF:\s*(\d+)\s+DATE_DIFF:\s*(\d+)\s+ALPHA_STRAY:\s*(\d+)\s+ALPHA_FABRICATED:\s*(\d+)/,
  );
  if (!m) {
    console.error('汇总行格式不符：' + line);
    process.exit(2);
  }
  audit = {
    slots: Number(m[1]),
    missing: Number(m[3]),
    diff: Number(m[4]),
    dateDiff: Number(m[5]),
    alphaStray: Number(m[6]),
    alphaFabricated: Number(m[7]),
  };
} else {
  const rows = JSON.parse(read(AUDIT, '审计缓存'));
  const c = (s) => rows.filter((r) => r.status === s).length;
  audit = {
    slots: rows.length,
    missing: c('MISSING'),
    diff: c('DIFF'),
    dateDiff: c('DATE_DIFF'),
    alphaStray: 0,
    alphaFabricated: 0,
  };
}
const auditStale = audit.diff + audit.dateDiff + audit.alphaStray + audit.alphaFabricated + audit.missing;
if (auditStale > 0) note(`版本号过期 ${auditStale} 处（registry 往前走，不算倒退）`);

// ---- 4. robots.txt ----
const robots = read(ROBOTS, 'robots.txt');
const hasAllowAll = /User-agent:\s*\*\s*\n+Allow:\s*\/\s*$/m.test(robots);
const crawlersOk = baseline.robots.aiCrawlers.every((bot) =>
  new RegExp(`User-agent:\\s*${bot}[\\s\\S]{0,80}?Allow:\\s*/`).test(robots),
);
const sitemapOk = robots.includes(baseline.robots.sitemapLine);
const robotsOk = hasAllowAll && crawlersOk && sitemapOk;
if (!robotsOk) {
  fail('ROBOTS', [hasAllowAll ? '' : 'allowAll-missing', crawlersOk ? '' : 'crawlers-missing', sitemapOk ? '' : 'sitemap-line-missing'].filter(Boolean).join(','), 'ok');
}

// ---- 5. 抽查（仅全量模式，只报告）----
if (mode === 'full') {
  for (const c of baseline.spotChecks ?? []) {
    try {
      if (c.slot === 'engines.dsh') {
        const r = await fetch('https://registry.npmjs.org/' + encodeURIComponent(c.package), { headers: { accept: 'application/json' } });
        if (!r.ok) { note(`抽查 ${c.package} 取不到（HTTP ${r.status}）`); continue; }
        const j = await r.json();
        const latest = j['dist-tags']?.latest;
        const got = j.versions?.[latest]?.engines?.dsh;
        if (got !== c.value) note(`抽查 ${c.package} engines.dsh 现值 ${got ?? 'undefined'}，基线 ${c.value}`);
      } else {
        const r2 = await fetch('https://registry.npmjs.org/' + encodeURIComponent(c.package) + '/latest', { headers: { accept: 'application/json' } });
        if (!r2.ok) { note(`抽查 ${c.package} 取不到（HTTP ${r2.status}）`); continue; }
        const j2 = await r2.json();
        if (j2.version !== c.value) note(`抽查 ${c.package} 现值 ${j2.version}，基线 ${c.value}`);
      }
    } catch (error) {
      note(`抽查 ${c.package} 失败：${error?.message ?? error}`);
    }
  }
}

// ---- 6. 汇总 ----
const summary =
  `URLS: ${locs.length}  REMOVED: ${removedUrls.length}  ADDED: ${addedUrls.length}  ` +
  `MIRROR: ${broken.length + brokenZh.length === 0 ? 'ok' : 'broken'}  ` +
  `DIR_LINKS: ${dirEn}  DEAD: ${deadLinks.length}  ` +
  `AUDIT_STALE: ${auditStale}  ROBOTS: ${robotsOk ? 'ok' : 'changed'}`;
console.log(summary);
console.log('SECTIONS: ' + Object.entries(sectionCounts).map(([k, v]) => `${k}=${v}`).join(' '));

if (notes.length) {
  console.log('');
  console.log('提示（不挡发布）：');
  for (const n of notes) console.log('  ' + n);
}

if (SIGN) {
  const next = {
    ...baseline,
    gate: 'locked-list-v2',
    signedAt: localDate(),
    sitemap: {
      ...baseline.sitemap,
      total: locs.length,
      zh: zhLocs.length,
      en: enLocs.length,
      mirror: broken.length + brokenZh.length === 0,
      bySection: sectionCounts,
      urls: locs,
    },
  };
  fs.writeFileSync(BASE, JSON.stringify(next, null, 1) + '\n', 'utf8');
  console.log(`\n已重签基线：${baselineUrls.length} → ${locs.length} 个 URL，写入 ${path.relative(ROOT, BASE)}`);
}

if (diffs.length) {
  console.log('');
  console.log('与基线不符（挡发布）：');
  for (const d of diffs) console.log('  ' + d);
  process.exit(1);
}
console.log('没有倒退：清单里的页面都在，镜像完整，目录页没有死链，robots 未变');
