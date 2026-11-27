// 把 GSC「网页」页导出成 CSV 后，按曝光/点击/排名分成三档，给出各自的动作。
// 用法：node scripts/gsc-triage.mjs <export.csv>
// 需要列：网页（或 Page）、曝光（Impressions）、点击（Clicks）、排名（Position，可选）
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('用法：node scripts/gsc-triage.mjs <GSC导出的.csv>');
  process.exit(1);
}

const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter((l) => l.trim());
const rows = lines.map((line) => {
  const cells = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; } else quoted = !quoted;
    } else if (ch === ',' && !quoted) { cells.push(cur); cur = ''; } else cur += ch;
  }
  cells.push(cur);
  return cells;
});

const head = rows.shift().map((c) => c.trim());
const col = (name) => head.findIndex((h) => h.includes(name));
const iPage = col('网页') >= 0 ? col('网页') : col('Page');
const iImp = col('曝光') >= 0 ? col('曝光') : col('展示') >= 0 ? col('展示') : col('Impressions');
const iClick = col('点击') >= 0 ? col('点击') : col('Clicks');
const iPos = (() => {
  const exact = head.indexOf('排名');
  if (exact >= 0) return exact;
  const avg = head.findIndex((h) => h.includes('平均排名') || h.includes('Position'));
  return avg;
})();

const parsed = rows
  .map((c) => ({
    page: c[iPage] || '',
    impressions: Number(String(c[iImp] || '0').replace(/[^\d.]/g, '')) || 0,
    clicks: Number(String(c[iClick] || '0').replace(/[^\d.]/g, '')) || 0,
    position: iPos >= 0 ? Number(String(c[iPos] || '').replace(/[^\d.]/g, '')) || 0 : null,
  }))
  .filter((r) => r.page);

const noImpressions = parsed.filter((r) => r.impressions === 0);
const noRank = parsed.filter((r) => r.impressions >= 10 && r.clicks === 0 && (!r.position || r.position > 20));
const lowCtr = parsed.filter((r) => r.impressions >= 20 && r.position > 0 && r.position <= 20 && r.clicks / r.impressions < 0.02);
const landing = parsed.filter((r) => r.clicks > 0);

const show = (title, list, action) => {
  console.log(`\n## ${title}：${list.length} 条`);
  console.log(`动作：${action}`);
  list.slice(0, 20).forEach((r) => console.log(`  ${r.page}  曝光 ${r.impressions} · 点击 ${r.clicks} · 排名 ${r.position ?? '—'}`));
  if (list.length > 20) console.log(`  …还有 ${list.length - 20} 条`);
};

console.log(`读了 ${parsed.length} 个页面`);
show('有曝光、没点击、排名 20 名外', noRank, '改标题与首屏：把页面在解决什么写进 title 和第一段，别先加内页');
show('排名已进前 20、CTR 低于 2%', lowCtr, '意图匹配：对照前十里排你前面的两页，看它们首屏先回答什么');
show('完全没有曝光', noImpressions, '先查收录与内链，不是改文案；连续两周没有起色就别再往这批页面投时间');
show('已经有点击的落地页', landing, '这些是资产：给它们加内链、加相关工具入口，别动 URL 和标题');
