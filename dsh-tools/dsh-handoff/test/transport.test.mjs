/**
 * 中转目录与重启脚本的自测。
 *
 * 重启脚本只断言生成内容，不执行：真正的执行验证在真机上做过（见 README「已验证」），
 * 那一步会真的停服务、导入、拉起，不适合放进单测。
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  createTicket, listDevices, listSent, listTickets, markSeen, markTaken, readSeen, recordSeenDevice,
} from '../src/mailbox.mjs';
import { buildReceiveScript, detectHostPid, readLastResult } from '../src/restart.mjs';
import { readConfig, writeConfig } from '../src/config.mjs';
import { probeLiveDsh } from '../src/probe.mjs';

function tmp(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

test('中转目录：投递、别人能看见、自己看不见、标记后消失', () => {
  const mailbox = tmp('mailbox-');
  mkdirSync(join(mailbox, 'outbox'), { recursive: true });

  // A 投递
  const ticket = createTicket({
    mailboxDir: mailbox,
    device: 'device-a',
    sessionIds: ['session-1'],
    fill: (dir) => {
      writeFileSync(join(dir, 'manifest.json'), '{"format":"dsh-handoff-bundle"}');
    },
  });

  // A 自己看不到自己的票
  assert.equal(listTickets({ mailboxDir: mailbox, device: 'device-a' }).length, 0);

  // B 看得到
  const seenByB = listTickets({ mailboxDir: mailbox, device: 'device-b' });
  assert.equal(seenByB.length, 1);
  assert.equal(seenByB[0].from, 'device-a');
  assert.equal(seenByB[0].id, ticket.id);

  // 定向票：发给别人时，第三方看不到
  const targeted = createTicket({
    mailboxDir: mailbox, device: 'device-a', to: 'device-c', sessionIds: ['session-2'], fill: (dir) => {
      writeFileSync(join(dir, 'manifest.json'), '{}');
    },
  });
  // 广播票谁都看得见，所以 C 看到两张：广播 + 指名给它的
  assert.equal(listTickets({ mailboxDir: mailbox, device: 'device-b' }).length, 1);
  assert.equal(listTickets({ mailboxDir: mailbox, device: 'device-c' }).length, 2);

  // 标记后 B 也看不到
  markSeen(mailbox, ticket.id);
  markSeen(mailbox, targeted.id);
  assert.deepEqual(readSeen(mailbox).sort(), [ticket.id, targeted.id].sort());
  assert.equal(listTickets({ mailboxDir: mailbox, device: 'device-b' }).length, 0);
});

test('中转目录：半截的票（没有 envelope）跳过，不炸', () => {
  const mailbox = tmp('mailbox-half-');
  const half = join(mailbox, 'outbox', 'device-a', '20260101000000-deadbeef');
  mkdirSync(half, { recursive: true });
  writeFileSync(join(half, 'manifest.json'), '{}');
  assert.equal(listTickets({ mailboxDir: mailbox, device: 'device-b' }).length, 0);
});

test('配置：默认值 + 覆盖 + 落盘', () => {
  const home = tmp('conf-');
  const base = readConfig(home);
  assert.equal(typeof base.device, 'string');
  assert.ok(base.device.length > 0);
  assert.equal(base.port, 2081);

  writeConfig(home, { device: 'my-pc', port: 2199, restart: 'manual' });
  const after = readConfig(home);
  assert.equal(after.device, 'my-pc');
  assert.equal(after.port, 2199);
  assert.equal(after.restart, 'manual');
  assert.ok(JSON.parse(readFileSync(join(home, 'handoff', 'config.json'), 'utf8')).device === 'my-pc');
});

test('重启脚本：该有的都在，路径带空格也不散架', () => {
  const home = 'C:\\Users\\Liu Yan\\.dsh';
  const body = buildReceiveScript({
    home,
    bundleDir: 'C:\\tmp\\ticket dir',
    mapPath: 'C:\\tmp\\map.json',
    port: 2081,
    startCommand: ['schtasks', '/run', '/tn', 'DSH021-Web'],
    nodeBin: 'C:\\Program Files\\nodejs\\node.exe',
    binPath: 'C:\\Knowledge base\\02-Project\\dsh-handoff\\bin\\dsh-handoff.mjs',
    scriptPath: 'C:\\tmp\\x.cmd',
    ticketId: '20260101000000-abc',
  });

  // 停：按端口找进程再杀整棵树
  assert.match(body, /netstat -ano \^| findstr \/c:":2081"/);
  assert.match(body, /taskkill \/PID !PID! \/T \/F/);
  // 导入：带 home、映射，并且是 --yes
  assert.match(body, /apply .*--home "C:\\Users\\Liu Yan\\\.dsh" --map "C:\\tmp\\map\.json" --yes/);
  // 导入后先写一份中间结果，启动卡住也不会什么都没有
  assert.match(body, /status=applied/);
  // 拉起必须脱离，否则脚本会卡在启动命令上
  assert.match(body, /start "" \/b schtasks \/run \/tn DSH021-Web/);
  // 成功了写 ok + http，并删掉自己这个任务
  assert.match(body, /status=ok/);
  assert.match(body, /schtasks \/delete \/tn "DSH-Handoff-Receive" \/f/);
  // 登记票号的收尾命令在
  assert.match(body, /__finish --home .* --ticket 20260101000000-abc --apply-exit !APPLYCODE!/);
});

test('进程探测是三态：找到 / 没找到 / 不知道', () => {
  // 端口 0 = 不做探测，返回 null（明确的"没有"）
  assert.equal(detectHostPid(0), null);
  // 一个几乎不可能被占用的端口 → null，不是 undefined
  assert.equal(detectHostPid(59999), null);
  // 本机 2081 有服务时应该是数字；没有服务时是 null。两种都算探测成功。
  const pid = detectHostPid(2081);
  assert.ok(pid === null || typeof pid === 'number', `2081 探测结果应为 number|null，实际 ${pid}`);
  assert.notEqual(pid, undefined, '探测失败才会是 undefined，本机不该出现');
});

test('读上一次接收结果', () => {
  const home = tmp('result-');
  mkdirSync(join(home, 'handoff'), { recursive: true });
  writeFileSync(join(home, 'handoff', 'last-receive.json'), 'status=ok\r\nticket=abc\r\napplyExit=0\r\nhttp=401\r\n');
  const result = readLastResult(home);
  assert.equal(result.status, 'ok');
  assert.equal(result.ticket, 'abc');
  assert.equal(result.http, '401');
});

test('设备记录：谁来过、什么时候', () => {
  const mailbox = tmp('mb-dev-');
  mkdirSync(join(mailbox, 'outbox'), { recursive: true });
  assert.deepEqual(listDevices(mailbox), []);
  recordSeenDevice(mailbox, 'pc-a');
  recordSeenDevice(mailbox, 'mac-b');
  const names = listDevices(mailbox).map((item) => item.name);
  assert.deepEqual(names, ['mac-b', 'pc-a']);
  assert.ok(listDevices(mailbox).every((item) => typeof item.lastSeen === 'string' && item.lastSeen.includes('T')));
  // 坏文件不炸
  writeFileSync(join(mailbox, 'devices.json'), '{oops');
  assert.deepEqual(listDevices(mailbox), []);
});

test('回执：收下之后发送方能看到「已被谁接收」', () => {
  const mailbox = tmp('mb-rcpt-');
  mkdirSync(join(mailbox, 'outbox'), { recursive: true });
  const ticket = createTicket({
    mailboxDir: mailbox, device: 'pc-a', sessionIds: ['session-1'],
    fill: (dir) => { writeFileSync(join(dir, 'manifest.json'), '{}'); },
  });

  let sent = listSent({ mailboxDir: mailbox, device: 'pc-a' });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].takenBy.length, 0, '还没人收');

  assert.equal(markTaken(ticket.dir, 'mac-b'), true);
  sent = listSent({ mailboxDir: mailbox, device: 'pc-a' });
  assert.deepEqual(sent[0].takenBy, ['mac-b']);

  // 回执不影响对端「待接收」的判断
  const forB = listTickets({ mailboxDir: mailbox, device: 'mac-b' });
  assert.equal(forB.length, 1, '带回执的票仍然在待接收里，直到对方 markSeen');
});

test('回执：中转目录不可写时不抛错', () => {
  const missing = join(tmp('mb-ro-'), 'nope');
  assert.equal(markTaken(missing, 'mac-b'), false);
});

test('探测：陈旧的 0 字节 session.lock 不算「服务在跑」', () => {
  const home = tmp('probe-');
  const sessionDir = join(home, 'sessions', '--x--', 'session-1');
  mkdirSync(sessionDir, { recursive: true });
  const lock = join(sessionDir, 'session.lock');
  writeFileSync(lock, '');

  // 模拟 lsof 说「没人持有」
  const stale = probeLiveDsh(home, { lockProbe: () => new Map([[lock, 'free']]) });
  assert.equal(stale.hits.length, 0, '陈旧锁不该拦写入');
  assert.deepEqual(stale.staleLocks, [lock]);
  assert.equal(stale.reliable, false);

  // 模拟 lsof 说「有进程持有」
  const held = probeLiveDsh(home, { lockProbe: () => new Map([[lock, 'held']]) });
  assert.equal(held.hits.length, 1);
  assert.equal(held.hits[0].kind, 'lock-held');

  // 模拟 lsof 用不了
  const unknown = probeLiveDsh(home, { lockProbe: () => new Map([[lock, 'unknown']]) });
  assert.equal(unknown.hits.length, 0);
  assert.deepEqual(unknown.unknowns, [lock]);
});
