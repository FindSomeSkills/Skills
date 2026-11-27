/**
 * 附件：内容寻址，事件里写成 `sha256:<64 位十六进制>`。
 *
 * 布局：attachments/v1/{file-objects,objects,files}/<哈希前两位>/<哈希>
 * 三个子目录历史上都用过，找的时候三处都要查；写的时候统一进 objects/。
 * 同一个哈希只存一份，重复搬运是幂等的。
 */

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { decompress } from './session.mjs';
import { frameRanges } from './session.mjs';

export const ATTACHMENT_KINDS = ['file-objects', 'objects', 'files'];
const SHA_REF = /sha256:([0-9a-f]{64})/g;

/**
 * 扫出这份会话引用到的所有附件哈希。
 * 帧解不过来就跳过那一帧——解不开的是别人写坏的块，不该阻断搬运。
 * @param {Buffer} buffer 会话文件
 * @returns {Set<string>}
 */
export function collectAttachmentHashes(buffer) {
  const hashes = new Set();
  for (const frame of frameRanges(buffer)) {
    let text;
    try {
      text = decompress(buffer.subarray(frame.start, frame.end));
    } catch {
      continue;
    }
    for (const match of text.matchAll(SHA_REF)) hashes.add(match[1]);
  }
  return hashes;
}

/**
 * 在目标 DSH 目录里找这个哈希，三处子目录都查。
 * @param {string} home
 * @param {string} hash
 * @returns {string|undefined}
 */
export function findAttachment(home, hash) {
  for (const kind of ATTACHMENT_KINDS) {
    const path = join(home, 'attachments', 'v1', kind, hash.slice(0, 2), hash);
    if (existsSync(path)) return path;
  }
  return undefined;
}

/**
 * 缺就拷，有就跳过。
 * @param {string} home 目标 DSH_HOME
 * @param {string} hash
 * @param {string} source 包里的附件文件
 * @returns {'copied'|'present'}
 */
export function ensureAttachment(home, hash, source) {
  if (findAttachment(home, hash)) return 'present';
  const dest = join(home, 'attachments', 'v1', 'objects', hash.slice(0, 2), hash);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(source, dest);
  return 'copied';
}
