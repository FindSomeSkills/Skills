// 版本号与发布日期的位置级审计。
//
// 口径 A「当前版本」= dist-tags.latest
//   位置：包页正文 Currently X / Version X of / 当前版本 X、meta 描述里的版本、目录页裸版本号
// 口径 B「npm 上最新发布」= time 里时间最晚的版本，排除 created/modified/dist-tag 名，
//   再排除 prerelease 段以 alpha/beta 开头的。-rc.N 不排除。
//   位置：npm publishes X (日期) / npm 上最新是 X（日期）
// 「前一条发布」从句取完整时间序列里紧邻 newest 之前的那一版，允许是 alpha/beta。
//
// 判定：
//   OK          版本与日期都对
//   DIFF        版本不对
//   DATE_DIFF   版本对、日期错
//   DATE_UNKNOWN time 与 tmp 都取不到日期
//   RELATIVE_WRONG  one day after / the day before 与实际两个日期矛盾
//   MISSING     页面打不开或扫不到版本号
//
// 用法：node scripts/audit-versions.mjs             dry-run
//       node scripts/audit-versions.mjs --fix       写源文件
//       node scripts/audit-versions.mjs --strict-b  口径 B 不排除 alpha/beta（复核用）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const REGISTRY = 'https://registry.npmjs.org/';
const TIMEOUT_MS = 15000;
const CONCURRENCY = 4;
const DO_FIX = process.argv.includes('--fix');
const STRICT_B = process.argv.includes('--strict-b');
const OUT = path.join(ROOT, 'artifacts', 'plugin-versions.json');

const BASIS_A = 'A';
const BASIS_B = 'B';
const VER = String.raw`\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?`;
const PRERELEASE_EXCLUDED = /-(alpha|beta)\./i;

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<meta[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
}

function metaCopies(html) {
  const out = [];
  const named = [
    ['meta[name=description]', /<meta name="description" content="([^"]*)"/],
    ['meta[og:description]', /<meta property="og:description" content="([^"]*)"/],
    ['meta[twitter:description]', /<meta name="twitter:description" content="([^"]*)"/],
  ];
  for (const [label, re] of named) {
    const m = html.match(re);
    if (m) out.push({ label, text: m[1] });
  }
  const ld = [...html.matchAll(/"description":"((?:[^"\\]|\\.)*)"/g)];
  ld.forEach((m, i) => out.push({ label: 'jsonld[description]#' + (i + 1), text: m[1] }));
  return out;
}

function findSlots(text, lang) {
  const slots = [];

  // 口径 B 主句
  const reB =
    lang === 'zh'
      ? new RegExp(`npm\\s*上最新是\\s*(${VER})\\s*（(\\d{4}-\\d{2}-\\d{2})）`, 'g')
      : new RegExp(`npm publishes\\s+(${VER})\\s*\\((\\d{4}-\\d{2}-\\d{2})\\)`, 'g');
  let m;
  while ((m = reB.exec(text))) {
    slots.push({ basis: BASIS_B, value: m[1], date: m[2], offset: m.index });
  }

  // 前一条发布从句
  if (lang === 'zh') {
    const re = new RegExp(`(前一版\\s*|前一天是\\s*)(${VER})(?:（(\\d{4}-\\d{2}-\\d{2})）)?`, 'g');
    while ((m = re.exec(text))) {
      slots.push({
        basis: BASIS_B,
        sub: 'prev',
        value: m[2],
        date: m[3],
        relative: m[1].includes('前一天') ? 'day-before' : null,
        offset: m.index,
      });
    }
  } else {
    const re = new RegExp(
      `(the previous publish was\\s+|one day after\\s+|,\\s*after\\s+|replacing\\s+|up from\\s+)(${VER})(?:\\s+on\\s+(\\d{4}-\\d{2}-\\d{2}))?`,
      'g',
    );
    while ((m = re.exec(text))) {
      const head = m[1].trim().toLowerCase();
      slots.push({
        basis: BASIS_B,
        sub: 'prev',
        value: m[2],
        date: m[3],
        relative: head.startsWith('one day after') || head.includes('the day before') || head.startsWith('replacing') || head.startsWith('up from')
          ? 'day-before'
          : head.includes('after')
            ? 'after'
            : null,
        offset: m.index,
      });
    }
  }

  // 口径 A，日期可选
  const reA =
    lang === 'zh'
      ? new RegExp(`当前版本\\s*(${VER})(?:，(?:最后发布\\s*)(\\d{4}-\\d{2}-\\d{2}))?`, 'g')
      : new RegExp(`(?:[Cc]urrently\\s+|[Vv]ersion\\s+)(${VER})(?:,\\s+last published\\s+(\\d{4}-\\d{2}-\\d{2}))?`, 'g');
  while ((m = reA.exec(text))) {
    const bStart = text.lastIndexOf('npm publishes', m.index);
    const zhBStart = text.lastIndexOf('npm 上最新是', m.index);
    const nearB = (bStart > -1 && m.index - bStart < 60) || (zhBStart > -1 && m.index - zhBStart < 20);
    if (nearB) continue;
    slots.push({ basis: BASIS_A, value: m[1], date: m[2], offset: m.index });
  }
  return slots;
}

async function getPackument(pkg) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(REGISTRY + encodeURIComponent(pkg), { signal: ctl.signal, headers: { accept: 'application/json' } });
      clearTimeout(t);
      if (r.status === 404) return { status: 404 };
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return { status: 200, json: await r.json() };
    } catch (err) {
      clearTimeout(t);
      if (attempt === 1) return { error: String(err.message || err) };
    }
  }
  return { error: 'unknown' };
}

function utcDate(iso) {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

function computeBasis(json) {
  const tags = json['dist-tags'] ?? {};
  const time = json.time ?? {};
  const versions = json.versions ?? {};
  const tagNames = new Set(Object.keys(tags));

  let newest = null;
  let newestAt = 0;
  for (const [v, iso] of Object.entries(time)) {
    if (v === 'created' || v === 'modified' || tagNames.has(v)) continue;
    if (!STRICT_B && PRERELEASE_EXCLUDED.test(v)) continue;
    const ts = Date.parse(iso);
    if (!Number.isNaN(ts) && ts > newestAt) {
      newestAt = ts;
      newest = v;
    }
  }

  const orderedAll = Object.entries(time)
    .filter(([v]) => v !== 'created' && v !== 'modified')
    .sort((a, b) => Date.parse(a[1]) - Date.parse(b[1]));
  let prevOfNewest = null;
  if (newest) {
    const i = orderedAll.findIndex(([v]) => v === newest);
    if (i > 0) prevOfNewest = orderedAll[i - 1][0];
  }

  return { latest: tags.latest ?? null, newest, prevOfNewest, tags, time, versions };
}

// 版本 → UTC 日期，优先 time，其次 manifest 的 _npmOperationalInternal.tmp
function dateOf(basis, version) {
  if (!basis || !version) return { date: null, from: 'none' };
  const iso = basis.time?.[version];
  if (iso) {
    const d = utcDate(iso);
    if (d) return { date: d, from: 'time' };
  }
  const tmp = basis.versions?.[version]?._npmOperationalInternal?.tmp;
  if (tmp) {
    const t = Number(tmp);
    if (!Number.isNaN(t)) return { date: new Date(t).toISOString().slice(0, 10), from: 'tmp' };
  }
  return { date: null, from: 'none' };
}

function parseDirectory(html, prefix) {
  const map = new Map();
  const re = new RegExp(`<a href="${prefix}([^"]+)/">([^<]+)</a>`);
  const plainRe = /<span class="pkg-name">([^<]+)<\/span>/;
  for (const block of html.split('<li>')) {
    const v = block.match(/<span class="pkg-version">([^<]+)<\/span>/);
    if (!v) continue;
    const a = block.match(re);
    if (a) {
      map.set(a[1], v[1].trim());
      continue;
    }
    // 只有名录、没有页面的包：用包名换算 slug 作为键
    const pkg = block.match(plainRe)?.[1]?.trim();
    if (!pkg) continue;
    const slug = pkg.replace(/^@[^/]+\//, '');
    if (!map.has(slug)) map.set(slug, v[1].trim());
  }
  return map;
}

function readIndex() {
  const html = fs.readFileSync(path.join(ROOT, 'dist', 'plugins', 'index.html'), 'utf8');
  const map = new Map();
  // 一行可能是链接（有详情页），也可能是纯文本（只有名录、没有页面）。
  // 2026-11-28 之前这里只认 <a>，于是「10 个官方包没有页面」的修复把条目数从 83 打成 73，
  // 整个审计直接报「目录解析失败」。判据改成「这一行有没有版本号」，链接只是可选信息。
  for (const block of html.split('<li>')) {
    const version = block.match(/<span class="pkg-version">([^<]+)<\/span>/);
    if (!version) continue;
    const link = block.match(/href="\/plugins\/([^"]+?)\/">([^<]+)<\/a>/);
    const plain = block.match(/<span class="pkg-name">([^<]+)<\/span>/);
    const pkg = (link ? link[2] : (plain ? plain[1] : '')).trim();
    if (!pkg || /\s/.test(pkg)) continue;
    const rel = link ? link[1] : pkg.replace(/^@deepseek-ai\//, '');
    const slug = rel.split('/').pop();
    if (!map.has(slug)) {
      map.set(slug, {
        slug,
        pkg,
        rel,
        en: link ? '/plugins/' + rel + '/' : '',
        zh: link ? '/zh/plugins/' + rel + '/' : '',
        version: version[1].trim(),
        hasPage: Boolean(link),
      });
    }
  }
  return [...map.values()];
}

function pagePath(rel) {
  return path.join(ROOT, 'dist', rel.replace(/^\//, ''), 'index.html');
}

const entries = readIndex();
if (entries.length !== 83) {
  console.error('目录解析失败：期望 83，实际 ' + entries.length);
  process.exit(1);
}

const queue = entries.slice();
const packuments = new Map();
async function worker() {
  while (queue.length) {
    const e = queue.shift();
    const r = await getPackument(e.pkg);
    packuments.set(e.pkg, r.status === 200 ? computeBasis(r.json) : null);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const latestToPkgs = new Map();
for (const [pkg, b] of packuments) {
  if (!b?.latest) continue;
  if (!latestToPkgs.has(b.latest)) latestToPkgs.set(b.latest, []);
  latestToPkgs.get(b.latest).push(pkg);
}

const dirEn = parseDirectory(fs.readFileSync(path.join(ROOT, 'dist/plugins/index.html'), 'utf8'), '/plugins/');
const dirZh = parseDirectory(fs.readFileSync(path.join(ROOT, 'dist/zh/plugins/index.html'), 'utf8'), '/zh/plugins/');

const PROTECTED = new Set(['@deepseek-ai/schemastery', '@deepseek-ai/cordis']);
const rows = [];

function push(pkg, file, slotType, siteValue, basis, expectedValue, status, extra = {}) {
  let st = status;
  if (st === 'DIFF' && PROTECTED.has(pkg)) st = 'PROTECTED';
  let sourceHint = null;
  if (siteValue && st === 'DIFF') {
    const owners = (latestToPkgs.get(siteValue) ?? []).filter((p) => p !== pkg);
    if (owners.length) sourceHint = 'other-package:' + owners.join(',');
  }
  rows.push({ package: pkg, file, slotType, siteValue, expectedValue, basis, status: st, sourceHint, ...extra });
}

for (const e of entries) {
  const basis = packuments.get(e.pkg);
  const expA = basis?.latest ?? null;
  const expB = basis?.newest ?? null;

  // 没有详情页的包（目录里是纯文本行）只有目录槽可审：不审页面槽，否则全被记成 MISSING
  for (const [lang, rel] of (e.hasPage === false ? [] : [['en', e.en], ['zh', e.zh]])) {
    const abs = pagePath(rel);
    const bodySlot = lang === 'zh' ? 'BODY_ZH' : 'BODY_EN';
    const metaSlot = lang === 'zh' ? 'META_ZH' : 'META_EN';
    if (!fs.existsSync(abs)) {
      push(e.pkg, rel, bodySlot, null, BASIS_A, expA, 'MISSING');
      push(e.pkg, rel, metaSlot, null, BASIS_A, expA, 'MISSING');
      continue;
    }
    const html = fs.readFileSync(abs, 'utf8');

    const judge = (slot) => {
      const isPrev = slot.sub === 'prev';
      const expectedVersion = isPrev ? basis?.prevOfNewest : slot.basis === BASIS_A ? expA : expB;
      const expDateInfo = dateOf(basis, expectedVersion);
      const expectedDate = expDateInfo.date;
      if (!expectedVersion) return { status: 'MISSING', expectedVersion: null, expectedDate: null };
      if (slot.value !== expectedVersion) {
        return { status: 'DIFF', expectedVersion, expectedDate, expectedDateFrom: expDateInfo.from };
      }
      if (!slot.date) return { status: 'OK', expectedVersion, expectedDate, expectedDateFrom: expDateInfo.from };
      if (!expectedDate) return { status: 'DATE_UNKNOWN', expectedVersion, expectedDate: null };
      if (slot.date !== expectedDate) {
        return { status: 'DATE_DIFF', expectedVersion, expectedDate, expectedDateFrom: expDateInfo.from, siteDate: slot.date };
      }
      // 相对表述校验
      if (slot.relative && isPrev) {
        const mainVersion = basis?.newest;
        const mainDate = dateOf(basis, mainVersion).date;
        if (mainDate && expectedDate) {
          const days = (Date.parse(mainDate) - Date.parse(expectedDate)) / 86400000;
          const ok = slot.relative === 'after' ? days >= 1 : days === 1;
          if (!ok) {
            return { status: 'RELATIVE_WRONG', expectedVersion, expectedDate, expectedDateFrom: expDateInfo.from, siteDate: slot.date, relative: slot.relative, mainDate };
          }
        }
      }
      return { status: 'OK', expectedVersion, expectedDate, expectedDateFrom: expDateInfo.from };
    };

    const bodySlots = findSlots(stripTags(html), lang);
    if (bodySlots.length === 0) {
      push(e.pkg, rel, bodySlot, null, BASIS_A, expA, 'MISSING');
    } else {
      for (const s of bodySlots) {
        const v = judge(s);
        push(e.pkg, rel, bodySlot, s.value, s.basis, v.expectedVersion, v.status, {
          ...(s.sub ? { sub: s.sub } : {}),
          ...(s.date ? { siteDate: s.date } : {}),
          ...(v.expectedDate ? { expectedDate: v.expectedDate } : {}),
          ...(v.expectedDateFrom ? { expectedDateFrom: v.expectedDateFrom } : {}),
        });
      }
    }

    let metaHits = 0;
    for (const c of metaCopies(html)) {
      for (const s of findSlots(c.text, lang)) {
        metaHits += 1;
        const v = judge(s);
        push(e.pkg, rel, metaSlot, s.value, s.basis, v.expectedVersion, v.status, {
          copy: c.label,
          ...(s.sub ? { sub: s.sub } : {}),
          ...(s.date ? { siteDate: s.date } : {}),
          ...(v.expectedDate ? { expectedDate: v.expectedDate } : {}),
          ...(v.expectedDateFrom ? { expectedDateFrom: v.expectedDateFrom } : {}),
        });
      }
    }
    if (metaHits === 0) push(e.pkg, rel, metaSlot, null, BASIS_A, expA, 'MISSING');
  }

  for (const [lang, dir] of [['en', dirEn], ['zh', dirZh]]) {
    const rel = lang === 'zh' ? '/zh/plugins/' : '/plugins/';
    const val = dir.get(e.rel) ?? null;
    push(e.pkg, rel, 'DIRECTORY', val, BASIS_A, expA, val === null ? 'MISSING' : val === expA ? 'OK' : 'DIFF');
  }
}

// ---- 统计 ----
const count = (st) => rows.filter((r) => r.status === st).length;
const SLOTS = rows.length;
const MISSING = count('MISSING');
const CHECKED = SLOTS - MISSING;
const DIFF = count('DIFF');
const DATE_DIFF = count('DATE_DIFF');
const DATE_UNKNOWN = count('DATE_UNKNOWN');
const RELATIVE_WRONG = count('RELATIVE_WRONG');
const PROTECTED_N = count('PROTECTED');
const OK = count('OK');

const slotTypes = ['BODY_EN', 'BODY_ZH', 'META_EN', 'META_ZH', 'DIRECTORY'];
const byType = Object.fromEntries(slotTypes.map((t) => [t, rows.filter((r) => r.slotType === t).length]));
const coveredPkgs = new Set(rows.filter((r) => r.slotType !== 'DIRECTORY').map((r) => r.package)).size;

// ---- alpha/beta 允许清单 ----
const alphaHits = [];
for (const e of entries) {
  const basis = packuments.get(e.pkg);
  for (const rel of [e.en, e.zh]) {
    const abs = pagePath(rel);
    if (!fs.existsSync(abs)) continue;
    const text = stripTags(fs.readFileSync(abs, 'utf8'));
    const re = new RegExp(`((?:>=|<=|>|<|=|~|\\^)?[0-9]+\\.[0-9]+\\.[0-9]+-(?:alpha|beta)\\.[0-9]+)`, 'g');
    let m;
    while ((m = re.exec(text))) {
      const value = m[1];
      const before = text.slice(Math.max(0, m.index - 90), m.index);
      const after = text.slice(m.index + value.length, m.index + value.length + 40);
      const inPrevClause = /(one day after|the day before|the previous publish was|replacing|up from|前一天是|前一版|,\s*after)\s*$/.test(before);
      const withRange = /^[><=~^]/.test(value);
      let kind = 'STRAY';
      let proof = null;
      if (withRange) {
        // 唯一标准：这段范围必须在该包某个版本的 manifest 里逐字找到
        let found = null;
        if (basis) {
          for (const [v, man] of Object.entries(basis.versions || {})) {
            const blob = JSON.stringify(man.engines || {}) + JSON.stringify(man.peerDependencies || {});
            if (blob.includes(value)) {
              found = v;
              break;
            }
          }
        }
        kind = found ? 'B_MANIFEST' : 'FABRICATED';
        proof = found ? 'manifest[' + found + '].engines/peerDependencies 含 ' + value : '该包所有版本 manifest 里都没有 ' + value;
      } else if (inPrevClause) {
        const known = basis ? Object.keys(basis.time).includes(value) : false;
        kind = known ? 'A_PREV_CLAUSE' : 'FABRICATED';
        proof = known ? 'time[' + value + ']=' + basis.time[value] : 'time 里没有该版本';
      } else {
        // 不带范围符号、也不在从句里：仍给一次 manifest 机会，找不到才算游散
        let found = null;
        if (basis) {
          for (const [v, man] of Object.entries(basis.versions || {})) {
            const blob = JSON.stringify(man.engines || {}) + JSON.stringify(man.peerDependencies || {});
            if (blob.includes(value)) {
              found = v;
              break;
            }
          }
        }
        if (found) {
          kind = 'B_MANIFEST';
          proof = 'manifest[' + found + '].engines/peerDependencies 含 ' + value;
        } else {
          kind = 'STRAY';
          proof = '既不在前一条从句，也不在任何 manifest 的兼容范围里';
        }
      }
      alphaHits.push({ file: rel, package: e.pkg, value, kind, proof, context: (before.slice(-60) + value + after).replace(/\s+/g, ' ').trim() });
    }
  }
}
const ALPHA_STRAY = alphaHits.filter((a) => a.kind === 'STRAY').length;
const ALPHA_FABRICATED = alphaHits.filter((a) => a.kind === 'FABRICATED').length;

// ---- 输出 ----
console.log(`SLOTS: ${SLOTS}  CHECKED: ${CHECKED}  MISSING: ${MISSING}  DIFF: ${DIFF}  DATE_DIFF: ${DATE_DIFF}  ALPHA_STRAY: ${ALPHA_STRAY}  ALPHA_FABRICATED: ${ALPHA_FABRICATED}`);
console.log(`DATE_UNKNOWN: ${DATE_UNKNOWN}  RELATIVE_WRONG: ${RELATIVE_WRONG}  PROTECTED: ${PROTECTED_N}  OK: ${OK}`);
console.log('');
console.log('位置类型：' + slotTypes.map((t) => t + '=' + byType[t]).join('  ') + '  覆盖包数=' + coveredPkgs + '/83');
console.log('');

const selfOk = SLOTS === CHECKED + MISSING && CHECKED === OK + DIFF + DATE_DIFF + RELATIVE_WRONG + DATE_UNKNOWN + PROTECTED_N;
console.log('自洽校验：SLOTS=' + SLOTS + ' vs CHECKED+MISSING=' + (CHECKED + MISSING) + '；CHECKED=' + CHECKED + ' vs 各类之和=' + (OK + DIFF + DATE_DIFF + RELATIVE_WRONG + DATE_UNKNOWN + PROTECTED_N) + ' → ' + (selfOk ? '一致' : '不一致'));
console.log('');

const bad = rows.filter((r) => ['DIFF', 'DATE_DIFF', 'RELATIVE_WRONG', 'DATE_UNKNOWN'].includes(r.status));
if (bad.length) {
  console.log('包名 | 位置 | 站上值 | 期望值 | 口径 | 状态 | 备注');
  for (const r of bad) {
    const note = [r.siteDate ? 'siteDate=' + r.siteDate : '', r.expectedDate ? 'expDate=' + r.expectedDate : '', r.sourceHint ?? '', r.sub ? 'sub=' + r.sub : '']
      .filter(Boolean)
      .join(' ');
    console.log([r.package, r.slotType, r.siteValue, r.expectedValue, r.basis, r.status, note || '-'].join(' | '));
  }
} else {
  console.log('包名 | 位置 | 站上值 | 期望值 | 口径 | 状态 | 备注');
  console.log('0 条');
}
console.log('');

if (PROTECTED_N) {
  console.log('受保护位置（本轮不改）：');
  for (const r of rows.filter((x) => x.status === 'PROTECTED')) {
    console.log([r.package, r.slotType, r.siteValue, r.expectedValue, r.basis].join(' | '));
  }
  console.log('');
}

console.log('ALPHA_BETA 清单（' + alphaHits.length + ' 处）：');
for (const a of alphaHits) {
  console.log('  ' + a.file + ' | ' + a.value + ' | ' + a.kind + ' | ' + a.proof);
}
console.log('');

console.log('日期核对（UTC）：');
const DATE_PROBES = [
  ['@deepseek-ai/dsh-home-paths', '0.2.2-rc.5'],
  ['@deepseek-ai/dsh-home-paths', '0.2.2-rc.4'],
  ['@deepseek-ai/dsh-home-paths', '0.0.1-rc.3'],
  ['@deepseek-ai/dsh-credentials', '0.0.1-rc.1'],
  ['@deepseek-ai/dsh-base', '0.2.0-rc.1'],
];
for (const [pkg, v] of DATE_PROBES) {
  const b = packuments.get(pkg);
  const d = dateOf(b, v);
  console.log('  ' + pkg + '@' + v + ' → ' + (d.date ?? 'DATE_UNKNOWN') + '（来源 ' + d.from + '）');
}
console.log('');

function localDate() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

if (!fs.existsSync(path.join(ROOT, 'artifacts'))) fs.mkdirSync(path.join(ROOT, 'artifacts'), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(rows, null, 2));
// 缓存元数据：check-baseline.mjs 靠 asOf 判断是否超过 7 天，超期强制全量
fs.writeFileSync(
  path.join(ROOT, 'artifacts', 'plugin-versions.meta.json'),
  JSON.stringify(
    {
      asOf: localDate(),
      generatedAt: new Date().toISOString(),
      rows: rows.length,
      slots: SLOTS,
      missing: MISSING,
      diff: DIFF,
      dateDiff: DATE_DIFF,
      alphaStray: ALPHA_STRAY,
      alphaFabricated: ALPHA_FABRICATED,
    },
    null,
    2,
  ),
);
console.log('wrote ' + path.relative(ROOT, OUT) + ' (' + rows.length + ' rows)');

const pass = MISSING === 0 && DIFF === 0 && DATE_DIFF === 0 && RELATIVE_WRONG === 0 && ALPHA_FABRICATED === 0 && selfOk;
if (pass) console.log('结论：全部位置与 registry 一致');
else console.log('结论：存在待处理项，见上表');

if (!DO_FIX) {
  console.log('dry run，未改动任何源文件');
} else {
  const srcLib = path.join(ROOT, 'src', 'lib');
  const notes = [];
  const aByPkg = new Map();
  const bByPkg = new Map();
  for (const r of rows.filter((x) => x.status === 'DIFF')) {
    if (r.basis === BASIS_A) aByPkg.set(r.package, r.expectedValue);
    else {
      if (!bByPkg.has(r.package)) bByPkg.set(r.package, []);
      bByPkg.get(r.package).push(r);
    }
  }

  {
    const fp = path.join(srcLib, 'content-plugins.mjs');
    let t = fs.readFileSync(fp, 'utf8');
    let n = 0;
    for (const e of entries) {
      const exp = aByPkg.get(e.pkg);
      if (!exp) continue;
      const re = new RegExp(`(slug:\\s*'${e.slug}'[^\\n]*?version:\\s*')([^']+)(')`);
      t = t.replace(re, (mm, p1, p2, p3) => {
        if (p2 === exp) return mm;
        n += 1;
        return p1 + exp + p3;
      });
    }
    if (n) {
      fs.writeFileSync(fp, t);
      notes.push('content-plugins.mjs ' + n + ' 处');
    }
  }

  {
    const fp = path.join(srcLib, 'content-community.mjs');
    let t = fs.readFileSync(fp, 'utf8');
    let n = 0;
    for (const [pkg, exp] of aByPkg) {
      const key = '"pkg": "' + pkg + '"';
      const at = t.indexOf(key);
      if (at < 0) continue;
      const stop = t.indexOf('"slug"', at + key.length);
      const end = stop < 0 ? Math.min(t.length, at + 8000) : stop;
      let seg = t.slice(at, end);
      const before = seg;
      seg = seg.replace(/"version":\s*"[^"]+"/, '"version": "' + exp + '"');
      seg = seg.replace(/(\bversion\s+)(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/gi, (mm, p1) => p1 + exp);
      seg = seg.replace(/(当前版本\s*)(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/g, (mm, p1) => p1 + exp);
      if (seg !== before) {
        t = t.slice(0, at) + seg + t.slice(end);
        n += 1;
      }
    }
    if (n) {
      fs.writeFileSync(fp, t);
      notes.push('content-community.mjs ' + n + ' 个条目');
    }
  }

  {
    const fp = path.join(srcLib, 'library-pages.mjs');
    let t = fs.readFileSync(fp, 'utf8');
    let n = 0;
    for (const [pkg, list] of bByPkg) {
      const basis = packuments.get(pkg);
      const e = entries.find((x) => x.pkg === pkg);
      if (!basis?.newest || !e) continue;
      const at = t.indexOf(`'${e.slug}': {`);
      if (at < 0) continue;
      const next = t.indexOf('\n  },', at);
      const end = next < 0 ? t.length : next + 5;
      let seg = t.slice(at, end);
      const before = seg;
      const newDate = dateOf(basis, basis.newest).date;
      const prevDate = dateOf(basis, basis.prevOfNewest).date;
      seg = seg.replace(new RegExp(`(npm publishes\\s+)(${VER})(\\s*\\()(\\d{4}-\\d{2}-\\d{2})(\\))`, 'g'), (mm, p1, p2, p3, p4, p5) => p1 + basis.newest + p3 + newDate + p5);
      seg = seg.replace(new RegExp(`(npm 上最新是\\s*)(${VER})(（)(\\d{4}-\\d{2}-\\d{2})(）)`, 'g'), (mm, p1, p2, p3, p4, p5) => p1 + basis.newest + p3 + newDate + p5);
      if (basis.prevOfNewest) {
        seg = seg.replace(new RegExp(`(the previous publish was\\s+)(${VER})(\\s+on\\s+)(\\d{4}-\\d{2}-\\d{2})`, 'g'), (mm, p1, p2, p3, p4) => p1 + basis.prevOfNewest + p3 + prevDate);
        seg = seg.replace(new RegExp(`(one day after\\s+)(${VER})`, 'g'), (mm, p1, p2) => p1 + basis.prevOfNewest);
        seg = seg.replace(new RegExp(`(,\\s*after\\s+)(${VER})(\\s+on\\s+)(\\d{4}-\\d{2}-\\d{2})`, 'g'), (mm, p1, p2, p3, p4) => p1 + basis.prevOfNewest + p3 + prevDate);
        seg = seg.replace(new RegExp(`(replacing\\s+)(${VER})(\\s+the day before)`, 'g'), (mm, p1, p2, p3) => p1 + basis.prevOfNewest + p3);
        seg = seg.replace(new RegExp(`(up from\\s+)(${VER})(\\s+the day before)`, 'g'), (mm, p1, p2, p3) => p1 + basis.prevOfNewest + p3);
        seg = seg.replace(new RegExp(`(前一版\\s*)(${VER})(（)(\\d{4}-\\d{2}-\\d{2})(）)`, 'g'), (mm, p1, p2, p3, p4, p5) => p1 + basis.prevOfNewest + p3 + prevDate + p5);
        seg = seg.replace(new RegExp(`(前一天是\\s*)(${VER})(（)(\\d{4}-\\d{2}-\\d{2})(）)`, 'g'), (mm, p1, p2, p3, p4, p5) => p1 + basis.prevOfNewest + p3 + prevDate + p5);
        seg = seg.replace(new RegExp(`(前一天是\\s*)(${VER})(?!\\s*（)`, 'g'), (mm, p1, p2) => p1 + basis.prevOfNewest);
      }
      if (seg !== before) {
        t = t.slice(0, at) + seg + t.slice(end);
        n += 1;
      }
    }
    if (n) {
      fs.writeFileSync(fp, t);
      notes.push('library-pages.mjs ' + n + ' 个条目');
    }
  }

  console.log(notes.length ? '已写入：' + notes.join('；') : '没有需要写入的源文件');
}
