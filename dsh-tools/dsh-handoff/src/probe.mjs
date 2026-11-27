/**
 * 探测目标 DSH_HOME 是否正在被使用。
 *
 * 结论先说：Windows 上这件事没有可靠信号。会话写锁是进程内的命名信号量
 * （`Local\dsh-session-lock-<sha256>`），不落文件；DSH_HOME 通常走环境变量，
 * 进程命令行里看不到。
 *
 * POSIX 上有 `session.lock` 文件，但**文件存在不等于有人在用**：DSH 用 flock 加锁，
 * 进程退出后文件留在原地。0.1.1 之前只要看到这个文件就判定「宿主在跑」，在 mac 上
 * 直接把正常关闭的服务当成还在跑（实测：五个 0 字节的陈旧锁，只有一个被新宿主持有）。
 *
 * 所以这里按「有没有进程真的持有这个文件」来判断：一次 lsof 问全部锁路径。
 * 查不出来（没装 lsof）就报 unknown，让调用方决定，而不是猜。
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 收集会话树里的 session.lock 文件。
 * @param {string} home
 * @returns {string[]}
 */
export function collectLockFiles(home) {
  const sessionsRoot = join(home, 'sessions');
  const found = [];
  if (!existsSync(sessionsRoot)) return found;
  const stack = [sessionsRoot];
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name === 'session.lock') found.push(full);
    }
  }
  return found;
}

/**
 * 问 lsof：这些文件现在有没有进程持有。
 * @param {string[]} paths
 * @returns {Map<string, 'held'|'free'|'unknown'>}
 */
export function probeLocksWithLsof(paths) {
  const verdict = new Map();
  if (paths.length === 0) return verdict;
  if (process.platform === 'win32') {
    // Windows 上不该出现这些文件；真出现了也无从判断，按未知处理
    for (const path of paths) verdict.set(path, 'unknown');
    return verdict;
  }
  // -F n 只输出字段行（n<name>），路径里有空格也不会被拆开
  let out;
  try {
    out = execFileSync('lsof', ['-F', 'n', '--', ...paths], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 20000,
      windowsHide: true,
    });
  } catch (error) {
    // lsof 的退出码 1 = 没有任何进程持有这些文件（正常结果，不是错误）
    if (error && error.status === 1) {
      for (const path of paths) verdict.set(path, 'free');
      return verdict;
    }
    for (const path of paths) verdict.set(path, 'unknown');
    return verdict;
  }
  const held = new Set(
    out.split(/\r?\n/).filter((line) => line.startsWith('n')).map((line) => line.slice(1)),
  );
  for (const path of paths) verdict.set(path, held.has(path) ? 'held' : 'free');
  return verdict;
}

/**
 * 判断目标 DSH_HOME 现在能不能安全写入。
 * @param {string} home
 * @param {{lockProbe?: (paths: string[]) => Map<string, 'held'|'free'|'unknown'>}} [options]
 * @returns {{hits: Array<object>, staleLocks: string[], unknowns: string[], reliable: boolean}}
 *   hits       —— 确认在用的迹象（只有这些才拦写入）
 *   staleLocks —— 存在但没人持有的锁文件（信息性，不拦）
 *   unknowns   —— 查不出来的项（调用方自己决定）
 */
export function probeLiveDsh(home, options = {}) {
  const hits = [];
  const lockProbe = options.lockProbe ?? probeLocksWithLsof;

  const locks = collectLockFiles(home);
  const verdict = lockProbe(locks);
  const staleLocks = [];
  const unknowns = [];
  for (const path of locks) {
    const state = verdict.get(path) ?? 'unknown';
    if (state === 'held') hits.push({ kind: 'lock-held', path });
    else if (state === 'free') staleLocks.push(path);
    else unknowns.push(path);
  }

  if (process.platform === 'win32') {
    try {
      const script = "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | "
        + 'Where-Object { $_.CommandLine -and $_.CommandLine -match \'dsh\' } | '
        + 'Select-Object -First 30 ProcessId,CommandLine | ConvertTo-Json -Compress';
      const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
        encoding: 'utf8', timeout: 15000, windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
      if (raw) {
        const rows = JSON.parse(raw);
        for (const row of Array.isArray(rows) ? rows : [rows]) {
          if (!row?.CommandLine || row.ProcessId === process.pid) continue;
          // 工具自己的 shell 会把 --home 带进命令行，会自己举报自己
          if (row.CommandLine.includes('dsh-subprocess-local')) continue;
          if (!row.CommandLine.toLowerCase().includes(home.toLowerCase())) continue;
          hits.push({ kind: 'process', pid: row.ProcessId, command: row.CommandLine.slice(0, 200) });
        }
      }
    } catch {
      unknowns.push('拿不到进程列表');
    }
  }

  return { hits, staleLocks, unknowns, reliable: hits.length > 0 };
}
