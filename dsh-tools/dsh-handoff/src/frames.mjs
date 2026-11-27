/**
 * 多帧 zstd：扫描、单帧解压、单帧重压。
 *
 * 会话文件是「一帧一批事件」的拼接，第一帧必须恰好是一行 header。
 * 改 header 时只能重压第一帧，后面的帧必须原字节搬运——重压会改写历史，
 * 让另一台机器看到无意义的分叉。
 *
 * 扫描逻辑照搬 DSH 0.2.2-rc.5 的结构校验（magic、帧头保留位、块头、checksum），
 * 不依赖 zstd 的流式解码器，所以能给出精确的帧边界。
 */

export const ZSTD_MAGIC = 0xfd2fb528;

/**
 * 扫出完整帧，返回 [start, end) 区间；末尾不完整的帧记为 tornStart。
 * @param {Buffer} buffer
 * @returns {{frames: {start: number, end: number}[], tornStart?: number}}
 */
export function scanFrames(buffer) {
  const frames = [];
  let offset = 0;
  while (offset < buffer.length) {
    const start = offset;
    if (buffer.length - offset < 4) return { frames, tornStart: start };
    if (buffer.readUInt32LE(offset) !== ZSTD_MAGIC) {
      throw new Error(`不是 zstd 帧：字节 ${offset} 处 magic 不对`);
    }
    offset += 4;
    if (offset === buffer.length) return { frames, tornStart: start };
    const descriptor = buffer.readUInt8(offset);
    offset += 1;
    if ((descriptor & 24) !== 0) throw new Error(`帧头保留位非零：字节 ${offset - 1}`);
    const contentSizeFlag = descriptor >>> 6;
    const singleSegment = (descriptor & 32) !== 0;
    const checksum = (descriptor & 4) !== 0;
    const dictionaryFlag = descriptor & 3;
    const dictionaryBytes = dictionaryFlag === 3 ? 4 : dictionaryFlag;
    const contentSizeBytes = contentSizeFlag === 0 ? (singleSegment ? 1 : 0) : 1 << contentSizeFlag;
    const remainingHeaderBytes = (singleSegment ? 0 : 1) + dictionaryBytes + contentSizeBytes;
    if (buffer.length - offset < remainingHeaderBytes) return { frames, tornStart: start };
    offset += remainingHeaderBytes;
    for (;;) {
      if (buffer.length - offset < 3) return { frames, tornStart: start };
      const blockHeader = buffer.readUIntLE(offset, 3);
      offset += 3;
      const lastBlock = (blockHeader & 1) !== 0;
      const blockType = (blockHeader >>> 1) & 3;
      const blockSize = blockHeader >>> 3;
      if (blockType === 3) throw new Error(`块类型保留值：字节 ${offset - 3}`);
      const payloadBytes = blockType === 1 ? 1 : blockSize;
      if (buffer.length - offset < payloadBytes) return { frames, tornStart: start };
      offset += payloadBytes;
      if (lastBlock) break;
    }
    if (checksum) {
      if (buffer.length - offset < 4) return { frames, tornStart: start };
      offset += 4;
    }
    frames.push({ start, end: offset });
  }
  return { frames };
}
