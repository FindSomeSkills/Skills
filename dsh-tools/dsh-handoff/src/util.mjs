/**
 * 路径归一与平台判定。
 *
 * 关键实测（Windows，Node 24）：
 *   fs/promises.realpath('C:\\KNOWLE~1')  → C:\Knowledge base   （展开 8.3）
 *   fs.realpathSync('C:\\KNOWLE~1')       → C:\KNOWLE~1         （不展开）
 *   fs/promises.realpath('c:\\x')         → C:\x                （归一大小写）
 *
 * DSH 的 dsh-workspace 读 header 时用的是 async 版，所以归属判定也走 async。
 * 用 sync 版比对会把「大小写不同」误判成路径不自洽。
 */

import { realpath } from 'node:fs/promises';
import { posix, win32 } from 'node:path';

/**
 * 归一化一个目录路径；不存在时原样返回。
 * @param {string} path
 * @returns {Promise<string>}
 */
export async function canonicalPath(path) {
  try {
    return await realpath(path);
  } catch {
    return path;
  }
}

/**
 * 是否「本机可用绝对路径」。
 * 跟 DSH 的 fullyQualifiedWorkspacePath 对齐：win32 下 root 是 `\` 或 `/` 都不算，
 * 因为那要按进程当前盘符解析，等于不可预知。
 * @param {string} path
 * @param {NodeJS.Platform} [platform]
 * @returns {boolean}
 */
export function isFullyQualified(path, platform = process.platform) {
  if (platform !== 'win32') return posix.isAbsolute(path);
  const root = win32.parse(path).root;
  return win32.isAbsolute(path) && root !== '\\' && root !== '/';
}

/**
 * 两个路径是否指向同一个物理位置（大小写、8.3、junction 都算同）。
 * @param {string} left
 * @param {string} right
 * @returns {Promise<boolean>}
 */
export async function sameLocation(left, right) {
  if (left === right) return true;
  return await canonicalPath(left) === await canonicalPath(right);
}
