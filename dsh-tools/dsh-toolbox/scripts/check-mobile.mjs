import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
await page.goto('https://www.dshtoolbox.com/guides/errors/corepack-command-not-found/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const m = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  innerW: window.innerWidth,
  overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
  para: getComputedStyle(document.querySelector('p')).fontSize,
  pre: document.querySelector('pre') ? getComputedStyle(document.querySelector('pre')).fontSize : null,
}));
console.log(JSON.stringify(m));
await page.screenshot({ path: '.check/mobile-error-guide.png', fullPage: false });
await browser.close();
