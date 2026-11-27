#!/usr/bin/env node
/**
 * dsh-handoff — 把 DSH 会话从一台机器搬到另一台继续用。
 *
 *   status  本机有什么：会话、cwd、路径是否自洽、归哪个工作区
 *   pack    打一个包（原字节 + 附件 + workspace 片段 + 映射模板）
 *   verify  校验包（哈希、首帧、附件）
 *   plan    算导入计划，不写盘
 *   apply   执行导入（要 --yes）
 *
 * 不做的事：不读不写 .credentials.yaml；不新建工作区；不删任何东西。
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { listSessionFiles, pack, readTitle, splitRelPath, verifyBundle } from '../src/bundle.mjs';
import { applyPlan, planImport } from '../src/apply.mjs';
import { probeLiveDsh } from '../src/probe.mjs';
import { readSession } from '../src/session.mjs';
import { encodeSegment, projectKey } from '../src/paths.mjs';
import { listWorkspaces, readWorkspaceFile } from '../src/workspace.mjs';
import { canonicalPath } from '../src/util.mjs';
import { ensureMailbox, readConfig, writeConfig } from '../src/config.mjs';
import { createTicket, listDevices, listSent, listTickets, markSeen, markTaken, recordSeenDevice } from '../src/mailbox.mjs';
import { buildReceiveScript, cleanupStaleTask, detectHostPid, readLastResult, scheduleNow } from '../src/restart.mjs';
import { initMailbox, pruneTickets, pullMailbox, pushMailbox, repoSummary } from '../src/gittransport.mjs';
import { fileURLToPath } from 'node:url';

const USAGE = `dsh-handoff — DSH 会话跨机搬运

  status [--home <DSH_HOME>] [--json]
      列出本机会话：id、cwd、标题、帧数、归属工作区、路径是否自洽。

  pack --out <目录> (--ids a,b | --cwd <路径> | --all) [--home <DSH_HOME>]
      打一个包。会话文件逐字节复制，不改 header。

  verify <包目录>
      校验包的哈希、首帧、附件。

  plan <包目录> [--home <DSH_HOME>] [--map <映射表>] [--keep-cwd]
      只算不写：每个会话会落到哪、和本地同 id 文件是什么关系。

  apply <包目录> [--home <DSH_HOME>] [--map <映射表>] [--keep-cwd] --yes [--no-workspace]
      执行导入。写盘前要求 --yes（DSH 必须先停）。

  config [--device 名] [--mailbox 目录] [--port N] [--start "命令"] [--restart auto|manual] [--map 映射表]
      看或改本机配置。中转目录指向同步盘里的文件夹就能跨机传。

  send (--ids a,b | --cwd <路径> | --all) [--to 设备] [--home <DSH_HOME>]
      打包并投进中转目录的 outbox/<本机>/。

  inbox [--home <DSH_HOME>]
      看有哪些票等着接收，以及上一次接收的结果。

  receive [<票号>] [--map <映射表>] [--keep-cwd] --yes [--no-restart]
      接收一张票。本机 DSH 在跑时（restart=auto）自动安排「停服务 → 导入 → 拉起」，
      由一次性计划任务执行；结果写在 handoff/last-receive.json。

  sync [--remote <url>] [--init] [--message <说明>] [--home <DSH_HOME>]
      用 git 当中转：把中转目录的改动提交并推上去（不 force、不 reset）。
      --init 会先把这个目录变成仓库并写 .gitignore（seen.json / devices.json 不进仓库）。

  pull [--home <DSH_HOME>]
      只从远端拉取（只 fast-forward，真分叉才普通 merge，冲突自动回滚并报错）。

  prune [--older-than 7] --yes [--home <DSH_HOME>]
      删掉过期的票（默认只看不删）。删完记得 sync 一次。

  映射表长这样，最长前缀优先，必须停在路径段边界上：
      {"cwdMap":[{"from":"C:\\\\Users\\\\you\\\\Documents\\\\KB","to":"/Users/you/Documents/KB"}]}
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      opts._.push(token);
      continue;
    }
    const name = token.slice(2);
    if (['all', 'json', 'yes', 'keep-cwd', 'no-workspace', 'help', 'i-stopped-dsh', 'init'].includes(name)) {
      opts[name] = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`${token} 缺值`);
    opts[name] = value;
    i++;
  }
  return opts;
}

function resolveHome(explicit) {
  return explicit ?? process.env.DSH_HOME ?? join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.dsh');
}

async function cmdStatus(opts) {
  const home = resolveHome(opts.home);
  const workspace = readWorkspaceFile(home);
  const owners = new Map();
  if (workspace.exists) {
    for (const { record } of listWorkspaces(workspace.data)) {
      for (const id of record.sessionIds ?? []) owners.set(id, record.path);
    }
  }

  const rows = [];
  for (const file of listSessionFiles(home)) {
    let info;
    try {
      const buffer = readFileSync(file.path);
      const parsed = readSession(buffer);
      const expected = join(projectKey(parsed.header.cwd), encodeSegment(parsed.header.id), file.name);
      const actual = join(file.projectDir, file.sessionDir, file.name);
      let pathMatches = expected === actual;
      let alias = false;
      if (!pathMatches) {
        const canonicalExpected = await canonicalPath(join(home, 'sessions', expected));
        const canonicalActual = await canonicalPath(file.path);
        if (canonicalExpected === canonicalActual) { pathMatches = true; alias = true; }
      }
      info = {
        id: parsed.header.id,
        cwd: parsed.header.cwd,
        title: readTitle(home, parsed.header.id),
        frames: parsed.frames,
        bytes: parsed.bytes,
        isSeeded: parsed.header.isSeeded,
        pathMatches,
        alias,
        workspace: owners.get(parsed.header.id) ?? null,
      };
    } catch (error) {
      info = { id: file.sessionDir, error: error.message, path: file.path };
    }
    rows.push({ ...info, name: file.name });
  }

  const report = {
    home,
    platform: process.platform,
    total: rows.length,
    broken: rows.filter((row) => row.error).length,
    unclaimed: rows.filter((row) => !row.error && !row.workspace).length,
    pathMismatch: rows.filter((row) => !row.error && !row.pathMatches).length,
    workspaces: workspace.exists
      ? listWorkspaces(workspace.data).map(({ id, record }) => ({
        id, path: record.path, title: record.title, sessions: (record.sessionIds ?? []).length,
      }))
      : [],
    rows,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }
  console.log(`${home}  ·  ${process.platform}  ·  ${report.total} 个会话（坏 ${report.broken}，未归属 ${report.unclaimed}，路径不自洽 ${report.pathMismatch}）`);
  for (const ws of report.workspaces) console.log(`  工作区 ${ws.title || '(无标题)'}  ${ws.path}  ${ws.sessions} 个会话`);
  for (const row of rows) {
    if (row.error) { console.log(`  ✗ ${row.path}\n      ${row.error}`); continue; }
    const flags = [row.pathMatches ? '路径自洽' : '路径不自洽', row.workspace ?? '未归属', row.isSeeded ? 'fork' : '']
      .filter(Boolean).join(' · ');
    console.log(`  ${row.id}  ${row.cwd}`);
    console.log(`      ${row.title ? `「${row.title}」` : '(无标题)'} · ${row.frames} 帧 · ${(row.bytes / 1024).toFixed(0)} KB · ${flags}`);
  }
  return 0;
}

async function cmdPack(opts) {
  if (!opts.out) throw new Error('pack 需要 --out <目录>');
  const ids = opts.ids ? String(opts.ids).split(',').map((s) => s.trim()).filter(Boolean) : undefined;
  const { manifest, skipped } = pack({
    home: resolveHome(opts.home),
    out: opts.out,
    ids,
    cwd: opts.cwd,
    all: opts.all === true,
  });
  console.log(`打包到 ${opts.out}`);
  console.log(`  会话 ${manifest.totals.sessions} 个 / ${(manifest.totals.bytes / 1024).toFixed(0)} KB`);
  console.log(`  附件 ${manifest.totals.attachments} 个 / ${(manifest.totals.attachmentBytes / 1024).toFixed(0)} KB`);
  if (manifest.totals.missingAttachments > 0) {
    console.log(`  ⚠ ${manifest.totals.missingAttachments} 个附件在本机找不到（事件里引用了，三处子目录都没有）`);
  }
  if (skipped.length > 0) console.log(`  ⚠ 跳过 ${skipped.length} 个读不了的文件`);
  return 0;
}

async function cmdVerify(opts) {
  const dir = opts._[0];
  if (!dir) throw new Error('verify 需要 <包目录>');
  const result = verifyBundle(dir);
  if (result.ok) {
    console.log(`包没问题：${result.manifest.sessions.length} 个会话，${(result.manifest.attachments ?? []).length} 个附件`);
    return 0;
  }
  console.error('包有问题：');
  for (const problem of result.problems) console.error(`  ${problem}`);
  return 2;
}

function loadMap(opts) {
  if (!opts.map) return [];
  const data = JSON.parse(readFileSync(opts.map, 'utf8'));
  const cwdMap = Array.isArray(data.cwdMap) ? data.cwdMap : [];
  return cwdMap;
}

async function cmdPlan(opts) {
  const dir = opts._[0];
  if (!dir) throw new Error('plan 需要 <包目录>');
  const planHome = resolveHome(opts.home);
  const plan = await planImport({
    bundleDir: dir,
    home: planHome,
    // 没给 --map 就用本机配置里的 cwdMap，和 receive 保持一致
    cwdMap: opts.map ? loadMap(opts) : (readConfig(planHome).cwdMap ?? []),
    keepCwd: opts['keep-cwd'] === true,
  });
  if (plan.problems.length > 0) {
    console.error('先修这些：');
    for (const problem of plan.problems) console.error(`  ${problem.id}  ${problem.problem}`);
    return 2;
  }
  console.log(`目标 ${resolveHome(opts.home)}`);
  for (const step of plan.steps) {
    console.log(`  ${step.id}  ${step.action}${step.note ? `（${step.note}）` : ''}`);
    if (step.fromCwd !== step.toCwd) console.log(`      cwd  ${step.fromCwd}\n        →  ${step.toCwd}`);
    console.log(`      落点 ${splitRelPath(step.relPath).join('/')}`);
  }
  return 0;
}

async function cmdApply(opts) {
  const dir = opts._[0];
  if (!dir) throw new Error('apply 需要 <包目录>');
  const home = resolveHome(opts.home);

  // 没给 --map 就用本机配置里的 cwdMap：receive 走重启那条路时，脚本里只带
  // --home 和 --yes，映射只能从这里来（0.1.3 漏了这一步，mac 的票在 Windows 上导不进去）
  const plan = await planImport({
    bundleDir: dir,
    home,
    cwdMap: opts.map ? loadMap(opts) : (readConfig(home).cwdMap ?? []),
    keepCwd: opts['keep-cwd'] === true,
  });
  if (plan.problems.length > 0) {
    console.error('导入中止，先修这些：');
    for (const problem of plan.problems) console.error(`  ${problem.id}  ${problem.problem}`);
    return 2;
  }
  if (opts.yes !== true) {
    console.error('写之前要确认。apply 会写 sessions/ 和 storages/workspace.json，');
    console.error('两者都是运行期状态：先停掉 DSH（workspace.json 整文件写，跑着改会被覆盖）。');
    console.error('确认后加 --yes 重跑；只想看计划就先跑 plan。');
    return 3;
  }

  if (opts['i-stopped-dsh'] !== true) {
    const probe = probeLiveDsh(home);
    if (probe.hits.length > 0) {
      console.error('检测到目标 DSH 目录正在被使用：');
      for (const hit of probe.hits) console.error(`  ${JSON.stringify(hit)}`);
      console.error('停掉再跑。确认已经停了、只是查不出来，就加 --i-stopped-dsh。');
      return 4;
    }
    if (probe.staleLocks.length > 0) {
      console.log(`（有 ${probe.staleLocks.length} 个 session.lock 文件没人持有，是上次退出留下的，不拦）`);
    }
    for (const unknown of probe.unknowns) console.log(`（探测受限：${unknown}）`);
  } else {
    console.log('已按 --i-stopped-dsh 跳过「服务是否在跑」的检查。');
  }

  const outcome = await applyPlan({
    plan,
    bundleDir: dir,
    home,
    rewriteWorkspace: opts['no-workspace'] !== true,
  });

  for (const row of outcome.results) {
    const extra = row.rewroteHeader ? '（cwd 已改写）' : '';
    console.log(`  ${row.id}  ${row.action}${extra}`);
    console.log(`      落点 ${splitRelPath(row.relPath).join('/')}`);
    if (row.forkPath) console.log(`      分叉：本地没动，来件另存 ${row.forkPath}`);
  }
  console.log(`  附件：新增 ${outcome.attachments.copied}，已存在 ${outcome.attachments.present}`);
  console.log(`  workspace.json：${outcome.workspace.note}`);
  if (outcome.workspace.backup) console.log(`      备份 ${outcome.workspace.backup}`);
  for (const change of outcome.workspace.changes ?? []) {
    console.log(`      ${change.cwd}  +${change.added}${change.note ? `（${change.note}）` : ''}`);
  }
  // 直接 apply 一个仓库里的票，也要把回执和已处理登记上——否则发送方永远看到「等待接收」
  const cfg = readConfig(home);
  const ticket = ticketContext(cfg, dir);
  if (ticket && outcome.diverged.length === 0) {
    markSeen(cfg.mailboxDir, ticket.ticketId);
    const wrote = markTaken(resolve(dir), cfg.device);
    console.log(`  回执：${wrote ? `已写 .receipt-${cfg.device}.json` : '写不进去（目录只读？）'}，跑一次 sync 推上去`);
  }

  if (outcome.diverged.length > 0) {
    console.error(`\n${outcome.diverged.length} 个会话真分叉：本地保持原样，来件存成 .incoming-*。`);
    console.error('两份都不能自动合并。选一边接着用，另一边留档。');
    return 5;
  }
  return 0;
}



/**
 * 中转目录是 git 仓库时，先拉一次再读票。失败不阻断：离线也能用本机已有的票。
 * @param {{mailboxDir: string}} config
 * @returns {string} 给用户看的一行说明
 */
function autoPull(config) {
  const summary = repoSummary(config.mailboxDir);
  if (!summary.isRepo || !summary.remote) return '';
  try {
    const result = pullMailbox(config.mailboxDir);
    return result.pulled ? `中转目录已拉取：${result.note}` : '';
  } catch (error) {
    return `中转目录拉取失败（继续用本机已有的票）：${error.message.split('\n')[0]}`;
  }
}


/**
 * 包目录是不是 `<mailbox>/outbox/<设备>/<票号>` 这个形状。
 * @param {object} config
 * @param {string} bundleDir
 * @returns {{sender: string, ticketId: string}|undefined}
 */
function ticketContext(config, bundleDir) {
  try {
    const rel = relative(resolve(join(config.mailboxDir, 'outbox')), resolve(bundleDir));
    const parts = rel.split(/[\\/]+/).filter(Boolean);
    if (parts.length !== 2 || parts.includes('..')) return undefined;
    return { sender: parts[0], ticketId: parts[1] };
  } catch {
    return undefined;
  }
}

async function cmdConfig(opts) {
  const home = resolveHome(opts.home);
  const patch = {};
  if (opts.device) patch.device = String(opts.device);
  if (opts.mailbox) patch.mailboxDir = String(opts.mailbox);
  if (opts.port) patch.port = Number(opts.port);
  if (opts.start) patch.startCommand = String(opts.start).split(/\s+/).filter(Boolean);
  if (opts.restart) patch.restart = String(opts.restart);
  if (opts.map) patch.cwdMap = loadMap(opts);
  if (Object.keys(patch).length > 0) writeConfig(home, patch);
  const config = readConfig(home);
  console.log(`设备        ${config.device}`);
  console.log(`中转目录    ${config.mailboxDir}`);
  console.log(`服务端口    ${config.port}`);
  // 拉起命令只在 Windows 上有意义：默认值是一条 schtasks，macOS 上跑不了，
  // 老版本会照样打印，mac 用户第一次配置就看见一条跑不通的 Windows 命令（实测发现）
  const startLine = process.platform === 'win32'
    ? (config.startCommand.join(' ') || '(未设置，接收时只能手动拉起)')
    : '(只在 Windows 上支持；这台机器接收时需要你手动拉起)';
  console.log(`拉起命令    ${startLine}`);
  console.log(`接收时      ${config.restart === 'auto' ? '自动停服务、导入、再拉起' : '要求先手动停服务'}`);
  console.log(`映射表      ${(config.cwdMap ?? []).length > 0 ? JSON.stringify(config.cwdMap) : '(空)'}`);
  return 0;
}

async function cmdSend(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  ensureMailbox(config);
  if (!opts.ids && !opts.cwd && !opts.all) throw new Error('要圈定范围：--ids / --cwd / --all');
  const ids = opts.ids ? String(opts.ids).split(',').map((v) => v.trim()).filter(Boolean) : undefined;
  const box = [];
  const ticket = createTicket({
    mailboxDir: config.mailboxDir,
    device: config.device,
    to: opts.to ? String(opts.to) : undefined,
    sessionIds: box,
    fill: (dir) => {
      const { manifest } = pack({ home, out: dir, ids, cwd: opts.cwd, all: opts.all === true });
      box.push(...manifest.sessions.map((item) => item.id));
    },
  });
  recordSeenDevice(config.mailboxDir, config.device);
  const others = listDevices(config.mailboxDir).filter((item) => item.name !== config.device);
  console.log(`已投递 ${ticket.id}`);
  console.log(`  会话 ${box.length} 个 → ${opts.to ? `发给 ${opts.to}` : '广播给所有设备'}`);
  console.log(`  位置 ${ticket.dir}`);
  if (others.length === 0) {
    console.log('  ⚠ 这个中转目录里还没见过别的设备。确认它放在共享盘/同步盘上，另一台也指到同一个目录。');
  }
  return 0;
}

async function cmdInbox(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  ensureMailbox(config);
  const pullNote = autoPull(config);
  if (pullNote) console.log(pullNote);
  cleanupStaleTask();
  const tickets = listTickets({ mailboxDir: config.mailboxDir, device: config.device });
  const last = readLastResult(home);

  if (tickets.length === 0) {
    console.log('没有待接收的票。');
  } else {
    console.log(`待接收 ${tickets.length} 张：`);
    for (const ticket of tickets) {
      const ids = ticket.envelope.sessionIds ?? [];
      console.log(`  ${ticket.id}  来自 ${ticket.from}  ${ids.length} 个会话  ${ticket.envelope.createdAt ?? ''}`);
      for (const id of ids) console.log(`      ${id}`);
    }
    console.log('');
    console.log('接收：dsh-handoff receive <票号> --yes   （或者 receive --all）');
  }
  const sent = listSent({ mailboxDir: config.mailboxDir, device: config.device });
  if (sent.length > 0) {
    console.log('');
    console.log(`已发出 ${sent.length} 张：`);
    for (const item of sent.slice(0, 10)) {
      const state = item.takenBy.length > 0 ? `已被 ${item.takenBy.join('、')} 接收` : '等待对方接收';
      console.log(`  ${item.id}  ${item.sessionCount} 个会话  ${state}`);
    }
  }
  const others = listDevices(config.mailboxDir).filter((item) => item.name !== config.device);
  console.log('');
  console.log(others.length > 0
    ? `见过的设备：${others.map((item) => item.name).join('、')}`
    : '见过的设备：只有本机。另一台 clone 同一个中转仓库（或指到同一个共享目录）就会出现在这里。');
  if (last) {
    console.log('');
    console.log(`上一次接收：${last.status}  票 ${last.ticket ?? '-'}  导入退出码 ${last.applyExit ?? '-'}  HTTP ${last.http ?? '-'}`);
  }
  return 0;
}

async function cmdReceive(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  ensureMailbox(config);
  cleanupStaleTask();
  const pullNote = autoPull(config);
  if (pullNote) console.log(pullNote);
  const pending = listTickets({ mailboxDir: config.mailboxDir, device: config.device });
  const wanted = opts._[0] ?? (opts.all ? pending[0]?.id : undefined);
  if (!wanted) {
    if (pending.length === 0) {
      console.log('没有待接收的票。');
      return 0;
    }
    throw new Error(`有 ${pending.length} 张票，一次接收一张：--all 收最早的一张，或先跑 inbox 看票号`);
  }
  const ticket = pending.find((item) => item.id === wanted);
  if (!ticket) throw new Error(`没找到票 ${wanted}（可能在别的设备上已处理，或被同步盘传坏了）`);

  const cwdMap = opts.map ? loadMap(opts) : (config.cwdMap ?? []);
  const plan = await planImport({
    bundleDir: ticket.dir,
    home,
    cwdMap,
    keepCwd: opts['keep-cwd'] === true,
  });
  if (plan.problems.length > 0) {
    console.error('这张票现在收不了：');
    for (const problem of plan.problems) console.error(`  ${problem.id}  ${problem.problem}`);
    return 2;
  }
  for (const step of plan.steps) {
    const moved = step.fromCwd !== step.toCwd ? `  ${step.fromCwd} → ${step.toCwd}` : '';
    console.log(`  ${step.id}  ${step.action}${moved}`);
  }
  if (opts.yes !== true) {
    console.error('');
    console.error('确认后加 --yes。本机 DSH 在跑时，会安排停服务 → 导入 → 拉起。');
    return 3;
  }

  const pid = detectHostPid(config.port);
  const stoppedByUser = opts['i-stopped-dsh'] === true;
  if (pid === undefined && !stoppedByUser) {
    console.error('查不到这个端口上有没有服务（netstat/lsof 都失败了），所以不敢直接写。');
    console.error('先自己确认 DSH 停了，再加 --i-stopped-dsh 重跑：');
    console.error(`  dsh-handoff receive ${ticket.id} --yes --i-stopped-dsh`);
    return 4;
  }
  if (pid === null || (pid === undefined && stoppedByUser)) {
    // 端口探测说没人监听，但端口可能配错了（mac 上尤其容易）。写之前再用进程/锁文件兜一次，
    // 因为跑着写 workspace.json 会被宿主下一次保存覆盖。
    if (!stoppedByUser) {
      const probe = probeLiveDsh(home);
      if (probe.hits.length > 0) {
        console.error('端口上没看到服务，但发现了这些迹象：');
        for (const hit of probe.hits) console.error(`  ${JSON.stringify(hit)}`);
        console.error('先停干净，确认后再加 --i-stopped-dsh 重跑。');
        return 4;
      }
    }
    const outcome = await applyPlan({ plan, bundleDir: ticket.dir, home, rewriteWorkspace: opts['no-workspace'] !== true });
    for (const row of outcome.results) console.log(`  ${row.id}  ${row.action}${row.rewroteHeader ? '（cwd 已改写）' : ''}`);
    console.log(`  附件：新增 ${outcome.attachments.copied}，已存在 ${outcome.attachments.present}`);
    console.log(`  workspace.json：${outcome.workspace.note}`);
    if (outcome.diverged.length > 0) {
      for (const item of outcome.diverged) console.log(`  分叉：${item.id} 来件存为 ${item.forkPath}`);
      return 5;
    }
    markSeen(config.mailboxDir, ticket.id);
    markTaken(ticket.dir, config.device);
    recordSeenDevice(config.mailboxDir, config.device);
    if (repoSummary(config.mailboxDir).isRepo) {
      console.log('  回执只写在了本机，跑一次 sync 让发送方看到「已被接收」。');
    }
    return 0;
  }

  if (process.platform !== 'win32' && config.restart === 'auto' && opts['no-restart'] !== true) {
    console.log(`本机 DSH 正在运行（PID ${pid}）。这台系统上还没实现自动拉起（只有 Windows 计划任务那条路）。`);
    console.log('先停掉它，再跑：');
    console.log(`  dsh-handoff apply "${ticket.dir}" --home "${home}" --yes`);
    return 0;
  }

  if (config.restart !== 'auto' || opts['no-restart'] === true) {
    console.log(`本机 DSH 正在运行（PID ${pid}）。`);
    console.log('先停掉它，再跑：');
    console.log(`  dsh-handoff apply "${ticket.dir}" --home "${home}" --yes`);
    return 0;
  }

  const scriptPath = join(home, 'handoff', 'receive-once.cmd');
  const body = buildReceiveScript({
    home,
    bundleDir: ticket.dir,
    mapPath: opts.map ? String(opts.map) : undefined,
    port: config.port,
    startCommand: config.startCommand,
    nodeBin: process.execPath,
    binPath: resolve(process.argv[1]),
    scriptPath,
    ticketId: ticket.id,
    ticketDir: ticket.dir,
  });
  const scheduled = scheduleNow({ scriptPath, scriptBody: body });
  if (!scheduled.scheduled) {
    console.error(scheduled.detail);
    console.error('没安排成功。先手动停掉 DSH，再跑 apply。');
    return 4;
  }
  console.log(`本机 DSH 正在运行（PID ${pid}）。${scheduled.detail}`);
  console.log(`  票 ${ticket.id}`);
  console.log('  几秒后页面会断一下，回来之后会话就在列表里了。');
  if (repoSummary(config.mailboxDir).isRepo) {
    console.log('  收完之后跑一次 sync，把回执推上去。');
  }
  console.log(`  结果写在 ${join(home, 'handoff', 'last-receive.json')}，也可以用 inbox 看。`);
  return 0;
}

async function cmdFinish(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  const id = opts.ticket;
  const code = Number(opts['apply-exit']);
  if (!id) return 1;
  if (code === 0) {
    markSeen(config.mailboxDir, String(id));
    if (opts['ticket-dir']) markTaken(String(opts['ticket-dir']), config.device);
    recordSeenDevice(config.mailboxDir, config.device);
    console.log(`已登记票 ${id}`);
    return 0;
  }
  console.log(`票 ${id} 导入失败（退出码 ${code}），不登记，下次还能重试`);
  return 1;
}


async function cmdSync(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  if (opts.init || !repoSummary(config.mailboxDir).isRepo) {
    const info = initMailbox({ dir: config.mailboxDir, remote: opts.remote });
    console.log(`中转目录已初始化：${config.mailboxDir}`);
    console.log(`  远端 ${info.remote || '(还没设，用 --remote 给一个私有仓库地址)'}`);
    if (!info.remote) return 0;
  }
  const result = pushMailbox({ dir: config.mailboxDir, message: opts.message });
  console.log(`git：${result.note}`);
  const summary = repoSummary(config.mailboxDir);
  console.log(`  分支 ${summary.branch} · 远端 ${summary.remote}`);
  return 0;
}

async function cmdPull(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  const result = pullMailbox(config.mailboxDir);
  console.log(`git：${result.note}`);
  return 0;
}

async function cmdPrune(opts) {
  const home = resolveHome(opts.home);
  const config = readConfig(home);
  const days = opts['older-than'] ? Number(opts['older-than']) : 7;
  const apply = opts.yes === true;
  const result = pruneTickets({ dir: config.mailboxDir, olderThanDays: days, apply });
  if (result.candidates.length === 0) {
    console.log(`没有超过 ${days} 天的票。`);
    return 0;
  }
  for (const item of result.candidates) {
    const taken = item.takenBy.length > 0 ? `已被 ${item.takenBy.join('、')} 接收` : '没有回执';
    console.log(`  ${item.id}  ${item.ageDays} 天前  ${taken}`);
  }
  if (!apply) {
    console.log('');
    console.log(`以上 ${result.candidates.length} 张会被删除。确认后加 --yes，然后 sync 一次。`);
    return 0;
  }
  console.log(`已删除 ${result.deleted} 张。记得 sync 一次把删除推上去。`);
  return 0;
}

export async function main(argv = process.argv.slice(2)) {
  const [command, ...rest] = argv;
  try {
    const opts = parseArgs(rest);
    if (opts.help || command === 'help' || command === '--help' || command === '-h' || command === undefined) {
      console.log(USAGE);
      return command === undefined ? 1 : 0;
    }
    switch (command) {
      case 'status': return await cmdStatus(opts);
      case 'pack': return await cmdPack(opts);
      case 'verify': return await cmdVerify(opts);
      case 'plan': return await cmdPlan(opts);
      case 'apply': return await cmdApply(opts);
      case 'config': return await cmdConfig(opts);
      case 'send': return await cmdSend(opts);
      case 'inbox': return await cmdInbox(opts);
      case 'receive': return await cmdReceive(opts);
      case '__finish': return await cmdFinish(opts);
      case 'sync': return await cmdSync(opts);
      case 'pull': return await cmdPull(opts);
      case 'prune': return await cmdPrune(opts);
      default:
        console.error(`不认识的命令：${command}\n`);
        console.log(USAGE);
        return 1;
    }
  } catch (error) {
    console.error(`出错：${error.message}`);
    return 1;
  }
}

const selfPath = fileURLToPath(import.meta.url).replace(/\\/g, '/').toLowerCase();
const invokedDirectly = process.argv[1] !== undefined
  && resolve(process.argv[1]).replace(/\\/g, '/').toLowerCase() === selfPath;
if (invokedDirectly) {
  process.exitCode = await main();
}
