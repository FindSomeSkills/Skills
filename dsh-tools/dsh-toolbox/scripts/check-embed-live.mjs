import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 900, height: 800 } });
await ctx.route('https://example.com/**', (route) =>
  route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html><body style="margin:0;font:16px system-ui;padding:16px">
      <h2>Another site</h2>
      <iframe src="https://www.dshtoolbox.com/tools/context-budget/?embed=1" style="width:100%;height:620px;border:1px solid #ddd" title="Context Budget"></iframe>
    </body></html>`,
  })
);
const page = await ctx.newPage();
await page.goto('https://example.com/');
await page.waitForTimeout(3500);
const frame = page.frames().find((f) => f.url().includes('context-budget'));
console.log('frame loaded:', !!frame, frame ? await frame.evaluate(() => document.querySelectorAll('input').length) : 0, 'inputs');
await page.screenshot({ path: '.check/embed-cross-origin.png' });
await browser.close();
