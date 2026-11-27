/**
 * 用 git 当中转（替代同步盘）。
 *
 * 为什么可以直接用：中转目录的结构就是「一台设备一个文件夹，里面一张票一个子目录」，
 * 天然没有共享文件，git 的合并几乎不会冲突。真正会冲突的只有本地状态（seen.json、
 * devices.json），那两个进 .gitignore，只在各自机器上存在。
 *
 * 几条硬规矩写进代码，别指望人记：
 *   - 不 force、不 reset --hard、不 rebase：票是唯一副本，强推等于删别人的东西。
 *   - 每次命令都带自己的身份，不依赖本机 git config（没配 user.name 的机器也能用）。
 *   - 拉取只做 fast-forward；真分叉了尝试普通 merge，冲突就 abort 并如实报，不留半截状态。
 *   - 提交信息写清「哪些票」，git log 里能直接看出谁给谁发了什么。
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const IDENTITY = ['-c', 'user.name=dsh-handoff', '-c', 'user.email=dsh-handoff@localhost'];
// 本地状态用 .git/info/exclude 排除，不用 .gitignore：
// .gitignore 是要提交的文件，两台机器各自 init 会在合并时撞「双方都新增同一文件」。
// info/exclude 只在本克隆生效，永远不进仓库，也就没有冲突面。
const LOCAL_EXCLUDES = [
  'config.json',      // 设备名、端口、映射表：本机配置，不该进公共仓库
  'seen.json',
  'devices.json',
  '*.tmp-handoff',
  'receive-*.log',
  'last-receive.json',
];

/** 把本地状态写进这个克隆自己的排除表。 */
function ensureLocalExcludes(dir) {
  const file = join(dir, '.git', 'info', 'exclude');
  const current = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const lines = new Set(current.split(/\r?\n/));
  let added = '';
  for (const pattern of LOCAL_EXCLUDES) {
    if (!lines.has(pattern)) added += `${pattern}\n`;
  }
  if (added === '') return;
  try {
    writeFileSync(file, `${current}${current.endsWith('\n') || current === '' ? '' : '\n'}${added}`, 'utf8');
  } catch { /* 只读克隆不影响主流程 */ }
}

/** 跑一条 git，返回码不抛。 */
function runGitOnce(dir, args) {
  try {
    const stdout = execFileSync('git', ['-C', dir, ...IDENTITY, ...args], {
      encoding: 'utf8',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
    });
    return { ok: true, code: 0, stdout, stderr: '' };
  } catch (error) {
    return {
      ok: false,
      code: typeof error.status === 'number' ? error.status : -1,
      stdout: String(error.stdout ?? ''),
      stderr: String(error.stderr ?? error.message ?? ''),
    };
  }
}

/** 联网命令：走 HTTP/1.1 更稳（实测有些代理下 HTTP/2 的 POST 会被 reset）。 */
const NETWORK_VERBS = new Set(['fetch', 'push', 'pull', 'ls-remote', 'clone']);
const HTTP11 = ['-c', 'http.version=HTTP/1.1'];

/**
 * 跑 git；联网命令失败时换 HTTP/1.1 再试一次。
 * 只重试一次，命令本身有超时，不会卡死。
 */
function git(dir, args) {
  const first = runGitOnce(dir, args);
  const isNetwork = args.some((arg) => NETWORK_VERBS.has(arg));
  if (first.ok || !isNetwork) return first;

  const looksLikeTransport = /Connection was reset|Recv failure|Could not connect|timed out|Empty reply|connection to|SSL|TLS|502|503/i
    .test(first.stderr);
  if (!looksLikeTransport) return first;

  const retry = runGitOnce(dir, [...HTTP11, ...args]);
  if (retry.ok) return { ...retry, note: '首次失败，已用 HTTP/1.1 重试成功' };
  return { ...retry, stderr: `${first.stderr}\n--- 用 HTTP/1.1 重试后 ---\n${retry.stderr}` };
}

/**
 * 这个目录是不是 git 工作树，以及它的远端、分支、脏不脏。
 * @param {string} dir
 * @returns {{isRepo: boolean, branch: string, remote: string, dirty: number, error?: string}}
 */
export function repoSummary(dir) {
  if (!existsSync(join(dir, '.git'))) {
    return { isRepo: false, branch: '', remote: '', dirty: 0, error: '.git 不存在，这个目录还不是仓库' };
  }
  const branch = git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const remote = git(dir, ['remote', 'get-url', 'origin']);
  const statusOut = git(dir, ['status', '--porcelain']);
  return {
    isRepo: true,
    branch: branch.ok ? branch.stdout.trim() : '',
    remote: remote.ok ? remote.stdout.trim() : '',
    dirty: statusOut.ok ? statusOut.stdout.split(/\r?\n/).filter(Boolean).length : 0,
  };
}

/**
 * 把一个普通目录变成中转仓库：初始化、写 .gitignore、可选设远端、首次提交。
 * @param {object} options
 * @param {string} options.dir
 * @param {string} [options.remote]
 * @param {string} [options.branch]
 * @returns {{created: boolean, remote: string, branch: string}}
 */
export function initMailbox({ dir, remote, branch = 'main' }) {
  const hadRepo = existsSync(join(dir, '.git'));
  if (!hadRepo) {
    const init = git(dir, ['init', '-b', branch]);
    if (!init.ok) throw new Error(`git init 失败：${init.stderr.trim()}`);
  }
  ensureLocalExcludes(dir);
  if (remote) {
    const existing = git(dir, ['remote', 'get-url', 'origin']);
    if (existing.ok) git(dir, ['remote', 'set-url', 'origin', remote]);
    else git(dir, ['remote', 'add', 'origin', remote]);
  }
  const summary = repoSummary(dir);
  return { created: !hadRepo, remote: summary.remote, branch: summary.branch || branch };
}

/**
 * 拉取。只 fast-forward；真分叉就普通 merge；冲突就 abort，不留半截。
 * @param {string} dir
 * @returns {{pulled: boolean, commits: number, note: string}}
 */
export function pullMailbox(dir) {
  const summary = repoSummary(dir);
  if (!summary.isRepo) throw new Error(summary.error);
  ensureLocalExcludes(dir);
  if (!summary.remote) throw new Error('这个仓库还没有远端（git remote add origin <url>）');

  const fetch = git(dir, ['fetch', '--prune', 'origin']);
  if (!fetch.ok) throw new Error(`git fetch 失败：${fetch.stderr.trim()}`);

  // 远端还是空的（第一次推之前）：没东西可合，直接返回
  const target = `origin/${summary.branch || 'main'}`;
  const remoteRef = git(dir, ['rev-parse', '--verify', '--quiet', target]);
  if (!remoteRef.ok) return { pulled: false, commits: 0, note: '远端还是空的，等第一次推送' };

  const before = git(dir, ['rev-parse', 'HEAD']);
  const merge = git(dir, ['merge', '--ff-only', target]);
  if (merge.ok) {
    const after = git(dir, ['rev-parse', 'HEAD']);
    const commits = before.ok && after.ok && before.stdout.trim() !== after.stdout.trim() ? 1 : 0;
    return { pulled: commits > 0, commits, note: commits > 0 ? '已快进到远端最新' : '已经是最新' };
  }

  // 真分叉：只在「不同文件」的情况下能自动合；同一张票被两边改就是冲突
  const autoMerge = git(dir, ['merge', '--no-edit', target]);
  if (autoMerge.ok) return { pulled: true, commits: 1, note: '两边都有新提交，已普通合并' };

  git(dir, ['merge', '--abort']);
  throw new Error(`远端和本地分叉了，自动合并失败，已经回滚到干净状态。手动处理前先别推送。\n${autoMerge.stderr.trim()}`);
}

/**
 * 把本地改动提交并推上去。被拒时先拉一次再推一次，绝不强推。
 * @param {object} options
 * @param {string} options.dir
 * @param {string} [options.message]
 * @returns {{committed: boolean, pushed: boolean, note: string}}
 */
export function pushMailbox({ dir, message }) {
  const summary = repoSummary(dir);
  if (!summary.isRepo) throw new Error(summary.error);
  // 克隆来的仓库没有走过 init：每次推之前补一次，保证本地状态不会误进提交
  ensureLocalExcludes(dir);
  if (!summary.remote) throw new Error('这个仓库还没有远端（git remote add origin <url>）');

  let committed = false;
  if (summary.dirty > 0) {
    const add = git(dir, ['add', '-A']);
    if (!add.ok) throw new Error(`git add 失败：${add.stderr.trim()}`);
    const commit = git(dir, ['commit', '-m', message || 'handoff: 更新中转']);
    if (!commit.ok) throw new Error(`git commit 失败：${commit.stderr.trim()}`);
    committed = true;
  }

  pullMailbox(dir);
  const branch = summary.branch || 'main';
  // 远端还没有这个分支时（首次推送）就没有 origin/<branch> 可比较，退回数本地提交
  const aheadOut = git(dir, ['rev-list', '--count', `origin/${branch}..HEAD`]);
  const allLocal = git(dir, ['rev-list', '--count', 'HEAD']);
  const ahead = aheadOut.ok
    ? Number(aheadOut.stdout.trim())
    : (allLocal.ok ? Number(allLocal.stdout.trim()) : 0);
  let push = git(dir, ['push', 'origin', `HEAD:${branch}`]);
  if (!push.ok) {
    // 一次调和后再试；仍然失败就如实报，不强推
    pullMailbox(dir);
    push = git(dir, ['push', 'origin', `HEAD:${summary.branch || 'main'}`]);
  }
  if (!push.ok) throw new Error(`git push 失败（没有强推）：${push.stderr.trim()}`);
  return {
    committed,
    pushed: ahead > 0,
    note: ahead > 0
      ? `推送了 ${ahead} 个提交${committed ? '' : '（提交是上一次留下的）'}`
      : '远端已是最新，没有待推内容',
  };
}

/**
 * 清掉过期的票。默认只列出，不删。
 * @param {object} options
 * @param {string} options.dir 中转目录
 * @param {number} [options.olderThanDays] 默认 7 天
 * @param {boolean} [options.apply] true 才真删
 * @returns {{candidates: Array<{path: string, id: string, ageDays: number, takenBy: string[]}>, deleted: number}}
 */
export function pruneTickets({ dir, olderThanDays = 7, apply = false }) {
  const outbox = join(dir, 'outbox');
  const candidates = [];
  if (!existsSync(outbox)) return { candidates, deleted: 0 };
  const cutoff = Date.now() - olderThanDays * 24 * 3600 * 1000;

  for (const sender of readdirSync(outbox, { withFileTypes: true })) {
    if (!sender.isDirectory()) continue;
    const senderDir = join(outbox, sender.name);
    for (const entry of readdirSync(senderDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const ticketDir = join(senderDir, entry.name);
      const stat = statSync(ticketDir);
      const takenBy = readdirSync(ticketDir)
        .filter((name) => name.startsWith('.receipt-'))
        .map((name) => name.replace(/^\.receipt-/, '').replace(/\.json$/, ''));
      // 目录名的前半段是本地时间戳 yyyymmddHHMMSS
      const stamp = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(entry.name);
      const created = stamp
        ? new Date(Number(stamp[1]), Number(stamp[2]) - 1, Number(stamp[3]),
          Number(stamp[4]), Number(stamp[5]), Number(stamp[6])).getTime()
        : stat.mtimeMs;
      const ageDays = Math.floor((Date.now() - created) / (24 * 3600 * 1000));
      if (created > cutoff) continue;
      candidates.push({ path: ticketDir, id: entry.name, ageDays, takenBy });
      if (apply) rmSync(ticketDir, { recursive: true, force: true });
    }
  }
  return { candidates, deleted: apply ? candidates.length : 0 };
}

/** 导出给测试用。 */
export { ensureLocalExcludes, git as runGit };
