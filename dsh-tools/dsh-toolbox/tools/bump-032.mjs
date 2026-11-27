import fs from 'node:fs';
const f = 'src/lib/content-guides-more.mjs';
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('dsh-bus-0.3.1.zip', 'dsh-bus-0.3.2.zip'));
console.log('site bumped');
