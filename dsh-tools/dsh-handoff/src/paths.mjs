/**
 * 会话存储的路径规则。
 *
 * 两个函数是从 DSH 0.2.2-rc.5 的实现逐字复制的
 * （@deepseek-ai/dsh-session-persistence-jsonl/lib/index.js 的 encodeSegment / projectKey）。
 * 它们决定会话落盘的目录名；算法一变，文件就找不到，所以不要"顺手优化"。
 *
 * 实测过的映射（Windows）：
 *   C:\Knowledge base            → --C-Knowledge~0020base--
 *   C:\Users\LIUY\Documents      → --C-Users-LIUY-Documents--
 *   \\server\share\proj          → --server-share-proj--
 *   /Users/liu.y/Documents/KB    → --Users-liu.y-Documents-KB--（空格转 ~0020）
 */

import { join } from 'node:path';

export const SESSION_SUFFIX = 'session.v4.jsonl.zstd';
export const LEGACY_SUFFIX = 'session.jsonl.zstd';

/**
 * 把任意字符串编码成单个安全路径片段。`.`、`..`、`~` 和所有非
 * `[A-Za-z0-9._-]` 码元都变成 `~XXXX`（UTF-16 码元十六进制，大写）。
 * @param {string} raw
 * @returns {string}
 */
export function encodeSegment(raw) {
  if (raw.length === 0) throw new Error('不能编码空路径片段');
  if (raw === '.') return '~002E';
  if (raw === '..') return '~002E~002E';
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    const ch = String.fromCharCode(code);
    if (ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)) out += ch;
    else out += '~' + code.toString(16).toUpperCase().padStart(4, '0');
  }
  return out;
}

/**
 * 项目目录名：路径分隔符（`/` `\` `:`）压成一个 `-`，其它不安全码元同编码规则，
 * 最后包成 `--...--`，最长 251 字符。
 * 注意：尾部分隔符不归一，`C:\x\` 会比 `C:\x` 多一个 `-`，是两个目录。
 * @param {string} cwd
 * @returns {string}
 */
export function projectKey(cwd) {
  if (cwd.length === 0) throw new Error('不能编码空项目路径');
  let readable = '';
  let separatorRun = false;
  for (let i = 0; i < cwd.length; i++) {
    const code = cwd.charCodeAt(i);
    const ch = String.fromCharCode(code);
    if (ch === '/' || ch === '\\' || ch === ':') {
      if (!separatorRun) readable += '-';
      separatorRun = true;
    } else if (ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)) {
      readable += ch;
      separatorRun = false;
    } else {
      readable += '~' + code.toString(16).toUpperCase().padStart(4, '0');
      separatorRun = false;
    }
  }
  return `--${(readable.replace(/^-+/, '') || 'root').slice(0, 251)}--`;
}

/**
 * 会话文件相对 sessions 根的路径：<projectKey(cwd)>/<encodeSegment(id)>/<文件名>。
 * @param {string} cwd
 * @param {string} id
 * @param {string} [fileName]
 * @returns {string}
 */
export function sessionRelPath(cwd, id, fileName = SESSION_SUFFIX) {
  return join(projectKey(cwd), encodeSegment(id), fileName);
}
