/**
 * 骨架自测。只用合成字节和临时目录，不碰真实 DSH_HOME。
 *
 * 真实机器上的验证记录在 README 的「已验证」一节：
 * 那部分是跑过真会话、真 DSH 进程、真 /api 调用的结果，和这里的分工不一样。
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';

import { compress, readSession, rebuildSession } from '../src/session.mjs';
import { compareAppendOnly } from '../src/conflict.mjs';
import { encodeSegment, projectKey, sessionRelPath } from '../src/paths.mjs';
import { mapCwd, pack, resolveBundlePath, splitRelPath, verifyBundle } from '../src/bundle.mjs';
import { applyPlan, planImport } from '../src/apply.mjs';
import { planClaims, readWorkspaceFile } from '../src/workspace.mjs';
import { findAttachment } from '../src/attachments.mjs';

/** 造一份会话：首帧 header，正文每项一帧。 */
function buildSession({ cwd, id = 'session-0001', body = ['{"type":"turn/start"}'] }) {
  const header = JSON.stringify({
    type: 'session', version: 4, id, createdAt: 1, cwd, isSeeded: false, delegationDepth: 0,
  }) + '\n';
  return Buffer.concat([compress(header), ...body.map((line) => compress(line))]);
}

function tmp(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

test('projectKey：实测过的值', () => {
  assert.equal(projectKey('C:\\Knowledge base'), '--C-Knowledge~0020base--');
  assert.equal(projectKey('C:\\Users\\LIUY\\Documents\\KB'), '--C-Users-LIUY-Documents-KB--');
  assert.equal(projectKey('C:/Users/LIUY/Documents/KB'), '--C-Users-LIUY-Documents-KB--');
  assert.equal(projectKey('c:\\Users\\LIUY'), '--c-Users-LIUY--');
  assert.equal(projectKey('C:\\Knowledge base\\'), '--C-Knowledge~0020base---');
  assert.equal(projectKey('\\\\server\\share\\proj'), '--server-share-proj--');
  assert.equal(projectKey('/Users/liu.y/Documents/Knowledge Base'), '--Users-liu.y-Documents-Knowledge~0020Base--');
});

test('encodeSegment：点、波浪号、分隔符', () => {
  assert.equal(encodeSegment('session-ABC-123'), 'session-ABC-123');
  assert.equal(encodeSegment('..'), '~002E~002E');
  assert.equal(encodeSegment('a/b'), 'a~002Fb');
  assert.throws(() => encodeSegment(''), /空路径片段/);
});

test('rebuildSession：只重压首帧，正文逐字节不变', () => {
  const body = ['{"type":"turn/start"}', '{"type":"turn/end"}'];
  const original = buildSession({ cwd: '/Users/me/KB', body });
  const { buffer, header, rewroteHeader } = rebuildSession(original, 'C:\\KB');

  assert.equal(rewroteHeader, true);
  assert.equal(header.cwd, 'C:\\KB');
  const before = readSession(original);
  const after = readSession(buffer);
  assert.equal(after.frames, before.frames);
  assert.ok(after.body.equals(before.body), '正文帧必须逐字节相同');

  // 首帧仍然恰好一行：唯一的换行在末尾
  const ranges = readSession(buffer);
  assert.equal(ranges.headerText.indexOf('\n'), ranges.headerText.length - 1);
});

test('rebuildSession：cwd 相同就不动字节', () => {
  const original = buildSession({ cwd: 'C:\\KB' });
  const result = rebuildSession(original, 'C:\\KB');
  assert.equal(result.rewroteHeader, false);
  assert.ok(result.buffer.equals(original));
});

test('readSession：首帧两行就是坏文件（列表里会静默消失的那种）', () => {
  const bad = compress('{"type":"session","version":4,"id":"s","createdAt":1,"isSeeded":false,"delegationDepth":0,"cwd":"C:\\\\x"}\n{"type":"turn/start"}\n');
  assert.throws(() => readSession(bad), /恰好一行/);
});

test('compareAppendOnly：相等、单向追加、真分叉', () => {
  const a = buildSession({ cwd: 'C:\\x', body: ['{"a":1}'] });
  const b = buildSession({ cwd: 'C:\\x', body: ['{"a":1}', '{"b":2}'] });
  const c = buildSession({ cwd: 'C:\\x', body: ['{"a":9}'] });
  assert.equal(compareAppendOnly(a, a).kind, 'equal');
  assert.equal(compareAppendOnly(a, b).kind, 'local-prefix');
  assert.equal(compareAppendOnly(b, a).kind, 'incoming-prefix');
  assert.equal(compareAppendOnly(a, c).kind, 'diverge');
  assert.equal(compareAppendOnly(a, c).atFrame, 1);
});

test('mapCwd：最长前缀、边界、双向、win32 不分大小写', () => {
  const winToPosix = [
    { from: 'C:\\Users\\me', to: '/home/me/win' },
    { from: 'C:\\Users\\me\\proj', to: '/home/me/proj' },
  ];
  assert.equal(mapCwd('C:\\Users\\me\\proj\\src', winToPosix, 'win32'), '/home/me/proj/src');
  assert.equal(mapCwd('C:\\Users\\me\\docs', winToPosix, 'win32'), '/home/me/win/docs');
  assert.equal(mapCwd('c:\\users\\me\\docs', winToPosix, 'win32'), '/home/me/win/docs');
  assert.equal(mapCwd('C:\\Users\\me2\\x', winToPosix, 'win32'), undefined);

  const posixToWin = [{ from: '/Users/liu/KB', to: 'C:\\KB' }];
  assert.equal(mapCwd('/Users/liu/KB/sub', posixToWin, 'linux'), join('C:\\KB', 'sub'));
  assert.equal(mapCwd('/Users/liu/KB', posixToWin, 'linux'), join('C:\\KB'));
});

test('workspace：只加 id、不新建、不改标题', async () => {
  const data = {
    unit: { name: 'workspace', version: 2 },
    global: { initialized: true, workspaceIds: ['w1'], archivedSessionIds: [], pinnedSessionIds: [] },
    tables: {
      workspaces: {
        w1: {
          path: 'C:\\KB', title: 'KB', sessionIds: ['session-a'],
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    },
  };
  const planned = await planClaims(data, 'C:\\KB', ['session-a', 'session-b']);
  assert.equal(planned.change.added, 1);
  assert.deepEqual(planned.data.tables.workspaces.w1.sessionIds, ['session-a', 'session-b']);
  // 原对象不被改
  assert.deepEqual(data.tables.workspaces.w1.sessionIds, ['session-a']);

  const missing = await planClaims(data, 'C:\\Nope', ['session-c']);
  assert.equal(missing.change.added, 0);
  assert.match(missing.change.note, /空分组/);
});

test('端到端：打包 → 校验 → 计划 → 导入（跨平台改写 cwd + 附件 + 归位）', async () => {
  // 来源：mac 风格的 home
  const homeA = tmp('handoff-a-');
  const cwdA = '/Users/me/KB';
  const id = 'session-e2e';
  const attachmentHash = createHash('sha256').update('hello-attachment').digest('hex');
  const body = [`{"type":"message","ref":"sha256:${attachmentHash}"}`];
  const sessionBytes = buildSession({ cwd: cwdA, id, body });
  const relA = sessionRelPath(cwdA, id);
  mkdirSync(dirname(join(homeA, 'sessions', relA)), { recursive: true });
  writeFileSync(join(homeA, 'sessions', relA), sessionBytes);
  mkdirSync(join(homeA, 'attachments', 'v1', 'files', attachmentHash.slice(0, 2)), { recursive: true });
  writeFileSync(join(homeA, 'attachments', 'v1', 'files', attachmentHash.slice(0, 2), attachmentHash), 'hello-attachment');
  mkdirSync(join(homeA, 'storages'), { recursive: true });
  writeFileSync(join(homeA, 'storages', 'workspace.json'), JSON.stringify({
    unit: { name: 'workspace', version: 2 },
    global: { initialized: true, workspaceIds: ['w1'], archivedSessionIds: [], pinnedSessionIds: [] },
    tables: { workspaces: { w1: { path: cwdA, title: 'KB', sessionIds: [id], createdAt: 'x', updatedAt: 'x' } } },
  }, null, 2));

  // 打包
  const bundleDir = join(tmp('handoff-bundle-'), 'pkg');
  const { manifest } = pack({ home: homeA, out: bundleDir, all: true });
  assert.equal(manifest.sessions.length, 1);
  assert.equal(manifest.totals.attachments, 1);
  assert.equal(manifest.totals.missingAttachments, 0);
  assert.equal(verifyBundle(bundleDir).ok, true);

  // 目标：Windows 风格的 home，已经有一个工作区
  const homeB = tmp('handoff-b-');
  const cwdB = join(homeB, 'kb');
  mkdirSync(join(homeB, 'sessions'), { recursive: true });
  mkdirSync(join(homeB, 'storages'), { recursive: true });
  mkdirSync(cwdB, { recursive: true });
  writeFileSync(join(homeB, 'storages', 'workspace.json'), JSON.stringify({
    unit: { name: 'workspace', version: 2 },
    global: { initialized: true, workspaceIds: ['w9'], archivedSessionIds: [], pinnedSessionIds: [] },
    tables: { workspaces: { w9: { path: cwdB, title: 'kb', sessionIds: [], createdAt: 'x', updatedAt: 'x' } } },
  }, null, 2));

  const cwdMap = [{ from: cwdA, to: cwdB }];
  const plan = await planImport({ bundleDir, home: homeB, cwdMap });
  assert.equal(plan.problems.length, 0);
  assert.equal(plan.steps.length, 1);
  assert.equal(plan.steps[0].action, 'create');

  const outcome = await applyPlan({ plan, bundleDir, home: homeB });
  assert.equal(outcome.attachments.copied, 1);
  assert.equal(outcome.workspace.note, 'merged');
  assert.ok(outcome.workspace.backup, '写之前必须留备份');

  // 文件落在 projectKey(目标 cwd) 下，header 已改写，正文没变
  const targetPath = join(homeB, 'sessions', sessionRelPath(cwdB, id));
  const written = readSession(readFileSync(targetPath));
  assert.equal(written.header.cwd, cwdB);
  assert.ok(written.body.equals(readSession(sessionBytes).body));

  // 附件进了 objects/
  assert.ok(findAttachment(homeB, attachmentHash));
  assert.match(findAttachment(homeB, attachmentHash), /objects/);

  // workspace 归位
  const after = readWorkspaceFile(homeB);
  assert.deepEqual(after.data.tables.workspaces.w9.sessionIds, [id]);

  // 再导一次：幂等
  const plan2 = await planImport({ bundleDir, home: homeB, cwdMap });
  assert.equal(plan2.steps[0].action, 'identical');
  const outcome2 = await applyPlan({ plan: plan2, bundleDir, home: homeB });
  assert.equal(outcome2.results[0].wrote, false);
  assert.equal(outcome2.workspace.note, 'no-change');
});

test('冲突：本地更长就保留本地；同帧不同就留双份', async () => {
  const home = tmp('handoff-c-');
  const cwd = join(home, 'kb');
  mkdirSync(join(home, 'sessions'), { recursive: true });
  mkdirSync(cwd, { recursive: true });
  const id = 'session-conflict';
  const targetPath = join(home, 'sessions', sessionRelPath(cwd, id));
  mkdirSync(dirname(targetPath), { recursive: true });

  // 包里是两帧
  const bundleDir = join(tmp('handoff-bundle2-'), 'pkg');
  const rel = join('sessions', sessionRelPath(cwd, id));
  mkdirSync(dirname(join(bundleDir, rel)), { recursive: true });
  const packed = buildSession({ cwd, id, body: ['{"a":1}'] });
  writeFileSync(join(bundleDir, rel), packed);
  writeFileSync(join(bundleDir, 'manifest.json'), JSON.stringify({
    format: 'dsh-handoff-bundle',
    bundleVersion: 1,
    sessions: [{
      id, cwd, fileName: 'session.v4.jsonl.zstd', relPath: rel,
      sha256: createHash('sha256').update(packed).digest('hex'),
    }],
    attachments: [],
  }));

  // 本地比包里多一帧 → keep-local
  writeFileSync(targetPath, buildSession({ cwd, id, body: ['{"a":1}', '{"local":true}'] }));
  const keepPlan = await planImport({ bundleDir, home, cwdMap: [] });
  assert.equal(keepPlan.steps[0].action, 'keep-local');

  // 同一帧内容不同 → diverge，本地不动，来件另存
  writeFileSync(targetPath, buildSession({ cwd, id, body: ['{"a":9}'] }));
  const divergePlan = await planImport({ bundleDir, home, cwdMap: [] });
  assert.equal(divergePlan.steps[0].action, 'diverge');
  const localBefore = readFileSync(targetPath);
  const outcome = await applyPlan({ plan: divergePlan, bundleDir, home });
  assert.equal(outcome.diverged.length, 1);
  assert.ok(outcome.diverged[0].forkPath.endsWith('.incoming-' + outcome.diverged[0].forkPath.split('.incoming-')[1]));
  assert.ok(readFileSync(targetPath).equals(localBefore), '分叉时本地文件必须原封不动');
});

test('包内路径：两种分隔符都能还原（Windows 打的包在 mac 上不报缺文件）', () => {
  assert.deepEqual(
    splitRelPath('sessions\\--C-Knowledge~0020base--\\session-1\\session.v4.jsonl.zstd'),
    ['sessions', '--C-Knowledge~0020base--', 'session-1', 'session.v4.jsonl.zstd'],
  );
  assert.deepEqual(
    splitRelPath('sessions/--C-Knowledge~0020base--/session-1/session.v4.jsonl.zstd'),
    ['sessions', '--C-Knowledge~0020base--', 'session-1', 'session.v4.jsonl.zstd'],
  );
  assert.deepEqual(splitRelPath('a//b\\\\c/./d'), ['a', 'b', 'c', 'd']);
  assert.deepEqual(splitRelPath(''), []);
  // 拼出来的结果必须是当前平台能用的绝对路径
  const resolved = resolveBundlePath('/tmp/bundle', 'sessions\\x\\y.zstd');
  assert.ok(resolved.startsWith(sep) || /^[A-Za-z]:/.test(resolved), resolved);
  assert.equal(resolved.includes('\\\\'), false, '不能残留反斜杠当分隔符');
});
