import { execFileSync } from 'node:child_process';

const PROXY = 'http://127.0.0.1:7897';
const BASE = 'https://www.dshtoolbox.com';
const PAGES = [
  ['en', '/', 'home'],
  ['zh', '/zh/', 'home'],
  ['en', '/tools/handoff/', 'tool'],
  ['zh', '/zh/tools/handoff/', 'tool'],
  ['en', '/guides/handoff/', 'guide'],
  ['zh', '/zh/guides/handoff/', 'guide'],
];

function fetchUrl(url) {
  try {
    const out = execFileSync('curl.exe', ['-s', '--max-time', '30', '-x', PROXY, '-w', '\n%{http_code}', url], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const idx = out.lastIndexOf('\n');
    return { status: Number(out.slice(idx + 1).trim()), body: out.slice(0, idx) };
  } catch (error) {
    return { status: 0, body: String(error.stdout ?? '') };
  }
}

const fails = [];
const mainOf = (html) => /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
const FORBIDDEN = [
  [/\bLIUY\b/, '本机用户名'],
  [/C:\\Users|C:\/Users/, '本机用户目录'],
  [/Knowledge base/, '本机目录名'],
  [/npm_[A-Za-z0-9]{10,}/, 'npm token'],
  [/\uFFFD/, '乱码'],
];

for (const [lang, path, kind] of PAGES) {
  const { status, body } = fetchUrl(BASE + path);
  if (status !== 200) { fails.push(`${path} HTTP ${status}`); continue; }
  const main = mainOf(body);
  if (!main) { fails.push(`${path} 没有 main`); continue; }

  for (const [re, label] of FORBIDDEN) {
    const hit = re.exec(body);
    if (hit) fails.push(`${path} 命中${label}：${hit[0].slice(0, 24)}`);
  }
  const cn = (main.match(/[\u4e00-\u9fff]/g) || []).length;
  if (lang === 'en' && cn > 0) fails.push(`${path} 英文页含中文 ${cn} 字`);
  if (lang === 'zh' && cn === 0) fails.push(`${path} 中文页没有中文`);
  if ((main.match(/<h1/g) || []).length !== 1) fails.push(`${path} h1 数量异常`);
  if (!/rel="canonical"/.test(body)) fails.push(`${path} 缺 canonical`);
  if (!/<meta name="description"/.test(body)) fails.push(`${path} 缺 description`);

  console.log(`${String(status)}  ${path.padEnd(24)} h2 ${(main.match(/<h2/g) || []).length} · pre ${(main.match(/<pre>/g) || []).length} · img ${(main.match(/<img/g) || []).length} · 中文 ${cn}`);
}

// 外链
const toolPage = fetchUrl(`${BASE}/tools/handoff/`).body;
const external = [...new Set([...toolPage.matchAll(/href="(https:\/\/[^"]+)"/g)].map((m) => m[1]))];
// npmjs.com 对代理/机器人一律 403（Cloudflare 挡 bot），不是链接坏了。
// 真正的凭据是 registry：包在、版本对，页面就不会 404。
const BOT_BLOCKED = /^https:\/\/www\.npmjs\.com\//;
for (const url of external) {
  const { status } = fetchUrl(url);
  const blocked = status === 403 && BOT_BLOCKED.test(url);
  console.log(`外链 ${String(status).padStart(3)}  ${url}${blocked ? '  （npmjs 挡机器人，非死链）' : ''}`);
  if (status !== 200 && !blocked) fails.push(`外链 ${status}：${url}`);
}

// npm 包存在性（registry 才是权威）
{
  const { status, body } = fetchUrl('https://registry.npmjs.org/@mrwilliam%2fdsh-handoff');
  const latest = (() => { try { return JSON.parse(body)['dist-tags'].latest; } catch { return ''; } })();
  console.log(`registry ${status}  latest=${latest}`);
  if (status !== 200 || !latest) fails.push('registry 里查不到包或没有 latest');
}

// 图片
for (const m of toolPage.matchAll(/src="(\/images\/[^"]+)"/g)) {
  const { status } = fetchUrl(BASE + m[1]);
  console.log(`图片 ${status}  ${m[1]}`);
  if (status !== 200) fails.push(`图片 ${status}：${m[1]}`);
}

// 安装提示词
const prompt = /<section class="tool-prompt"[\s\S]*?<pre><code>([\s\S]*?)<\/code><\/pre>/.exec(toolPage)?.[1] ?? '';
const decoded = prompt
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
console.log('\n=== 线上安装提示词 ===');
console.log(decoded.trim() || '(空)');
if (decoded.length < 200) fails.push('安装提示词过短或没渲染');

console.log('');
if (fails.length === 0) console.log('✓ 线上全部通过');
else {
  console.log(`✗ ${fails.length} 项不合格：`);
  fails.forEach((f) => console.log('  - ' + f));
}
