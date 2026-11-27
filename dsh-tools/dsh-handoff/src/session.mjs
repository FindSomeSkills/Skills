/**
 * 读一份会话文件、改写 header、把正文帧接回去。
 *
 * 硬约束（实测，违反的代价是会话静默消失）：
 *   首帧的明文必须「恰好一行」，唯一的换行在末尾。DSH 的 assertZstdHeaderFrame
 *   只检查这一条；不满足就报 corrupt，而列表里看起来就像这个会话不存在。
 *
 * 改写只碰第一帧：header 行里 cwd 的字符串值被替换，其它字符原样保留，
 * 重新压成一帧，然后拼接后面所有原始帧的字节。
 */

import { scanFrames } from './frames.mjs';
import { zstdCompressSync, constants, zstdDecompressSync } from 'node:zlib';

const ZSTD_FRAME_OPTIONS = { params: { [constants.ZSTD_c_checksumFlag]: 1 } };

/** 压一帧（带 checksum，跟 DSH 写会话时一致）。 */
export function compress(text) {
  return zstdCompressSync(Buffer.from(text, 'utf8'), ZSTD_FRAME_OPTIONS);
}

/** 解一帧。 */
export function decompress(bytes) {
  return zstdDecompressSync(bytes).toString('utf8');
}

/**
 * 解析一份会话文件。
 * @param {Buffer} buffer
 * @returns {{header: object, headerText: string, frames: number, body: Buffer, bytes: number, tornStart?: number}}
 */
export function readSession(buffer) {
  const { frames, tornStart } = scanFrames(buffer);
  if (frames.length === 0) throw new Error('没有完整帧：文件是空壳或被截断');
  const headerText = decompress(buffer.subarray(frames[0].start, frames[0].end));
  if (headerText.length === 0 || headerText.indexOf('\n') !== headerText.length - 1) {
    throw new Error('首帧不是恰好一行 header（DSH 会把这个会话当成 corrupt，列表里看不到）');
  }
  let header;
  try {
    header = JSON.parse(headerText.slice(0, -1));
  } catch (error) {
    throw new Error(`首帧不是合法 JSON：${error.message}`);
  }
  if (header?.type !== 'session' || typeof header.id !== 'string') {
    throw new Error('首帧不像会话 header');
  }
  return {
    header,
    headerText,
    frames: frames.length,
    body: buffer.subarray(frames[0].end),
    bytes: buffer.length,
    tornStart,
  };
}

/**
 * 文本级替换 header 里的 cwd，其余字符不动。
 * @param {string} headerText 带结尾换行的 header 明文
 * @param {string} newCwd
 * @returns {string}
 */
export function rewriteHeaderCwd(headerText, newCwd) {
  const line = headerText.slice(0, -1);
  const re = /("cwd"\s*:\s*)"(?:[^"\\]|\\.)*"/;
  if (!re.test(line)) throw new Error('header 里没有 cwd 字段');
  const replaced = line.replace(re, (_, prefix) => prefix + JSON.stringify(newCwd));
  if (JSON.parse(replaced).cwd !== newCwd) throw new Error('cwd 改写后自检不一致');
  return replaced + '\n';
}

/**
 * 重写整份会话：只重压首帧，正文逐字节搬运。
 * @param {Buffer} buffer
 * @param {string} newCwd
 * @returns {{buffer: Buffer, header: object, rewroteHeader: boolean}}
 */
export function rebuildSession(buffer, newCwd) {
  const parsed = readSession(buffer);
  if (parsed.header.cwd === newCwd) {
    return { buffer, header: parsed.header, rewroteHeader: false };
  }
  const head = compress(rewriteHeaderCwd(parsed.headerText, newCwd));
  const out = Buffer.concat([head, parsed.body]);
  const check = readSession(out);
  if (check.header.cwd !== newCwd) throw new Error('重建后 cwd 不对');
  if (check.frames !== parsed.frames) throw new Error('重建后帧数变了');
  if (!check.body.equals(parsed.body)) throw new Error('重建后正文变了');
  return { buffer: out, header: check.header, rewroteHeader: true };
}

/** 帧区间列表（给冲突比较用）。 */
export function frameRanges(buffer) {
  return scanFrames(buffer).frames;
}
