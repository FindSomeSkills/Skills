import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const log = readFileSync('C:/Users/LIUY/AppData/Local/dsh21/web.log', 'utf8');
const m = [...log.matchAll(/http:\/\/127\.0\.0\.1:2081\/\?token=([A-Za-z0-9._~-]+)/g)].pop();
const out = process.argv[2] || 'shot';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const page = await context.newPage();
await page.addInitScript(() => {
  try {
    localStorage.setItem('dsh-prompt-stash.pos', JSON.stringify({ right: 24, bottom: 300 }));
  } catch {}
});
await page.goto('http://127.0.0.1:2081/?token=' + m[1], { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
// 其它插件的浮层不进画面
await page.evaluate(() => {
  for (const el of document.querySelectorAll('body div')) {
    const s = getComputedStyle(el);
    if (s.position !== 'fixed' || el.dataset.dshPromptStash) continue;
    if ((el.textContent || '').includes('dsh-todo-bar')) el.style.display = 'none';
  }
});

const pill = page.locator('[data-dsh-prompt-stash="pill"]');
await pill.waitFor({ state: 'visible', timeout: 15000 });
const pillBox = await pill.boundingBox();
await page.screenshot({
  path: `${out}-pill.png`,
  clip: { x: Math.max(0, pillBox.x - 200), y: Math.max(0, pillBox.y - 120), width: 280, height: 190 },
});

await pill.click({ force: true });
const panel = page.locator('[data-dsh-prompt-stash="panel"]');
await panel.waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(400);
// 切到通用档，保证截图里是干净的示例条目
for (const label of ['通用', 'General']) {
  const tab = page.locator('[data-dsh-prompt-stash="panel"] button').filter({ hasText: label });
  if (await tab.count()) {
    await tab.first().click({ force: true });
    await page.waitForTimeout(400);
    break;
  }
}
const box = await panel.boundingBox();
await page.screenshot({
  path: `${out}-panel.png`,
  clip: { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 10), width: box.width + 20, height: box.height + 20 },
});
console.log('saved', `${out}-pill.png`, `${out}-panel.png`);
await browser.close();
