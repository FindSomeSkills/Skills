// 隔离验证：临时 hub + 合成 home，跑 pair → sync → 重复 sync，再试 pair 不带 --home 的报错
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const root = 'C:/Knowledge base/02-Project/dsh-sync-hub';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dshsync-test-'));
const home = path.join(tmp, 'home');
const data = path.join(tmp, 'hubdata');
fs.mkdirSync(path.join(home, 'sessions'), { recursive: true });
fs.mkdirSync(path.join(home, 'storages'), { recursive: true });
fs.writeFileSync(path.join(home, 'storages', 'workspace.json'), JSON.stringify({ items: [] }));
fs.writeFileSync(path.join(home, 'sessions', 'session-demo.jsonl.zstd'), Buffer.from('demo'));

const hub = spawn('node', ['src/hub/server.mjs'], {
  cwd: root,
  env: { ...process.env, DSHSYNC_DATA: data, PORT: '4399', HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let hubOut = '';
hub.stdout.on('data', (b) => { hubOut += b.toString(); });
hub.stderr.on('data', (b) => { hubOut += b.toString(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1200);

const url = (hubOut.match(/http:\/\/127\.0\.0\.1:\d+/) || ['http://127.0.0.1:4399'])[0];
console.log('hub:', url, '| tmp:', tmp);

const run = (args) => {
  try {
    return { code: 0, out: execFileSync('node', ['src/agent/cli.mjs', ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, HOME: tmp, USERPROFILE: tmp } }) };
  } catch (e) {
    return { code: e.status ?? 1, out: (e.stdout || '') + (e.stderr || '') };
  }
};

const codeRes = run(['code', '--hub', url]);
const pairCode = (codeRes.out.match(/一次性配对码:\s*([A-Za-z0-9]+)/) || [])[1];
console.log('pair code:', pairCode);

const pair = run(['pair', '--hub', url, '--code', pairCode, '--home', home, '--name', 'test-box']);
console.log('pair:', pair.code, pair.out.trim().split('\n').slice(-2).join(' | '));

const sync1 = run(['sync', '--hub', url, '--home', home]);
console.log('sync1:', sync1.code, (sync1.out.match(/"uploaded":\s*\d+|"downloaded":\s*\d+/g) || []).join(' '));

const sync2 = run(['sync', '--hub', url, '--home', home]);
console.log('sync2:', sync2.code);

const noHome = run(['pair', '--hub', url, '--code', '000000']);
console.log('pair without --home:', noHome.code, noHome.out.includes('pair 需要 --home'));

hub.kill();
fs.rmSync(tmp, { recursive: true, force: true });
