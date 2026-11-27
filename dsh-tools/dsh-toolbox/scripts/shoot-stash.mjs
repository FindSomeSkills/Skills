import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const log = readFileSync('C:/Users/LIUY/AppData/Local/dsh21/web.log', 'utf8');
const m = [...log.matchAll(/http:\/\/127\.0\.0\.1:2081\/\?token=([A-Za-z0-9._~-]+)/g)].pop();
if (!m) throw new Error('no token in log');
const url = 'http://127.0.0.1:2081/?token=' + m[1];

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, colorScheme: 'dark' })).newPage();
await page.addInitScript(() => {
  // Move the pocket up so the shot is not sitting on top of another plugin's card.
  try {
    localStorage.setItem('dsh-prompt-stash.pos', JSON.stringify({ right: 24, bottom: 430 }));
  } catch {}
});
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);

// Hide every other plugin's floating card so only this tool is in frame.
await page.evaluate(() => {
  for (const el of document.querySelectorAll('body div')) {
    const s = getComputedStyle(el);
    if (s.position !== 'fixed' || el.dataset.dshPromptStash) continue;
    if ((el.textContent || '').includes('dsh-todo-bar')) el.style.display = 'none';
  }
});

const pill = page.locator('[data-dsh-prompt-stash="pill"]');
await pill.waitFor({ state: 'visible', timeout: 15000 });
await pill.click({ force: true });
const panel = page.locator('[data-dsh-prompt-stash="panel"]');
await panel.waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(500);

const query = process.argv[3];
if (query) {
  const box = page.locator('[data-dsh-prompt-stash="panel"] input[type="text"], [data-dsh-prompt-stash="panel"] input').first();
  await box.fill(query);
  await page.waitForTimeout(400);
}

const pb = await panel.boundingBox();
const pad = 0;
await page.screenshot({
  path: process.argv[2],
  clip: { x: Math.max(0, pb.x - pad), y: Math.max(0, pb.y - pad), width: pb.width + pad * 2, height: pb.height + pad * 2 },
});
console.log('saved', process.argv[2], Math.round(pb.width + pad * 2) + 'x' + Math.round(pb.height + pad * 2));
await browser.close();
