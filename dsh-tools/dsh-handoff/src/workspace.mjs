/**
 * storages/workspace.json：把会话挂到对应工作区。
 *
 * 文件形状（实测 v2）：
 *   { unit: {name:'workspace', version:2},
 *     global: {initialized, workspaceIds[], archivedSessionIds[], pinnedSessionIds[]},
 *     tables: { workspaces: { <uuid>: {path, title, sessionIds[], createdAt, updatedAt} } } }
 *
 * 为什么必须写：DSH 的归属判定是 `sessionPaths.get(id) === record.path`，
 * 而 sessionPaths 存的是 realpath(header.cwd)。会话文件放对了位置、却不写进
 * sessionIds，它就会落进 key 和 label 都是空串的分组——看得见，归不了位。
 *
 * 写的时候三条规矩：
 *   1. 只加 id，不新建工作区、不改标题（手写注册表的风险比不写高）；
 *   2. 先备份再写，写临时文件再改名（整文件写，中途被打断会毁掉整个索引）；
 *   3. 进程内存里有同一份状态，所以只能在 DSH 停着的时候写。
 */

import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sameLocation } from './util.mjs';

/**
 * 读 workspace.json。
 * @param {string} home
 * @returns {{path: string, exists: boolean, data?: any}}
 */
export function readWorkspaceFile(home) {
  const path = join(home, 'storages', 'workspace.json');
  if (!existsSync(path)) return { path, exists: false };
  return { path, exists: true, data: JSON.parse(readFileSync(path, 'utf8')) };
}

/**
 * 列出所有工作区记录（保持原顺序）。
 * @param {any} data
 * @returns {Array<{id: string, record: any}>}
 */
export function listWorkspaces(data) {
  const table = data?.tables?.workspaces ?? {};
  return Object.entries(table).map(([id, record]) => ({ id, record }));
}

/**
 * 找 path 指向同一个物理目录的工作区。
 * @param {any} data
 * @param {string} cwd
 * @returns {Promise<{id: string, record: any}|undefined>}
 */
export async function findWorkspaceFor(data, cwd) {
  const all = listWorkspaces(data);
  const byString = all.find((entry) => typeof entry.record?.path === 'string'
    && entry.record.path.toLowerCase() === cwd.toLowerCase());
  if (byString) return byString;
  for (const entry of all) {
    if (typeof entry.record?.path !== 'string') continue;
    if (await sameLocation(entry.record.path, cwd)) return entry;
  }
  return undefined;
}

/**
 * 规划「把 ids 加进 cwd 对应工作区」。纯函数：不改入参。
 * @param {any} data
 * @param {string} cwd
 * @param {string[]} ids
 * @returns {Promise<{data: any, change: {cwd: string, added: number, workspaceId?: string, note?: string}}>}
 */
export async function planClaims(data, cwd, ids) {
  const copy = JSON.parse(JSON.stringify(data));
  const found = await findWorkspaceFor(copy, cwd);
  if (!found) {
    return { data: copy, change: { cwd, added: 0, note: '没有对应工作区，会话会落在空分组里' } };
  }
  const before = Array.isArray(found.record.sessionIds) ? found.record.sessionIds : [];
  const merged = [...before];
  for (const id of ids) if (!merged.includes(id)) merged.push(id);
  if (merged.length === before.length) {
    return { data: copy, change: { cwd, added: 0, workspaceId: found.id } };
  }
  found.record.sessionIds = merged;
  found.record.updatedAt = new Date().toISOString();
  return { data: copy, change: { cwd, added: merged.length - before.length, workspaceId: found.id } };
}

/**
 * 备份 + 原子写。
 * @param {string} path
 * @param {any} data
 * @returns {{backup: string}}
 */
export function writeWorkspaceFile(path, data) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
  const backup = `${path}.bak-handoff-${stamp}`;
  copyFileSync(path, backup);
  const tmp = `${path}.tmp-handoff`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  renameSync(tmp, path);
  return { backup };
}
