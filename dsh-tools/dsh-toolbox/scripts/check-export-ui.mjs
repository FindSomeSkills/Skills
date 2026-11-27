import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const log = readFileSync('C:/Users/LIUY/AppData/Local/dsh21/web.log', 'utf8');
const m = [...log.matchAll(/http:\/\/127\.0\.0\.1:2081\/\?token=([A-Za-z0-9._~-]+)/g)].pop();
const browser = await chromium.launch();
const context = await browser.newContext({ acceptDownloads: true, colorScheme: 'dark' });
const page = await context.newPage();
await page.goto('http://127.0.0.1:2081/?token=' + m[1], { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
const pill = page.locator('[data-dsh-prompt-stash="pill"]');
await pill.click({ force: true });
await page.waitForTimeout(500);
const buttons = await page.evaluate(() =>
  [...document.querySelectorAll('[data-dsh-prompt-stash="panel"] button')].map((b) => b.textContent.trim())
);
console.log('buttons:', JSON.stringify(buttons.slice(-6)));
const exportBtn = page.getByRole('button', { name: /导出|Export/ }).first();
const [download] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), exportBtn.click({ force: true })]);
const path = await download.path();
const data = JSON.parse(readFileSync(path, 'utf8'));
console.log('download name:', download.suggestedFilename());
console.log('entries in file:', data.entries.length, '| version', data.version);
await browser.close();
