// 每周三个数：/plugins/ 收录数、有曝光的页、排名 8–20 且 CTR 偏低的页
// 走本机代理（Clash 127.0.0.1:7897），因为 Node 的 fetch 不读系统代理。
// 用法：node tools/gsc-weekly.mjs [--no-inspect]
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const KEY_PATH = process.env.GSC_KEY ?? `${process.env.USERPROFILE}/.dsh/gsc-key.json`;
const PROXY = process.env.GSC_PROXY ?? 'http://127.0.0.1:7897';
const SITE = 'https://www.dshtoolbox.com/';
const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));

function curl(args) {
  return execFileSync('curl.exe', ['-s', '--max-time', '40', '-x', PROXY, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function jsonOrThrow(text, what) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${what} 返回不是 JSON: ${text.slice(0, 200)}`);
  }
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const claim = {
  iss: key.client_email,
  scope: 'https://www.googleapis.com/auth/webmasters.readonly',
  aud: 'https://oauth2.googleapis.com/token',
  iat: now,
  exp: now + 3600,
};
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(claim)}`;
const signer = crypto.createSign('RSA-SHA256');
signer.update(unsigned);
const jwt = `${unsigned}.${signer.sign(key.private_key, 'base64url')}`;

const tokenRaw = curl([
  '-X', 'POST',
  '-H', 'content-type: application/x-www-form-urlencoded',
  '--data-urlencode', 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer',
  '--data-urlencode', `assertion=${jwt}`,
  'https://oauth2.googleapis.com/token',
]);
const tokenJson = jsonOrThrow(tokenRaw, 'token');
if (!tokenJson.access_token) {
  console.error('取 token 失败:', tokenRaw.slice(0, 400));
  process.exit(1);
}
const token = tokenJson.access_token;

const sitesRaw = curl(['-H', `authorization: Bearer ${token}`, 'https://searchconsole.googleapis.com/webmasters/v3/sites']);
const sites = jsonOrThrow(sitesRaw, 'sites').siteEntry?.map((s) => s.siteUrl) ?? [];
console.log('可访问资源:', JSON.stringify(sites));

const d = (offset) => {
  const t = new Date();
  t.setUTCDate(t.getUTCDate() - offset);
  return t.toISOString().slice(0, 10);
};
const endDate = d(3);
const startDate = d(9);

const qRaw = curl([
  '-X', 'POST',
  '-H', `authorization: Bearer ${token}`,
  '-H', 'content-type: application/json',
  '--data', JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 25000 }),
  `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`,
]);
const q = jsonOrThrow(qRaw, 'searchAnalytics');
const rows = q.rows ?? [];
const withImpr = rows.filter((r) => r.impressions > 0);

console.log(`\n窗口 ${startDate} → ${endDate}`);
console.log(`有曝光的页: ${withImpr.length} / 查询返回 ${rows.length}`);
for (const r of withImpr.sort((a, b) => b.impressions - a.impressions).slice(0, 15)) {
  console.log(
    `  ${r.keys[0].replace('https://www.dshtoolbox.com', '')}  impr=${r.impressions} clicks=${r.clicks} ctr=${(r.ctr * 100).toFixed(1)}% pos=${r.position.toFixed(1)}`,
  );
}

const expected = (p) => (p <= 3 ? 0.12 : p <= 5 ? 0.07 : p <= 10 ? 0.04 : p <= 20 ? 0.02 : 0.01);
const weak = withImpr.filter((r) => r.position >= 8 && r.position <= 20 && r.ctr < expected(r.position) * 0.7);
console.log(`\n需要看标题的页: ${weak.length}`);
for (const r of weak) {
  console.log(`  ${r.keys[0]}  pos=${r.position.toFixed(1)} ctr=${(r.ctr * 100).toFixed(1)}% impr=${r.impressions}`);
}

if (!process.argv.includes('--no-inspect')) {
  const pluginUrls = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(f);
      else if (e.name === 'index.html' && f.includes('/plugins/') && !f.includes('/zh/')) {
        pluginUrls.push('https://www.dshtoolbox.com' + f.replace('dist', '').replace('/index.html', '/'));
      }
    }
  };
  walk('dist/plugins');

  let indexed = 0;
  const byVerdict = {};
  for (const url of pluginUrls) {
    const raw = curl([
      '-X', 'POST',
      '-H', `authorization: Bearer ${token}`,
      '-H', 'content-type: application/json',
      '--data', JSON.stringify({ inspectionUrl: url, siteUrl: SITE }),
      'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
    ]);
    let verdict = 'ERROR';
    try {
      verdict = JSON.parse(raw).inspectionResult?.indexStatusResult?.verdict ?? 'UNKNOWN';
    } catch { /* keep ERROR */ }
    byVerdict[verdict] = (byVerdict[verdict] ?? 0) + 1;
    if (verdict === 'PASS') indexed += 1;
  }
  console.log(`\n/plugins/ 收录: ${indexed} / ${pluginUrls.length}`, JSON.stringify(byVerdict));
}
