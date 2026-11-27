import { readFileSync } from 'node:fs';
const key = process.env.DEVTO_API_KEY;
const id = process.argv[2];
if (!key) throw new Error('no DEVTO_API_KEY');
if (!id) throw new Error('usage: node scripts/update-devto.mjs <article-id>');

const raw = readFileSync('artifacts/devto-prompt-stash.md', 'utf8').replace(/\r\n/g, '\n');
const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
if (!m) throw new Error('no front matter');
const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map((l) => {
  const i = l.indexOf(':');
  return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
}));
const article = {
  title: meta.title,
  body_markdown: m[2].trim(),
  tags: (meta.tags || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4),
  canonical_url: meta.canonical_url,
};
const res = await fetch('https://dev.to/api/articles/' + id, {
  method: 'PUT',
  headers: { 'content-type': 'application/json', 'api-key': key },
  body: JSON.stringify({ article }),
});
const text = await res.text();
console.log('status', res.status);
if (res.ok) { const j = JSON.parse(text); console.log('url', j.url); } else console.log(text.slice(0, 300));
