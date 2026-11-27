/**
 * 同 id 冲突：会话日志是 append-only，所以「一方的帧序列是另一方的前缀」
 * 就说明是单向追加，谁长谁新。不看时间戳——时钟不可信，字节可查。
 *
 * 命名刻意用 local / incoming，不用 left / right：左右要靠调用方记住谁是左，
 * 这一版之前就因此把方向搞反过一次（测试抓到的）。
 *
 * 真分叉（同一帧内容不同，或一方重写过）不自动合并：两份内容没有任何可靠的
 * 先后关系，猜错就是丢数据。
 */

import { frameRanges } from './session.mjs';

/**
 * @typedef {'equal'|'local-prefix'|'incoming-prefix'|'diverge'} Verdict
 */

/**
 * 比较本地已有文件与要写入的文件。
 * @param {Buffer} local 本地现有内容
 * @param {Buffer} incoming 即将写入的内容
 * @returns {{kind: Verdict, atFrame?: number, common?: number}}
 *   local-prefix    = 本地是来件的前缀（来件更长，来件更新）
 *   incoming-prefix = 来件是本地的前缀（本地更长，本地更新）
 */
export function compareAppendOnly(local, incoming) {
  if (local.equals(incoming)) return { kind: 'equal' };
  const a = frameRanges(local);
  const b = frameRanges(incoming);
  const shared = Math.min(a.length, b.length);
  for (let i = 0; i < shared; i++) {
    const fa = local.subarray(a[i].start, a[i].end);
    const fb = incoming.subarray(b[i].start, b[i].end);
    if (!fa.equals(fb)) return { kind: 'diverge', atFrame: i };
  }
  if (a.length === b.length) return { kind: 'diverge', atFrame: shared - 1 };
  return a.length < b.length
    ? { kind: 'local-prefix', common: a.length }
    : { kind: 'incoming-prefix', common: b.length };
}
