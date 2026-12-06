#!/usr/bin/env node
// 看「有没有真人真的在装我们的东西」。
//
// 能测的只有两样：npm 的 tarball 下载次数，和 GitHub 上的公开关注度。
// 两者都不能证明「有人在使用」——下载可能是镜像、CI、爬虫，甚至是我们自己装机。
// 所以这个脚本不报「用户数」，只给可核对的原始序列 + 几条判据，结论留给人。
//
// 用法：
//   node scripts/popularity.mjs              近 30 天，含竞品对照
//   node scripts/popularity.mjs --days 7
//   node scripts/popularity.mjs --json
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const DAYS = Number(flag('days', 30));
const AS_JSON = args.includes('--json');

const OURS = [
  { pkg: '@mrwilliam/dsh-handoff', label: 'dsh-handoff（会话跨机搬运）', repo: 'FindSomeSkills/Skills' },
];

// 对照：同类的真实使用曲线，用来判断我们这点数字算不算「有人」
const BENCH = [
  { pkg: 'dsh-offpeak-guard', label: '峰谷守卫（同类，下载最高）' },
  { pkg: 'dsh-peak-reminder', label: '峰谷提醒' },
  { pkg: 'dsh-peak', label: '峰谷徽标' },
];

const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const dayBack = (n) => {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
};

async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'dsh-toolbox-popularity' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (i === tries - 1) return { error: String(error.message ?? error) };
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return { error: 'unreachable' };
}

async function npmSeries(pkg) {
  const from = iso(dayBack(DAYS));
  const to = iso(today);
  const j = await getJson(`https://api.npmjs.org/downloads/range/${from}:${to}/${pkg.replace('/', '%2F')}`);
  if (j.error || !j.downloads) return { pkg, days: [], error: j.error ?? 'no data' };
  return { pkg, days: j.downloads.map((d) => ({ day: d.day, n: d.downloads })) };
}

function stats(series) {
  if (!series.days.length) return null;
  const ns = series.days.map((d) => d.n);
  const first = series.days[0].day;

  // 找到第一次出现下载的那天；前面全是 0 的日子不算「发布后没下载」，那只是还没发布
  const firstIdx = ns.findIndex((n) => n > 0);
  const publishSpike = series.days.filter((d) => d.n >= 100).map((d) => d.day);

  // 自分发噪声：发布那天与之后两天（我们自己装机、镜像抓 tarball）
  const steadyFrom = firstIdx >= 0 ? Math.min(firstIdx + 3, ns.length) : ns.length;
  const steady = ns.slice(steadyFrom);
  const steadyDays = series.days.slice(steadyFrom);

  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const median = (a) => {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
  };
  const isWeekend = (day) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
  const weekend = steadyDays.filter((d) => isWeekend(d.day));
  const weekdays = steadyDays.filter((d) => !isWeekend(d.day));
  const avg = (a) => (a.length ? sum(a.map((d) => d.n)) / a.length : 0);
  const identical = steady.filter((n, i) => i > 0 && n === steady[i - 1] && n > 0).length;
  return {
    first,
    firstSeen: firstIdx >= 0 ? series.days[firstIdx].day : null,
    total: sum(ns),
    steadyDays: steady.length,
    medianSteady: median(steady),
    avgWeekday: Number(avg(weekdays).toFixed(1)),
    avgWeekend: Number(avg(weekend).toFixed(1)),
    identicalRuns: identical,
    publishSpike,
  };
}

function verdict(s) {
  if (!s) return '没有数据';
  if (s.total < 10) return '数据太少，看不出东西';
  if (s.steadyDays === 0) return '刚发布，还没有稳态数据';
  if (s.medianSteady < 3) return '发布后基本没有持续下载';
  if (s.identicalRuns >= 4) return '多天数字完全相同，像镜像或爬虫在扫';
  if (s.avgWeekend > 0 && s.avgWeekday > 0 && s.avgWeekend / s.avgWeekday > 0.7) return '工作日与周末差不多，机器流量嫌疑大';
  return '有持续的按天安装，工作日高于周末，像真人在装';
}

const spark = (ns) => {
  const chars = ' ▁▂▃▄▅▆▇█';
  const max = Math.max(...ns, 1);
  return ns.map((n) => chars[Math.min(8, Math.round((n / max) * 8))]).join('');
};

const out = { generatedAt: new Date().toISOString(), windowDays: DAYS, ours: [], benchmark: [], notes: [] };

console.log(`\n窗口：近 ${DAYS} 天（${iso(dayBack(DAYS))} → ${iso(today)}）\n`);

for (const item of OURS) {
  const series = await npmSeries(item.pkg);
  const s = stats(series);
  out.ours.push({ ...item, series: series.days, stats: s, verdict: verdict(s) });
  console.log(`■ ${item.label}  ${item.pkg}`);
  if (!s) {
    console.log(`  查不到数据（${series.error ?? '包可能还没发布'}）\n`);
    continue;
  }
  console.log(`  首次出现 ${s.first} · 窗口内合计 ${s.total}`);
  console.log(`  日序列 ${spark(series.days.map((d) => d.n))}  ${series.days.map((d) => d.n).join(' ')}`);
  console.log(`  首次有下载 ${s.firstSeen ?? '无'} · 去掉发布三天后剩 ${s.steadyDays} 天`);
  console.log(`  稳态中位数 ${s.medianSteady}/天 · 工作日均 ${s.avgWeekday} · 周末均 ${s.avgWeekend} · 相同的连续天数 ${s.identicalRuns}`);
  if (s.publishSpike.length) console.log(`  百次以上的一天：${s.publishSpike.join('、')}（发布当天基本是我们自己装机与镜像抓取）`);
  console.log(`  判断：${out.ours.at(-1).verdict}\n`);
}

console.log('── 对照：同类插件的真实曲线 ──');
for (const item of BENCH) {
  const series = await npmSeries(item.pkg);
  const s = stats(series);
  out.benchmark.push({ ...item, stats: s });
  if (!s) {
    console.log(`  ${item.label.padEnd(28)} 查不到`);
    continue;
  }
  console.log(`  ${item.label.padEnd(28)} 中位 ${String(s.medianSteady).padStart(3)}/天  工作日 ${String(s.avgWeekday).padStart(5)}  周末 ${String(s.avgWeekend).padStart(5)}  ${spark(series.days.map((d) => d.n))}`);
}

// GitHub 公开关注度
console.log('\n── GitHub 公开关注度 ──');
for (const item of OURS) {
  const repo = await getJson(`https://api.github.com/repos/${item.repo}`);
  if (repo.error || repo.message) {
    console.log(`  ${item.repo}：${repo.message ?? repo.error}`);
    continue;
  }
  console.log(`  ${item.repo}  ★${repo.stargazers_count}  fork ${repo.forks_count}  watch ${repo.subscribers_count}  issue ${repo.open_issues_count}  最后推送 ${repo.pushed_at.slice(0, 10)}`);
  out.notes.push(`GitHub ${item.repo}: ★${repo.stargazers_count}`);
}

console.log('\n── 这个脚本量不到什么 ──');
console.log('  · 网站访问：dshtoolbox.com 没有装 Web Analytics，Cloudflare 上也没有它的 zone，取不到');
console.log('  · 插件安装：从 GitHub 或本地目录装的不会经过 npm，完全看不见');
console.log('  · 真人与机器的区分：下载计数不区分来源，镜像同步、CI、爬虫都算一次');

const outDir = join(process.cwd(), 'artifacts');
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, 'popularity.json');
writeFileSync(outFile, JSON.stringify(out, null, 2), 'utf8');
console.log(`\n原始序列已存 ${outFile}`);

if (AS_JSON) console.log(JSON.stringify(out, null, 2));
