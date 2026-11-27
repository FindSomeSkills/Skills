// 把 artifacts/plugin-versions.json 里的 npm 版本回写进内容源。
// 除了顶层 version / updated，也同步正文里的版本号与发布日期：
//   en.desc  "Published as X, version 1.2.3."       -> version 1.2.3
//   en.lead  "Version 1.2.3, last published 2026-11-13."
//   zh.desc  "当前版本 1.2.3。"
//   zh.lead  "当前版本 1.2.3，最后发布 2026-11-13。"
//
// 只升不降：npm 上的版本低于站点现有版本时跳过。@deepseek-ai/* 的公开版本号
// （0.0.1-rc.x）是占位，站点用的是随 DSH 分发的 0.2.2-rc.3，无条件覆盖会把页面降级。
//
// 用法：node scripts/fix-plugin-versions.mjs [--write]
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const write = process.argv.includes('--write');
const rows = JSON.parse(fs.readFileSync(path.join(root, 'artifacts', 'plugin-versions.json'), 'utf8'));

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

const targets = rows.filter((r) => r.status === 'DIFF' && r.npmVersion);
const files = ['src/lib/content-community.mjs'];
const report = [];
let changed = 0;
let skipped = 0;

for (const rel of files) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) continue;
  let text = fs.readFileSync(abs, 'utf8');
  let n = 0;

  for (const r of targets) {
    const key = '"pkg": "' + r.pkg + '"';
    const at = text.indexOf(key);
    if (at < 0) continue;

    const stop = text.indexOf('"slug"', at + key.length);
    const end = stop < 0 ? Math.min(text.length, at + 8000) : stop;
    let seg = text.slice(at, end);
    const before = seg;

    const cur = (seg.match(/"version":\s*"([^"]+)"/) || [])[1];
    if (cur && cmpVersion(r.npmVersion, cur) < 0) {
      skipped += 1;
      report.push('SKIP-DOWN ' + r.pkg + ' npm=' + r.npmVersion + ' site=' + cur);
      continue;
    }

    seg = seg.replace(/"version":\s*"[^"]+"/, '"version": "' + r.npmVersion + '"');
    if (r.npmPublished) seg = seg.replace(/"updated":\s*"[^"]+"/, '"updated": "' + r.npmPublished + '"');

    seg = seg.replace(/(\bversion\s+)(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/gi, (m, head) => head + r.npmVersion);
    seg = seg.replace(/(当前版本\s*)(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/g, (m, head) => head + r.npmVersion);

    if (r.npmPublished) {
      seg = seg.replace(/(last published\s+)\d{4}-\d{2}-\d{2}/g, (m, head) => head + r.npmPublished);
      seg = seg.replace(/(最后发布\s*)\d{4}-\d{2}-\d{2}/g, (m, head) => head + r.npmPublished);
    }

    if (seg !== before) {
      text = text.slice(0, at) + seg + text.slice(end);
      n += 1;
      report.push('FIX ' + r.pkg + ' ' + (cur || '?') + ' -> ' + r.npmVersion);
    }
  }

  if (n) {
    changed += n;
    if (write) fs.writeFileSync(abs, text);
    console.log((write ? 'FILE ' : 'WOULD ') + rel + ' changed=' + n);
  }
}

console.log('DIFF=' + targets.length + ' CHANGED=' + changed + ' SKIPPED=' + skipped);
for (const line of report) console.log(line);
if (!write) console.log('dry run, pass --write to apply');
