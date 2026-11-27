/**
 * 中转目录：一个文件夹，谁写进去谁在里面放一张票，别的设备读别人的票。
 *
 *   <mailbox>/
 *     outbox/<设备>/<时间戳>-<8位随机>/
 *         envelope.json     谁发的、发给谁（空=广播）、几个会话
 *         manifest.json     包本身（复用 bundle 格式）
 *         sessions/... attachments/... workspace.snippet.json
 *     seen.json             本机已处理过的票（设备+戳），防重复
 *
 * 为什么用文件夹而不是直连：同步盘、U 盘、局域网共享都能当它，用户换传输方式
 * 不用改工具。代价是延迟取决于传输层，所以界面上要显示"等待送达"。
 */

import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ENVELOPE_FILE = 'envelope.json';

/** 时间戳：用本地时间，别让人按 UTC 去对表。 */
function stamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
    + `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

/**
 * 写一张票。
 * @param {object} options
 * @param {string} options.mailboxDir
 * @param {string} options.device 发送方
 * @param {string} [options.to] 目标设备；空 = 广播
 * @param {string[]} options.sessionIds
 * @param {(dir: string) => void} options.fill 由调用方把包内容写进这个目录
 * @returns {{id: string, dir: string, envelope: object}}
 */
export function createTicket({ mailboxDir, device, to, sessionIds, fill }) {
  const id = `${stamp()}-${randomBytes(4).toString('hex')}`;
  const dir = join(mailboxDir, 'outbox', device, id);
  mkdirSync(dir, { recursive: true });
  fill(dir);
  const envelope = {
    id,
    from: device,
    to: to ?? '',
    createdAt: new Date().toISOString(),
    sessionIds,
  };
  writeFileSync(join(dir, ENVELOPE_FILE), JSON.stringify(envelope, null, 2), 'utf8');
  return { id, dir, envelope };
}

/**
 * 扫描所有设备投递的票，跳过自己发的和已处理的。
 * @param {object} options
 * @param {string} options.mailboxDir
 * @param {string} options.device 本机设备名
 * @returns {Array<{id: string, from: string, dir: string, envelope: object}>}
 */
export function listTickets({ mailboxDir, device }) {
  const outbox = join(mailboxDir, 'outbox');
  if (!existsSync(outbox)) return [];
  const seen = readSeen(mailboxDir);
  const tickets = [];
  for (const sender of readdirSync(outbox, { withFileTypes: true })) {
    if (!sender.isDirectory() || sender.name === device) continue;
    const senderDir = join(outbox, sender.name);
    for (const entry of readdirSync(senderDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = join(senderDir, entry.name);
      const envelopePath = join(dir, ENVELOPE_FILE);
      if (!existsSync(envelopePath)) continue; // 还在写
      let envelope;
      try {
        envelope = JSON.parse(readFileSync(envelopePath, 'utf8'));
      } catch {
        continue; // 票坏了就别碰，可能是同步盘半截
      }
      if (envelope.to && envelope.to !== device) continue;
      if (seen.includes(envelope.id)) continue;
      recordSeenDevice(mailboxDir, envelope.from ?? sender.name);
      tickets.push({ id: envelope.id, from: envelope.from ?? sender.name, dir, envelope });
    }
  }
  tickets.sort((a, b) => a.id.localeCompare(b.id));
  return tickets;
}

/**
 * 已处理列表。
 * @param {string} mailboxDir
 * @returns {string[]}
 */
export function readSeen(mailboxDir) {
  const path = join(mailboxDir, 'seen.json');
  if (!existsSync(path)) return [];
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    return Array.isArray(data.seen) ? data.seen : [];
  } catch {
    return [];
  }
}

/**
 * 记一张票已处理。
 * @param {string} mailboxDir
 * @param {string} id
 */
export function markSeen(mailboxDir, id) {
  const seen = readSeen(mailboxDir);
  if (!seen.includes(id)) seen.push(id);
  writeFileSync(join(mailboxDir, 'seen.json'), JSON.stringify({ seen }, null, 2), 'utf8');
}

/**
 * 内容摘要，用来在界面上对账（防止同步盘传了半截）。
 * @param {string} dir
 * @param {string[]} sessionIds
 * @returns {string}
 */
export function ticketDigest(dir, sessionIds) {
  const hash = createHash('sha256');
  hash.update(join(dir, 'manifest.json'));
  for (const id of sessionIds) hash.update(id);
  return hash.digest('hex').slice(0, 16);
}

// ─────────────────────────────────────────────────────────────
// 设备记录与回执：解决「发出去以后没有任何反应」
// ─────────────────────────────────────────────────────────────

const DEVICES_FILE = 'devices.json';
const RECEIPT_PREFIX = '.receipt-';

/**
 * 记一笔「这台设备在这个中转目录里出现过」。
 * @param {string} mailboxDir
 * @param {string} device
 */
export function recordSeenDevice(mailboxDir, device) {
  if (typeof device !== 'string' || device.length === 0) return;
  const path = join(mailboxDir, DEVICES_FILE);
  let data = { devices: {} };
  if (existsSync(path)) {
    try {
      data = JSON.parse(readFileSync(path, 'utf8'));
      if (!data || typeof data !== 'object') data = { devices: {} };
      if (!data.devices || typeof data.devices !== 'object') data.devices = {};
    } catch {
      data = { devices: {} };
    }
  }
  data.devices[device] = new Date().toISOString();
  try {
    writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
  } catch { /* 中转目录只读时不影响主流程 */ }
}

/**
 * 中转目录里出现过的设备。
 * @param {string} mailboxDir
 * @returns {Array<{name: string, lastSeen: string}>}
 */
export function listDevices(mailboxDir) {
  const path = join(mailboxDir, DEVICES_FILE);
  if (!existsSync(path)) return [];
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    return Object.entries(data.devices ?? {})
      .map(([name, lastSeen]) => ({ name, lastSeen: String(lastSeen) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

/**
 * 收下之后在票里留一张回执，发送方那边就能看到「已被谁接收」。
 * 中转目录对收件方只读时写不进去，静默跳过——回执是加分项，不是前置条件。
 * @param {string} ticketDir
 * @param {string} device
 * @returns {boolean} 是否写成功
 */
export function markTaken(ticketDir, device) {
  try {
    writeFileSync(join(ticketDir, `${RECEIPT_PREFIX}${device}.json`), JSON.stringify({
      device,
      at: new Date().toISOString(),
    }, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

/**
 * 本机发出去的票，以及对方有没有留回执。
 * @param {object} options
 * @param {string} options.mailboxDir
 * @param {string} options.device
 * @returns {Array<{id: string, dir: string, createdAt: string, sessionCount: number, takenBy: string[]}>}
 */
export function listSent({ mailboxDir, device }) {
  const dir = join(mailboxDir, 'outbox', device);
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const ticketDir = join(dir, entry.name);
    const envelopePath = join(ticketDir, ENVELOPE_FILE);
    if (!existsSync(envelopePath)) continue;
    let envelope;
    try {
      envelope = JSON.parse(readFileSync(envelopePath, 'utf8'));
    } catch {
      continue;
    }
    const takenBy = readdirSync(ticketDir)
      .filter((name) => name.startsWith(RECEIPT_PREFIX) && name.endsWith('.json'))
      .map((name) => name.slice(RECEIPT_PREFIX.length, -'.json'.length));
    out.push({
      id: envelope.id ?? entry.name,
      dir: ticketDir,
      createdAt: envelope.createdAt ?? '',
      sessionCount: (envelope.sessionIds ?? []).length,
      takenBy,
    });
  }
  out.sort((a, b) => b.id.localeCompare(a.id));
  return out;
}
