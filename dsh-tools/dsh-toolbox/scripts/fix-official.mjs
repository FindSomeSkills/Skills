import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const rows = JSON.parse(fs.readFileSync(path.join(root, 'artifacts', 'plugin-versions.json'), 'utf8'));

// 只升不降：npm 上 @deepseek-ai/* 的公开版本号是占位（0.0.1-rc.x），
// 站点用的是随 DSH 分发的版本，低于站点的一律跳过。
function cmpVersion(a, b) {
  const pa = String(a).split(/[.-]/);
  const pb = String(b).split(/[.-]/);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const x = pa[i] ?? '0';
    const y = pb[i] ?? '0';
    const nx = parseInt(x, 10);
    const ny = parseInt(y, 10);
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) {
      if (nx !== ny) return nx < ny ? -1 : 1;
      continue;
    }
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

const targets = rows.filter(
  (r) =>
    r.status === 'DIFF' &&
    r.npmVersion &&
    r.pkg.startsWith('@deepseek-ai/') &&
    (!r.siteVersion || cmpVersion(r.npmVersion, r.siteVersion) > 0),
);
const dir = path.join(root, 'src', 'lib');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs'));
let changed = 0;
for (const f of files) {
  const abs = path.join(dir, f);
  let t = fs.readFileSync(abs, 'utf8');
  let n = 0;
  for (const r of targets) {
    const i = t.indexOf(r.pkg);
    if (i < 0) continue;
    const seg = t.slice(Math.max(0, i - 400), i + 400);
    const old = r.siteVersion;
    if (!old || !seg.includes(old)) continue;
    const before = t;
    t = t.slice(0, Math.max(0, i - 400)) + seg.split(old).join(r.npmVersion) + t.slice(i + 400);
    if (t !== before) { n += 1; changed += 1; console.log('FIX ' + f + ' ' + r.pkg + ' ' + old + '->' + r.npmVersion); }
  }
  if (n) fs.writeFileSync(abs, t);
}
console.log('OFFICIAL_CHANGED=' + changed + ' of ' + targets.length);