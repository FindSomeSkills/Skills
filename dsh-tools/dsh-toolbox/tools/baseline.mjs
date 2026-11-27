// Capture production baseline: status, title, h1, canonical, hreflang, robots meta.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const BASE = 'https://www.dshtoolbox.com';
const pages = [
  '/',
  '/zh/',
  '/guides/errors/messages-transport-failed/',
  '/zh/guides/errors/messages-transport-failed/',
  '/guides/errors/corepack-command-not-found/',
  '/zh/guides/errors/corepack-command-not-found/',
  '/guides/install/',
  '/zh/guides/install/',
  '/guides/desktop/',
  '/zh/guides/desktop/',
  '/guides/android/',
  '/zh/guides/android/',
  '/plugins/',
  '/zh/plugins/',
  '/plugins/conflicts/',
  '/sync-hub/',
  '/zh/sync-hub/',
  '/tools/session-purge/',
  '/tools/session-index-doctor/',
  '/tools/context-budget/',
  '/tools/zstd-frame-inspector/',
  '/tools/skill-load-audit/',
  '/tools/deai-kit/',
];

const get = (url) =>
  execFileSync('curl.exe', ['-s', '-L', '--max-time', '30', '-w', '\n@@%{http_code}', url], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });

const rows = [];
for (const path of pages) {
  let code = '000';
  let html = '';
  try {
    const raw = get(BASE + path);
    const idx = raw.lastIndexOf('@@');
    code = raw.slice(idx + 2).trim();
    html = raw.slice(0, idx);
  } catch {}

  const pick = (re) => (html.match(re) || [])[1] ?? '';
  rows.push({
    path,
    code,
    title: pick(/<title>([^<]*)<\/title>/),
    h1: pick(/<h1[^>]*>([\s\S]*?)<\/h1>/).replace(/<[^>]+>/g, '').trim(),
    canonical: pick(/<link rel="canonical" href="([^"]+)"/),
    hreflang: [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]}=${m[2]}`),
    robots: pick(/<meta name="robots" content="([^"]+)"/),
    bytes: html.length,
  });
  console.log(`${code}  ${path.padEnd(56)} ${rows.at(-1).title.slice(0, 50)}`);
}

const sitemap = execFileSync('curl.exe', ['-s', '--max-time', '30', `${BASE}/sitemap.xml`], { encoding: 'utf8' });
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log(`\nsitemap URLs: ${locs.length}`);

const notFound = execFileSync('curl.exe', ['-s', '-o', 'NUL', '-w', '%{http_code}', '--max-time', '20', `${BASE}/this-path-does-not-exist-${Date.now()}`], { encoding: 'utf8' });
console.log(`random 404: ${notFound}`);

const apex = execFileSync('curl.exe', ['-s', '-o', 'NUL', '-w', '%{http_code} %{redirect_url}', '--max-time', '20', 'https://dshtoolbox.com/'], { encoding: 'utf8' });
console.log(`apex: ${apex}`);

fs.writeFileSync('docs/baseline-2026-11-21.json', JSON.stringify({ capturedAt: new Date().toISOString(), deployment: '5db68fb6-f0ed-4669-8bd8-930b8ad5263c', pages: rows, sitemapCount: locs.length, sitemap: locs, random404: notFound, apex }, null, 2));
