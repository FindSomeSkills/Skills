import fs from 'node:fs';

const patch = (file, pairs) => {
  let s = fs.readFileSync(file, 'utf8');
  let hit = 0;
  for (const [from, to] of pairs) {
    if (!s.includes(from)) { console.log('未命中:', file, '::', from.slice(0, 40)); continue; }
    s = s.replace(from, to); hit += 1;
  }
  fs.writeFileSync(file, s);
  console.log('patched', file, hit + ' 处');
};

patch('src/lib/content-guides-more.mjs', [
  [
    "'附件只记文件名、发送端的路径和哈希；256 KB 以内的文件可以选择一起带过去，按内容哈希只存一份，对端用 `get` 取回。',",
    "'附件只记文件名和哈希；要把发送端的路径也带上，加 `--with-paths`。256 KB 以内的文件可以一起带过去，按内容哈希只存一份，对端用 `get` 取回。',",
  ],
  [
    "'Attachments are recorded as a name, a path on the sender and a hash. Files up to 256 KB can also be carried inline, stored once under their hash, and pulled back with `get`.',",
    "'Attachments are recorded as a name and a hash; add `--with-paths` when you also want the sender file path. Files up to 256 KB can travel inline, stored once under their hash, and pulled back with `get`.',",
  ],
]);

patch('C:/Knowledge base/02-Project/dsh-sync-hub/docs/bus/README.md', [
  [
    '- 附件只记路径与哈希，避免把本机文件内容意外推上远端',
    '- 附件只记文件名与哈希；要路径就显式 `--with-paths`。文件内容默认不推上远端',
  ],
]);
