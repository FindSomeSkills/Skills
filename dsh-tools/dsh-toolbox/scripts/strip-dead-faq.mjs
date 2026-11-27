// 移除 content-community.mjs 里从不参与渲染的 faq 字段。
// 依据：community-render.mjs:192 用 faqFor() 的结果整段覆盖 out[lang].faq，
// 没有任何代码读 page.en.faq / page.zh.faq。
// 用法：node scripts/strip-dead-faq.mjs          打印将删除的块数
//       node scripts/strip-dead-faq.mjs --write  真正写入
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const target = path.join(root, 'src', 'lib', 'content-community.mjs');
const write = process.argv.includes('--write');
const src = fs.readFileSync(target, 'utf8');
const marker = '"faq": [';

const blocks = [];
let i = 0;
while (true) {
  const k = src.indexOf(marker, i);
  if (k < 0) break;
  let depth = 0;
  let j = k + marker.length - 1;
  let inStr = false;
  let esc = false;
  for (; j < src.length; j += 1) {
    const c = src[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === '[') depth += 1;
    else if (c === ']') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  if (j >= src.length) throw new Error('unterminated faq block at offset ' + k);
  let end = j + 1;
  if (src[end] === ',') end += 1;
  let start = k;
  while (start > 0 && (src[start - 1] === ' ' || src[start - 1] === '\t')) start -= 1;
  if (src[start - 1] === '\n') start -= 1;
  const line = src.slice(0, k).split('\n').length;
  blocks.push({ start, end, line });
  i = end;
}

console.log('faq blocks found:', blocks.length);
if (!write) {
  console.log('sample lines:', blocks.slice(0, 5).map((b) => b.line).join(', '));
  console.log('dry run, pass --write to apply');
  process.exit(0);
}

let out = src;
for (let x = blocks.length - 1; x >= 0; x -= 1) {
  out = out.slice(0, blocks[x].start) + out.slice(blocks[x].end);
}
const blankRuns = (out.match(/\n[ \t]*\n[ \t]*\n/g) || []).length;
fs.writeFileSync(target, out);
console.log('removed:', blocks.length, 'blank runs left:', blankRuns);
console.log('bytes', src.length, '->', out.length);
