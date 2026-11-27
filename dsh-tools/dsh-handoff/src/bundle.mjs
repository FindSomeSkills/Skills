/**
 * 包格式：一个目录，人能看懂，也方便以后换成单文件容器或网络传输。
 *
 *   <bundle>/
 *     manifest.json                      会话清单 + 附件清单 + 来源平台
 *     sessions/<projectKey>/<id>/<file>  原字节，一个字节不改
 *     attachments/<sha256>               事件里引用到的附件，扁平按哈希
 *     workspace.snippet.json             这些会话所属的工作区记录
 *     mapping.example.json               映射表模板
 *
 * 打包时不改 header：cwd 改写只发生在导入侧，这样包本身可以反复用，
 * 也可以给不同平台各导一次。
 */

import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join, posix, win32 } from 'node:path';
import { collectAttachmentHashes, findAttachment } from './attachments.mjs';
import { SESSION_SUFFIX, sessionRelPath } from './paths.mjs';
import { readSession } from './session.mjs';
import { readWorkspaceFile, listWorkspaces } from './workspace.mjs';

export const BUNDLE_FORMAT = 'dsh-handoff-bundle';

/**
 * 把清单里的相对路径切成段。两种分隔符都认。
 *
 * 为什么需要它：包里的 relPath 是打包那一侧写的。Windows 打包时是
 * `sessions\--C-...--\session-xxx\session.v4.jsonl.zstd`，到了 mac 上
 * `path.join` 会把反斜杠当普通字符，拼出一个不存在的路径——包明明是好的，
 * 校验却报"缺文件"。这个坑只在一侧能复现，所以归一化必须显式做，不能靠 join。
 *
 * @param {string} rel
 * @returns {string[]}
 */
export function splitRelPath(rel) {
  if (typeof rel !== 'string') return [];
  return rel.split(/[\\/]+/).filter((segment) => segment.length > 0 && segment !== '.');
}

/**
 * 用当前平台的分隔符拼出包内文件的真实路径。
 * @param {string} bundleDir
 * @param {string} rel
 * @returns {string}
 */
export function resolveBundlePath(bundleDir, rel) {
  return join(bundleDir, ...splitRelPath(rel));
}
export const BUNDLE_VERSION = 1;

/**
 * 遍历 sessions 根下所有会话文件。
 * @param {string} home
 * @returns {Array<{projectDir: string, sessionDir: string, name: string, path: string}>}
 */
export function listSessionFiles(home) {
  const root = join(home, 'sessions');
  const out = [];
  if (!existsSync(root)) return out;
  for (const project of readdirSync(root, { withFileTypes: true })) {
    if (!project.isDirectory()) continue;
    const projectPath = join(root, project.name);
    for (const session of readdirSync(projectPath, { withFileTypes: true })) {
      if (!session.isDirectory()) continue;
      const sessionPath = join(projectPath, session.name);
      for (const name of readdirSync(sessionPath)) {
        if (!name.startsWith('session.') || !name.endsWith('.zstd')) continue;
        out.push({
          projectDir: project.name,
          sessionDir: session.name,
          name,
          path: join(sessionPath, name),
        });
      }
    }
  }
  return out;
}

/**
 * 读投影缓存里的标题（有就用，没有就算了）。
 * @param {string} home
 * @param {string} id
 * @returns {string|undefined}
 */
export function readTitle(home, id) {
  const dir = join(home, 'storages', 'session_projcache', 'sessions');
  const bare = id.startsWith('session-') ? id.slice('session-'.length) : id;
  for (const name of [`${id}.json`, `${bare}.json`]) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    try {
      const val = JSON.parse(readFileSync(path, 'utf8'))?.record?.rows?.title?.val;
      if (typeof val === 'string' && val.length > 0) return val;
    } catch { /* 缓存坏了不影响搬运 */ }
  }
  return undefined;
}

/**
 * 打包。
 * @param {object} options
 * @param {string} options.home 源 DSH_HOME
 * @param {string} options.out 输出目录（必须不存在或为空）
 * @param {string[]} [options.ids] 只打这些会话
 * @param {string} [options.cwd] 只打这个 cwd 的会话
 * @param {boolean} [options.all]
 * @returns {{manifest: any, bundleDir: string}}
 */
export function pack({ home, out, ids, cwd, all }) {
  if (existsSync(out) && readdirSync(out).length > 0) throw new Error(`目标目录不是空的：${out}`);
  if (!ids && !cwd && !all) throw new Error('要圈定范围：ids / cwd / all 三选一');

  const sessions = [];
  for (const file of listSessionFiles(home)) {
    const buffer = readFileSync(file.path);
    let parsed;
    try {
      parsed = readSession(buffer);
    } catch (error) {
      sessions.push({ file, error: error.message });
      continue;
    }
    if (ids && !ids.includes(parsed.header.id)) continue;
    if (cwd && parsed.header.cwd !== cwd) continue;
    sessions.push({ file, buffer, parsed });
  }
  const usable = sessions.filter((entry) => entry.buffer !== undefined);
  if (usable.length === 0) throw new Error('没挑到任何可用会话');
  const rejected = sessions.filter((entry) => entry.buffer === undefined);
  if (rejected.length > 0 && ids) {
    throw new Error(`指定的会话里有读不了的：${rejected.map((r) => `${r.file.name}: ${r.error}`).join('; ')}`);
  }

  mkdirSync(out, { recursive: true });
  const manifest = {
    format: BUNDLE_FORMAT,
    bundleVersion: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    source: { platform: process.platform, home, sessionFormatVersion: usable[0].parsed.header.version },
    sessions: [],
    attachments: [],
  };
  const attachmentDir = join(out, 'attachments');
  const seen = new Set();

  for (const entry of usable) {
    const { header, buffer } = { header: entry.parsed.header, buffer: entry.buffer };
    const rel = join('sessions', sessionRelPath(header.cwd, header.id, entry.file.name));
    const dest = join(out, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, buffer);

    for (const hash of collectAttachmentHashes(buffer)) {
      if (seen.has(hash)) continue;
      seen.add(hash);
      const source = findAttachment(home, hash);
      if (!source) {
        manifest.attachments.push({ sha256: hash, missing: true });
        continue;
      }
      mkdirSync(attachmentDir, { recursive: true });
      copyFileSync(source, join(attachmentDir, hash));
      manifest.attachments.push({ sha256: hash, bytes: statSync(source).size });
    }

    manifest.sessions.push({
      id: header.id,
      cwd: header.cwd,
      title: readTitle(home, header.id),
      createdAt: header.createdAt,
      isSeeded: header.isSeeded,
      agentPreset: header.agentPreset,
      fileName: entry.file.name,
      frames: entry.parsed.frames,
      bytes: buffer.length,
      sha256: createHash('sha256').update(buffer).digest('hex'),
      relPath: splitRelPath(rel).join('/'),
    });
  }

  // workspace 片段：只带这些会话确实归属的工作区
  const workspace = readWorkspaceFile(home);
  const snippet = { workspaces: [] };
  if (workspace.exists) {
    const wanted = new Set(manifest.sessions.map((s) => s.id));
    for (const { record } of listWorkspaces(workspace.data)) {
      const mine = (record.sessionIds ?? []).filter((id) => wanted.has(id));
      if (mine.length === 0) continue;
      snippet.workspaces.push({ path: record.path, title: record.title, sessionIds: mine });
    }
  }
  writeFileSync(join(out, 'workspace.snippet.json'), JSON.stringify(snippet, null, 2));

  const isWindows = process.platform === 'win32';
  writeFileSync(join(out, 'mapping.example.json'), JSON.stringify({
    note: '导入前改这个文件：把来源路径映射到本机真实存在的目录。最长前缀优先，必须停在路径段边界上。',
    cwdMap: [isWindows
      ? { from: 'C:\\Users\\you\\Documents\\KB', to: '/Users/you/Documents/KB' }
      : { from: '/Users/you/Documents/KB', to: 'C:\\Users\\you\\Documents\\KB' }],
  }, null, 2));

  manifest.totals = {
    sessions: manifest.sessions.length,
    bytes: manifest.sessions.reduce((sum, s) => sum + s.bytes, 0),
    attachments: manifest.attachments.filter((a) => !a.missing).length,
    attachmentBytes: manifest.attachments.reduce((sum, a) => sum + (a.bytes ?? 0), 0),
    missingAttachments: manifest.attachments.filter((a) => a.missing).length,
    skippedFiles: rejected.length,
  };
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return { manifest, bundleDir: out, skipped: rejected.map((r) => r.file.path) };
}

/**
 * 校验包的内部一致性：每个会话文件的 sha256 和首帧都要过。
 * @param {string} bundleDir
 * @returns {{ok: boolean, problems: string[], manifest: any}}
 */
export function verifyBundle(bundleDir) {
  const manifest = JSON.parse(readFileSync(join(bundleDir, 'manifest.json'), 'utf8'));
  if (manifest.format !== BUNDLE_FORMAT) throw new Error('不是本工具的包');
  const problems = [];
  for (const entry of manifest.sessions) {
    const path = resolveBundlePath(bundleDir, entry.relPath);
    if (!existsSync(path)) {
      problems.push(`${entry.id}: 缺文件 ${entry.relPath}`);
      continue;
    }
    const buffer = readFileSync(path);
    const digest = createHash('sha256').update(buffer).digest('hex');
    if (digest !== entry.sha256) problems.push(`${entry.id}: sha256 不符`);
    try {
      const parsed = readSession(buffer);
      if (parsed.header.id !== entry.id) problems.push(`${entry.id}: header id 不一致`);
      if (parsed.header.cwd !== entry.cwd) problems.push(`${entry.id}: header cwd 与清单不一致`);
    } catch (error) {
      problems.push(`${entry.id}: ${error.message}`);
    }
  }
  for (const attachment of manifest.attachments) {
    if (attachment.missing) continue;
    const path = join(bundleDir, 'attachments', attachment.sha256);
    if (!existsSync(path)) problems.push(`附件 ${attachment.sha256.slice(0, 12)}…: 缺文件`);
    else if (createHash('sha256').update(readFileSync(path)).digest('hex') !== attachment.sha256) {
      problems.push(`附件 ${attachment.sha256.slice(0, 12)}…: 内容与哈希不符`);
    }
  }
  return { ok: problems.length === 0, problems, manifest };
}

/**
 * 把来源 cwd 映射到本机路径（最长前缀优先，前缀必须停在路径段边界）。
 * 拼接用**目标侧**的路径规则：Windows → mac 要拼出 /Users/...，
 * 用 win32.join 会拼成 \Users\...，目标机不认识。
 * @param {string} cwd
 * @param {Array<{from: string, to: string}>} cwdMap
 * @param {NodeJS.Platform} [platform]
 * @returns {string|undefined}
 */
export function mapCwd(cwd, cwdMap, platform = process.platform) {
  const caseFold = platform === 'win32';
  const norm = (value) => (caseFold ? value.toLowerCase() : value);
  let best;
  for (const entry of cwdMap) {
    if (typeof entry?.from !== 'string' || typeof entry?.to !== 'string') {
      throw new Error('映射表每项必须是 {from, to} 两个字符串');
    }
    const from = norm(entry.from);
    const candidate = norm(cwd);
    if (candidate === from) {
      if (!best || entry.from.length > best.from.length) best = { ...entry, rest: '' };
      continue;
    }
    if (!(candidate.startsWith(from) && /[\\/]/.test(candidate.charAt(from.length)))) continue;
    if (!best || entry.from.length > best.from.length) best = { ...entry, rest: cwd.slice(entry.from.length) };
  }
  if (!best) return undefined;
  const joinApi = best.to.startsWith('/') ? posix : win32;
  return joinApi.join(best.to, ...best.rest.split(/[\\/]+/).filter(Boolean));
}

/** 导出会话文件名常量，给调用方省一次导入。 */
export { SESSION_SUFFIX };
