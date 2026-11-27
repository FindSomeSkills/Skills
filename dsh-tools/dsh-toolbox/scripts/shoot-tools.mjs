// 用 Playwright 给七个工具页拍界面图：只截工具区，不带页面外壳。
// 用法：node scripts/shoot-tools.mjs
import { chromium } from 'playwright';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const BASE = 'https://www.dshtoolbox.com';
const OUT = path.resolve('.check/playwright');

const TOOLS = [
  { slug: 'context-budget', path: '/tools/context-budget/' },
  { slug: 'zstd-frame-inspector', path: '/tools/zstd-frame-inspector/' },
  { slug: 'session-purge', path: '/tools/session-purge/' },
  { slug: 'session-index-doctor', path: '/tools/session-index-doctor/' },
  { slug: 'skill-load-audit', path: '/tools/skill-load-audit/' },
  { slug: 'deai-kit', path: '/tools/deai-kit/' },
  { slug: 'sync-hub', path: '/sync-hub/' },
];

await fs.mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1180, height: 900 },
  deviceScaleFactor: 1.5,
  locale: 'en-US',
});
const page = await ctx.newPage();

const ok = [];
const bad = [];

for (const lang of ['en', 'zh']) {
  for (const tool of TOOLS) {
    const prefix = lang === 'zh' ? '/zh' : '';
    const url = `${BASE}${prefix}${tool.path}?demo=1&shot=1`;
    const name = (lang === 'zh' ? 'zh-' : '') + tool.slug + '.png';
    const file = path.join(OUT, name);
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
      // shot 模式已经删掉外壳，这里再等一次布局稳定
      await page.waitForTimeout(600);
      const region = page.locator('[data-tool-region]').first();
      const box = await region.boundingBox();
      if (!box || box.height < 120) throw new Error('工具区太小或没找到：' + JSON.stringify(box));
      // 只截工具区，留 24px 内边距
      await page.screenshot({
        path: file,
        clip: {
          x: Math.max(0, box.x - 24),
          y: Math.max(0, box.y - 20),
          width: Math.min(1130, box.width + 40),
          height: Math.min(box.height + 8, 1300),
        },
      });
      const stat = await fs.stat(file);
      ok.push(`${name} (${Math.round(box.width)}x${Math.round(box.height)} → ${(stat.size / 1024).toFixed(0)}KB)`);
    } catch (e) {
      bad.push(name + ' — ' + e.message.slice(0, 80));
    }
  }
}

await browser.close();

console.log('成功 ' + ok.length + '：');
ok.forEach((n) => console.log('  ' + n));
if (bad.length) {
  console.log('失败 ' + bad.length + '：');
  bad.forEach((n) => console.log('  ✗ ' + n));
  process.exit(1);
}
