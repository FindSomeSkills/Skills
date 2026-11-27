import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** 密钥优先取环境变量，其次取 ~/.dsh/.credentials.yaml（用户级全局规则的指定位置）。 */
function readKey() {
  if (process.env.DEVTO_API_KEY) return process.env.DEVTO_API_KEY.trim();
  const file = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), '.credentials.yaml');
  if (!existsSync(file)) return '';
  const hit = readFileSync(file, 'utf8').match(/^\s*DEVTO_API_KEY\s*:\s*['"]?([^'"\s]+)['"]?\s*$/m);
  return hit ? hit[1] : '';
}

const key = readKey();
if (!key) {
  throw new Error('no DEVTO_API_KEY：放在 ~/.dsh/.credentials.yaml 里一行 DEVTO_API_KEY: <key>，或设环境变量');
}

// 第一参数可以是文章文件，默认还是 prompt-stash 那篇
const articlePath = process.argv[2] ?? 'artifacts/devto-prompt-stash.md';
const raw = readFileSync(articlePath, 'utf8');
const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
if (!m) throw new Error('no front matter');
const meta = Object.fromEntries(
  m[1].split('\n').filter(Boolean).map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  })
);
const article = {
  title: meta.title,
  published: true,
  body_markdown: m[2].trim(),
  tags: (meta.tags || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4),
  canonical_url: meta.canonical_url,
};

const res = await fetch('https://dev.to/api/articles', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'api-key': key },
  body: JSON.stringify({ article }),
});
const text = await res.text();
console.log('status', res.status);
if (res.ok) {
  const j = JSON.parse(text);
  console.log('url', j.url, '| id', j.id);
} else {
  console.log(text.slice(0, 400));
}
