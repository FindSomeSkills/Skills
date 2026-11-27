import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
await page.goto('http://127.0.0.1:4321/feedback/?tool=DSH%20Prompt%20Pocket', { waitUntil: 'networkidle' });
const selected = await page.evaluate(() => document.querySelector('select[name="tool"]').value);
await page.fill('textarea[name="actual"]', 'The dot disappeared after I refreshed the page.');
await page.fill('textarea[name="expected"]', 'It should stay in the corner.');
const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('button[type="submit"]')]);
const url = popup.url();
await popup.close();
console.log('selected tool:', selected);
console.log('popup host:', new URL(url).host);
console.log('raw url:', url.slice(0, 300));
const q = new URL(url).searchParams;
console.log('title:', q.get('title'));
console.log('body:', (q.get('body') || '').slice(0, 80));

await browser.close();
