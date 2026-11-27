/**
 * git 当中转：用一个本地裸仓库模拟 GitHub，两台"设备"各克隆一份。
 * 不碰网络、不碰真实账号。
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { initMailbox, pruneTickets, pullMailbox, pushMailbox, repoSummary } from '../src/gittransport.mjs';
import { createTicket, listSent, markTaken, readSeen } from '../src/mailbox.mjs';

function tmp(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function git(dir, ...args) {
  return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

test('两台设备通过一个裸仓库收发，回执也能同步', () => {
  const root = tmp('gitmail-');
  const bare = join(root, 'origin.git');
  execFileSync('git', ['init', '--bare', '-b', 'main', bare], { stdio: 'ignore' });

  const pc = join(root, 'pc');
  const mac = join(root, 'mac');
  mkdirSync(pc); mkdirSync(mac);

  initMailbox({ dir: pc, remote: bare });
  initMailbox({ dir: mac, remote: bare });

  const pcInfo = repoSummary(pc);
  assert.equal(pcInfo.isRepo, true);
  assert.equal(pcInfo.remote, bare);

  createTicket({
    mailboxDir: pc, device: 'pc', sessionIds: ['session-1'],
    fill: (dir) => writeFileSync(join(dir, 'manifest.json'), '{"format":"dsh-handoff-bundle"}'),
  });
  const firstPush = pushMailbox({ dir: pc, message: 'pc: 发出一张' });
  assert.equal(firstPush.pushed, true);

  pullMailbox(mac);

  const macOutbox = join(mac, 'outbox', 'pc');
  const ticketId = readdirSync(macOutbox)[0];
  markTaken(join(macOutbox, ticketId), 'mac');
  pushMailbox({ dir: mac, message: 'mac: 已接收' });

  pullMailbox(pc);
  const sent = listSent({ mailboxDir: pc, device: 'pc' });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].takenBy, ['mac'], '回执应该跟着 git 一起同步过来');

  writeFileSync(join(pc, 'seen.json'), JSON.stringify({ seen: ['x'] }));
  // 本地状态被 info/exclude 挡住：既不会进提交，也不会在合并时和对方撞
  let ignored = false;
  try {
    execFileSync('git', ['-C', pc, 'check-ignore', '-q', 'seen.json'], { stdio: 'ignore' });
    ignored = true;
  } catch { ignored = false; }
  assert.equal(ignored, true, 'seen.json 应被判为忽略');
  const dirty = git(pc, 'status', '--porcelain').trim().split(/\r?\n/).filter(Boolean);
  assert.equal(dirty.some((line) => line.includes('seen.json')), false);
  assert.deepEqual(readSeen(pc), ['x']);
});

test('过期票：默认只列不删，加 apply 才删', () => {
  const dir = tmp('gitprune-');
  const oldId = '20200101000000-old';
  const ticketDir = join(dir, 'outbox', 'pc', oldId);
  mkdirSync(ticketDir, { recursive: true });
  writeFileSync(join(ticketDir, 'envelope.json'), '{}');

  const dry = pruneTickets({ dir, olderThanDays: 7 });
  assert.equal(dry.candidates.length, 1);
  assert.equal(dry.deleted, 0);
  assert.equal(readdirSync(join(dir, 'outbox', 'pc')).length, 1, '预演不删');

  const real = pruneTickets({ dir, olderThanDays: 7, apply: true });
  assert.equal(real.deleted, 1);
  assert.equal(readdirSync(join(dir, 'outbox', 'pc')).length, 0);
});

test('没有远端时报清楚，不炸', () => {
  const dir = tmp('gitnoremote-');
  initMailbox({ dir });
  assert.throws(() => pullMailbox(dir), /还没有远端/);
  assert.throws(() => pushMailbox({ dir }), /还没有远端/);
});
