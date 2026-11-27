/**
 * 导入：计划（只读）与执行（写盘）。
 *
 * 计划阶段把每个会话的去向算清楚并给出结论，执行阶段只按结论动手。
 * 分开是因为界面上「先给你看要干什么，再让你点确认」和「dry-run」用的是同一份计划。
 */

import {
  copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { compareAppendOnly } from './conflict.mjs';
import { ensureAttachment } from './attachments.mjs';
import { mapCwd, resolveBundlePath } from './bundle.mjs';
import { sessionRelPath } from './paths.mjs';
import { readSession, rebuildSession } from './session.mjs';
import { canonicalPath, isFullyQualified } from './util.mjs';
import { planClaims, readWorkspaceFile, writeWorkspaceFile } from './workspace.mjs';

/**
 * @typedef {object} Step
 * @property {string} id
 * @property {string} fromCwd
 * @property {string} toCwd
 * @property {string} relPath
 * @property {string} source
 * @property {string} target
 * @property {'create'|'replace-longer'|'keep-local'|'identical'|'diverge'} action
 * @property {string} [note]
 */

/**
 * 算出导入计划，不写任何文件。
 * @param {object} options
 * @param {string} options.bundleDir
 * @param {string} options.home 目标 DSH_HOME
 * @param {Array<{from: string, to: string}>} [options.cwdMap]
 * @param {boolean} [options.keepCwd] 不做映射，原样搬（同平台时用）
 * @returns {Promise<{manifest: any, steps: Step[], problems: {id: string, problem: string}[], attachments: any[]}>}
 */
export async function planImport({ bundleDir, home, cwdMap = [], keepCwd = false }) {
  const manifest = JSON.parse(readFileSync(join(bundleDir, 'manifest.json'), 'utf8'));
  const steps = [];
  const problems = [];

  for (const entry of manifest.sessions) {
    const source = resolveBundlePath(bundleDir, entry.relPath);
    if (!existsSync(source)) {
      problems.push({ id: entry.id, problem: `包里缺文件：${entry.relPath}` });
      continue;
    }
    let buffer;
    try {
      buffer = readFileSync(source);
      readSession(buffer);
    } catch (error) {
      problems.push({ id: entry.id, problem: `包里的会话读不了：${error.message}` });
      continue;
    }
    if (entry.sha256 && createHash('sha256').update(buffer).digest('hex') !== entry.sha256) {
      problems.push({ id: entry.id, problem: '包里的会话与清单哈希不符' });
      continue;
    }

    const mapped = mapCwd(entry.cwd, cwdMap);
    if (mapped === undefined && !keepCwd && !isFullyQualified(entry.cwd)) {
      problems.push({
        id: entry.id,
        problem: `来源 cwd ${JSON.stringify(entry.cwd)} 在本机不是可用绝对路径，映射表里没有对应项`,
      });
      continue;
    }
    const toCwd = await canonicalPath(mapped ?? entry.cwd);
    if (!isFullyQualified(toCwd)) {
      problems.push({ id: entry.id, problem: `目标 cwd ${JSON.stringify(toCwd)} 在本机不是可用绝对路径` });
      continue;
    }

    const relPath = sessionRelPath(toCwd, entry.id, entry.fileName ?? 'session.v4.jsonl.zstd');
    const target = join(home, 'sessions', relPath);
    let action = 'create';
    let note;

    if (existsSync(target)) {
      const local = readFileSync(target);
      const incoming = rebuildSession(buffer, toCwd).buffer;
      const verdict = compareAppendOnly(local, incoming);
      if (verdict.kind === 'equal') action = 'identical';
      else if (verdict.kind === 'incoming-prefix') {
        action = 'keep-local';
        note = '本地比来件长（来件是本地的前缀），保留本地';
      } else if (verdict.kind === 'local-prefix') {
        action = 'replace-longer';
        note = '来件比本地长（本地是来件的前缀），用更长的这份';
      } else {
        action = 'diverge';
        note = `第 ${verdict.atFrame} 帧起不一致，两边都留，不自动合并`;
      }
    }

    steps.push({ id: entry.id, fromCwd: entry.cwd, toCwd, relPath, source, target, action, note });
  }

  return {
    manifest,
    steps,
    problems,
    attachments: (manifest.attachments ?? []).filter((a) => !a.missing),
  };
}

/**
 * 执行计划。
 * @param {object} options
 * @param {object} options.plan planImport 的结果
 * @param {string} options.bundleDir
 * @param {string} options.home
 * @param {boolean} [options.rewriteWorkspace] 是否合并 workspace.json，默认 true
 * @returns {{results: any[], attachments: {copied: number, present: number}, workspace: any, backups: string[]}}
 */
export async function applyPlan({ plan, bundleDir, home, rewriteWorkspace = true }) {
  const results = [];
  const diverged = [];
  const claims = new Map();

  for (const step of plan.steps) {
    const incomingRaw = readFileSync(step.source);
    const rebuilt = rebuildSession(incomingRaw, step.toCwd);
    let action = step.action;

    if (action === 'identical' || action === 'keep-local') {
      results.push({ ...step, action, wrote: false });
      claims.set(step.toCwd, [...(claims.get(step.toCwd) ?? []), step.id]);
      continue;
    }

    if (action === 'diverge') {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
      const forkPath = `${step.target}.incoming-${stamp}`;
      mkdirSync(dirname(forkPath), { recursive: true });
      writeFileSync(forkPath, rebuilt.buffer);
      diverged.push({ id: step.id, forkPath, target: step.target });
      results.push({ ...step, action, wrote: false, forkPath });
      continue;
    }

    mkdirSync(dirname(step.target), { recursive: true });
    const tmp = `${step.target}.tmp-handoff`;
    writeFileSync(tmp, rebuilt.buffer);
    renameSync(tmp, step.target);
    claims.set(step.toCwd, [...(claims.get(step.toCwd) ?? []), step.id]);
    results.push({
      ...step,
      action,
      wrote: true,
      rewroteHeader: rebuilt.rewroteHeader,
      frames: rebuilt.header ? readSession(rebuilt.buffer).frames : undefined,
    });
  }

  let attachmentStats = { copied: 0, present: 0 };
  for (const attachment of plan.attachments) {
    const source = join(bundleDir, 'attachments', attachment.sha256);
    if (!existsSync(source)) continue;
    const verdict = ensureAttachment(home, attachment.sha256, source);
    attachmentStats[verdict] += 1;
  }

  let workspace = { note: 'skipped' };
  const backups = [];
  if (rewriteWorkspace && claims.size > 0) {
    const file = readWorkspaceFile(home);
    if (!file.exists) {
      workspace = { note: '目标没有 workspace.json，跳过（会话会落进空分组，等 DSH 自己 bootstrap）' };
    } else {
      let data = file.data;
      const changes = [];
      for (const [cwd, ids] of claims) {
        const planned = await planClaims(data, cwd, ids);
        data = planned.data;
        changes.push(planned.change);
      }
      const changed = changes.some((change) => change.added > 0);
      if (changed) {
        const { backup } = writeWorkspaceFile(file.path, data);
        backups.push(backup);
        workspace = { note: 'merged', changes, backup };
      } else {
        workspace = { note: 'no-change', changes };
      }
    }
  }

  return { results, attachments: attachmentStats, workspace, backups, diverged };
}

/**
 * 把本地已有的同 id 文件另存一份（冲突时用），返回新路径。
 * @param {string} path
 * @returns {string}
 */
export function forkLocalCopy(path) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
  const forkPath = `${path}.local-${stamp}`;
  copyFileSync(path, forkPath);
  return forkPath;
}
