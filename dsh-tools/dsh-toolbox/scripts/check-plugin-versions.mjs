import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const dist = path.join(root, 'dist');
const ZH_NOW = '\u5f53\u524d\u7248\u672c';
const idx = fs.readFileSync(path.join(dist, 'plugins', 'index.html'), 'utf8');
const map = new Map();
const re = /href="\/plugins\/([^"]+?)\/">([^<]+)<\/a>/g;
let m;
while ((m = re.exec(idx))) {
  const p = m[1]; const pkg = m[2].trim();
  if (!pkg || /\s/.test(pkg)) continue;
  const slug = p.split('/').pop();
  if (!map.has(slug)) map.set(slug, { slug, pkg, en: '/plugins/' + p + '/', zh: '/zh/plugins/' + p + '/' });
}
const entries = [...map.values()];
const official = entries.filter((e) => e.pkg.startsWith('@deepseek-ai/')).length;
console.error('PARSE entries=' + entries.length + ' official=' + official + ' community=' + (entries.length - official));
if (entries.length !== 83) { console.error('PARSE FAILED: expected 83, got ' + entries.length); process.exit(1); }
const ver = (html, isZh) => {
  const r = isZh ? new RegExp(ZH_NOW + '\\s*([0-9][0-9A-Za-z.\\-]*)') : /Version\s+([0-9][0-9A-Za-z.\-]*)\s+of/;
  const x = html.match(r);
  return x ? x[1] : null;
};
for (const e of entries) {
  for (const lang of ['en', 'zh']) {
    const p = path.join(dist, e[lang].replace(/^\//, ''), 'index.html');
    try { e[lang + 'Site'] = ver(fs.readFileSync(p, 'utf8'), lang === 'zh'); } catch { e[lang + 'Site'] = null; }
  }
  e.siteVersion = e.zhSite || e.enSite || null;
}
async function getJson(url, tries = 2) {
  for (let i = 0; i < tries; i += 1) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 15000);
    try { const r = await fetch(url, { signal: c.signal, headers: { accept: 'application/json' } }); clearTimeout(t); if (r.status === 404) return { status: 404 }; if (!r.ok) throw new Error('http ' + r.status); return { status: r.status, json: await r.json() }; }
    catch (err) { clearTimeout(t); if (i === tries - 1) return { error: String(err.message || err) }; }
  }
}
const queue = entries.slice();
async function worker() {
  while (queue.length) {
    const e = queue.shift();
    const latest = await getJson('https://registry.npmjs.org/' + encodeURIComponent(e.pkg) + '/latest');
    if (latest.status === 404) { e.status = 'NOT_ON_NPM'; continue; }
    if (!latest.json || !latest.json.version) { e.status = 'NOT_ON_NPM'; e.error = latest.error || 'no version'; continue; }
    e.npmVersion = latest.json.version;
    if (e.siteVersion && e.siteVersion === e.npmVersion) { e.status = 'OK'; continue; }
    e.status = 'DIFF';
    const full = await getJson('https://registry.npmjs.org/' + encodeURIComponent(e.pkg));
    if (full.json && full.json.time && full.json.time[e.npmVersion]) e.npmPublished = String(full.json.time[e.npmVersion]).slice(0, 10);
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
const resolved = entries.filter((e) => e.npmVersion).length;
const missing = entries.filter((e) => e.status === 'NOT_ON_NPM').length;
const diff = entries.filter((e) => e.status === 'DIFF');
fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
fs.writeFileSync(path.join(root, 'artifacts', 'plugin-versions.json'), JSON.stringify(entries, null, 2));
if (resolved < 80) { console.error('NO RESULT: resolved ' + resolved + '/83, network or registry problem'); process.exit(1); }
console.log('PAGES: 166  CHECKED: ' + entries.length + '  MISSING: ' + missing + '  DIFF: ' + diff.length);
for (const e of diff) console.log('DIFF ' + e.pkg + ' site=' + e.siteVersion + ' npm=' + e.npmVersion + ' pub=' + e.npmPublished);
for (const e of entries.filter((x) => x.status === 'NOT_ON_NPM')) console.log('NOT_ON_NPM ' + e.pkg);