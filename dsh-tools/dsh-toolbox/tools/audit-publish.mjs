import { readFileSync, existsSync } from 'node:fs';

const ROOT = 'C:/Knowledge base/02-Project/dsh-toolbox/dist';
const PAGES = [
  ['en', 'index.html', 'home'],
  ['zh', 'zh/index.html', 'home'],
  ['en', 'tools/handoff/index.html', 'tool'],
  ['zh', 'zh/tools/handoff/index.html', 'tool'],
  ['en', 'guides/handoff/index.html', 'guide'],
  ['zh', 'zh/guides/handoff/index.html', 'guide'],
];
const fails = [];
const notes = [];
const read = (rel) => readFileSync(`${ROOT}/${rel}`, 'utf8');
const mainOf = (html) => /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';

const FORBIDDEN = [
  [/\bLIUY\b/, '本机用户名'],
  [/C:\\Users|C:\/Users/, '本机用户目录'],
  [/Knowledge base/, '本机目录名'],
  [/npm_[A-Za-z0-9]{10,}/, 'npm token'],
  [/gho_[A-Za-z0-9]{10,}|ghp_[A-Za-z0-9]{10,}/, 'GitHub token'],
  [/DEVTO_API_KEY|CLOUDFLARE_API_TOKEN/, '密钥名'],
  [/&amp;(lt|gt|amp);/, '双重转义'],
  [/\[object Object\]|>undefined<|>NaN</, '渲染异常'],
  [/`n\b/, '字面转义符'],
];

for (const [lang, rel, kind] of PAGES) {
  if (!existsSync(`${ROOT}/${rel}`)) { fails.push(`${rel} 不存在`); continue; }
  const html = read(rel);
  const main = mainOf(html);
  if (!main) fails.push(`${rel} 没有 main`);

  for (const [re, label] of FORBIDDEN) {
    const hit = re.exec(html);
    if (hit) fails.push(`${rel} 命中${label}：${hit[0].slice(0, 30)}`);
  }

  const cn = (main.match(/[\u4e00-\u9fff]/g) || []).length;
  if (lang === 'en' && cn > 0) fails.push(`${rel} 英文页正文含中文 ${cn} 字`);
  if (lang === 'zh' && cn === 0) fails.push(`${rel} 中文页没有中文`);

  const h1 = (main.match(/<h1/g) || []).length;
  if (h1 !== 1) fails.push(`${rel} h1 数量 ${h1}`);

  if (!/<title>[^<]{5,}<\/title>/.test(html)) fails.push(`${rel} 缺 title`);
  if (!/<meta name="description" content="[^"]{20,}/.test(html)) fails.push(`${rel} 缺 description`);
  if (!/rel="canonical"/.test(html)) fails.push(`${rel} 缺 canonical`);

  for (const m of main.matchAll(/<img[^>]*>/g)) {
    const tag = m[0];
    const src = /src="([^"]+)"/.exec(tag)?.[1];
    if (!src || !src.startsWith('/')) continue;
    const file = `${ROOT}${src}`;
    if (!existsSync(file)) { fails.push(`${rel} 图片缺失 ${src}`); continue; }
    const buf = readFileSync(file);
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    const declared = /width="(\d+)"[^>]*height="(\d+)"/.exec(tag);
    if (declared && (Number(declared[1]) !== w || Number(declared[2]) !== h)) {
      fails.push(`${rel} 图片尺寸声明 ${declared[1]}x${declared[2]}，实际 ${w}x${h}（${src}）`);
    }
    if (!/alt="[^"]{10,}"/.test(tag)) fails.push(`${rel} 图片 alt 太短 ${src}`);
  }

  for (const m of main.matchAll(/href="(\/[^"]*)"/g)) {
    const href = m[1].split('#')[0];
    if (href.startsWith('//')) continue;
    const target = href.endsWith('/') ? `${ROOT}${href}index.html` : `${ROOT}${href}`;
    if (!existsSync(target)) fails.push(`${rel} 死链接 ${href}`);
  }

  notes.push(`${rel.padEnd(32)} h2 ${String((main.match(/<h2/g) || []).length).padStart(2)} · pre ${String((main.match(/<pre>/g) || []).length).padStart(2)} · li ${String((main.match(/<li>/g) || []).length).padStart(2)} · img ${(main.match(/<img/g) || []).length}`);
}

const tool = read('tools/handoff/index.html');
for (const [label, re] of Object.entries({
  '安装提示词区块': /Install it with one prompt/,
  'npm 安装命令': /npm i -g @mrwilliam\/dsh-handoff/,
  '升级命令': /@latest/,
  '首次配置': /First run/,
  '排错': /When something goes wrong/,
  '要求与许可': /Requirements and licence/,
  '指南链接': /href="\/guides\/handoff\/"/,
  '源码链接': /dsh-tools\/dsh-handoff/,
})) {
  if (!re.test(tool)) fails.push(`工具页缺：${label}`);
}

const pkg = JSON.parse(readFileSync('C:/Knowledge base/02-Project/dsh-handoff/package.json', 'utf8'));
if (!tool.includes(`v${pkg.version}`)) fails.push(`页面版本号与 package.json(${pkg.version}) 不一致`);

const sm = read('sitemap.xml');
for (const u of ['tools/handoff/', 'guides/handoff/']) {
  if (!sm.includes(u)) fails.push(`sitemap 缺 ${u}`);
}

console.log('=== 逐页统计 ===');
notes.forEach((n) => console.log('  ' + n));
console.log('');
if (fails.length === 0) console.log('✓ 全部通过');
else {
  console.log(`✗ ${fails.length} 项不合格：`);
  fails.forEach((f) => console.log('  - ' + f));
}
