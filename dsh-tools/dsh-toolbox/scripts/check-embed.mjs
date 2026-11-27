import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 900, height: 760 } })).newPage();
const html = `<!doctype html><html><body style="margin:0;font-family:system-ui">
<h2 style="font:600 18px system-ui;padding:16px 16px 0">A tutorial page</h2>
<p style="padding:0 16px">Here is the tool, embedded:</p>
<iframe src="http://127.0.0.1:4321/tools/context-budget/?embed=1" style="width:100%;height:620px;border:0" title="Context Budget"></iframe>
</body></html>`;
await page.setContent(html);
await page.waitForTimeout(2500);
const frame = page.frames().find((f) => f.url().includes('context-budget'));
const state = await frame.evaluate(() => ({
  header: getComputedStyle(document.querySelector('header.site')).display,
  footer: getComputedStyle(document.querySelector('footer.site')).display,
  h1: getComputedStyle(document.querySelector('.tool-region > h1')).display,
  embedBlock: document.querySelector('.embed-block') ? getComputedStyle(document.querySelector('.embed-block')).display : 'none',
  bodyH: document.body.scrollHeight,
}));
console.log(JSON.stringify(state));
await page.screenshot({ path: '.check/embed-preview.png' });
await browser.close();
