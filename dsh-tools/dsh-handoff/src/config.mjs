/**
 * 本机配置：设备名、中转目录、服务端口、怎么重启服务。
 *
 * 存在 <DSH_HOME>/handoff/config.json。第一次跑任何命令时自动生成，
 * 不猜服务启动方式——猜错就是把人家的服务停了拉不起来。
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

/**
 * @typedef {object} Config
 * @property {string} device 设备名，出现在对端界面上
 * @property {string} mailboxDir 中转目录（可以指向同步盘里的文件夹）
 * @property {number} port 本机 DSH 服务端口；0 表示不检测
 * @property {string[]} startCommand 拉起服务的命令
 * @property {'auto'|'manual'} restart 接收时发现服务在跑怎么办
 * @property {string[]} stopPort 本机监听该端口的进程被当作 DSH 宿主
 */

export const DEFAULT_CONFIG = {
  device: '',
  mailboxDir: '',
  port: 2081,
  startCommand: ['schtasks', '/run', '/tn', 'DSH021-Web'],
  // 自动拉起只有 Windows 那条路；其它平台默认 manual，免得默认值给出一个做不到的承诺
  restart: process.platform === 'win32' ? 'auto' : 'manual',
};

/**
 * 读配置；缺字段用默认值补齐（不写回）。
 * @param {string} home
 * @returns {Config}
 */
export function readConfig(home) {
  const path = join(home, 'handoff', 'config.json');
  const base = {
    ...DEFAULT_CONFIG,
    device: hostname(),
    mailboxDir: join(home, 'handoff'),
    ...(process.platform === 'win32'
      ? {}
      : { startCommand: [] }),
  };
  if (!existsSync(path)) return { ...base, path };
  const stored = JSON.parse(readFileSync(path, 'utf8'));
  return { ...base, ...stored, path };
}

/**
 * 写配置（补齐默认值后落盘）。
 * @param {string} home
 * @param {Partial<Config>} patch
 * @returns {Config}
 */
export function writeConfig(home, patch) {
  const current = readConfig(home);
  const next = { ...current, ...patch };
  delete next.path;
  const path = join(home, 'handoff', 'config.json');
  mkdirSync(join(home, 'handoff'), { recursive: true });
  writeFileSync(path, JSON.stringify(next, null, 2), 'utf8');
  return { ...next, path };
}

/**
 * 中转目录里必须存在的结构。
 * @param {Config} config
 */
export function ensureMailbox(config) {
  mkdirSync(join(config.mailboxDir, 'outbox'), { recursive: true });
}
