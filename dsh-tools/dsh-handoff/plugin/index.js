/**
 * Handoff 面板 · Host 半边。
 *
 * 只做三件事：读状态、发一张票、收一张票。真正的搬运逻辑在 ../../src/ 里，
 * 这里不复制一份：面板是那套命令行的薄壳。这样面板和 CLI 不会各说各话。
 *
 * 路由只服务回环地址。DSH 现在只听 127.0.0.1，但这层判断不依赖那个前提——
 * 哪天顺手 --host 到局域网，这些接口不会跟着裸奔。
 */

import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const inject = ['webServer'];

const HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
const EP = '/dsh-handoff';

/** 工具的源码目录：panel/ 在项目里，src/ 是它的兄弟。 */
function toolModule(name) {
  return pathToFileURL(path.join(import.meta.dirname, '..', 'src', name)).href;
}

async function loadTool() {
  const [config, mailbox, bundle, apply, restart] = await Promise.all([
    import(toolModule('config.mjs')),
    import(toolModule('mailbox.mjs')),
    import(toolModule('bundle.mjs')),
    import(toolModule('apply.mjs')),
    import(toolModule('restart.mjs')),
  ]);
  return { config, mailbox, bundle, apply, restart };
}

function isLoopback(req) {
  const address = req.socket?.remoteAddress ?? '';
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new Error('请求体太大');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** 面板要的全部状态：一台设备、几张票、上次结果。 */
async function snapshot() {
  const tool = await loadTool();
  const config = tool.config.readConfig(HOME);
  tool.config.ensureMailbox(config);
  const tickets = tool.mailbox.listTickets({ mailboxDir: config.mailboxDir, device: config.device });
  const last = tool.restart.readLastResult(HOME);
  const details = tickets.map((ticket) => {
    let sessions = [];
    try {
      const manifest = JSON.parse(readFileSync(path.join(ticket.dir, 'manifest.json'), 'utf8'));
      sessions = (manifest.sessions ?? []).map((item) => ({
        id: item.id, title: item.title ?? '', cwd: item.cwd, bytes: item.bytes,
      }));
    } catch { /* 票多半还没传完，列表照样显示 */ }
    return {
      id: ticket.id,
      from: ticket.from,
      createdAt: ticket.envelope.createdAt ?? '',
      sessionCount: (ticket.envelope.sessionIds ?? []).length,
      sessions,
    };
  });
  const sent = tool.mailbox.listSent({ mailboxDir: config.mailboxDir, device: config.device });
  const devices = tool.mailbox.listDevices(config.mailboxDir);
  return {
    device: config.device,
    mailboxDir: config.mailboxDir,
    // 对外展示用：把用户主目录换成 ~。注意基准是 os.homedir()，不是 DSH_HOME——
    // 用 DSH_HOME 减出来的会是 ~/handoff（实测过）。
    mailboxShort: config.mailboxDir.startsWith(os.homedir())
      ? '~' + config.mailboxDir.slice(os.homedir().length).replace(/\\/g, '/')
      : config.mailboxDir,
    devices: devices.filter((item) => item.name !== config.device),
    sent: sent.slice(0, 8).map((item) => ({
      id: item.id, sessionCount: item.sessionCount, createdAt: item.createdAt, takenBy: item.takenBy,
    })),
    port: config.port,
    restart: config.restart,
    running: Boolean(tool.restart.detectHostPid(config.port)),
    tickets: details,
    last: last ?? null,
    error: null,
  };
}

export function apply(ctx) {
  ctx.webServer.register({
    kind: 'prefix',
    path: EP,
    handler: async (req, res) => {
      if (!isLoopback(req)) return send(res, 403, { error: 'loopback only' });
      const url = new URL(req.url, 'http://127.0.0.1');

      try {
        if (url.pathname === `${EP}/state` && req.method === 'GET') {
          return send(res, 200, await snapshot());
        }

        if (url.pathname === `${EP}/send` && req.method === 'POST') {
          const body = JSON.parse(await readBody(req) || '{}');
          const ids = Array.isArray(body.ids) ? body.ids.filter((v) => typeof v === 'string') : [];
          if (ids.length === 0) return send(res, 400, { error: '没有指定会话' });
          const tool = await loadTool();
          const config = tool.config.readConfig(HOME);
          tool.config.ensureMailbox(config);
          const box = [];
          const ticket = tool.mailbox.createTicket({
            mailboxDir: config.mailboxDir,
            device: config.device,
            sessionIds: box,
            fill: (dir) => {
              const { manifest } = tool.bundle.pack({ home: HOME, out: dir, ids });
              box.push(...manifest.sessions.map((item) => item.id));
            },
          });
          return send(res, 200, { ok: true, ticket: ticket.id, sessions: box.length });
        }

        if (url.pathname === `${EP}/receive` && req.method === 'POST') {
          const body = JSON.parse(await readBody(req) || '{}');
          const wanted = typeof body.ticketId === 'string' ? body.ticketId : '';
          const tool = await loadTool();
          const config = tool.config.readConfig(HOME);
          tool.config.ensureMailbox(config);
          const tickets = tool.mailbox.listTickets({ mailboxDir: config.mailboxDir, device: config.device });
          const ticket = wanted
            ? tickets.find((item) => item.id === wanted)
            : tickets[0];
          if (!ticket) return send(res, 404, { error: '这张票不在了（可能已经收过）' });

          const plan = await tool.apply.planImport({ bundleDir: ticket.dir, home: HOME, cwdMap: config.cwdMap ?? [] });
          if (plan.problems.length > 0) {
            return send(res, 409, { error: '这张票现在收不了', problems: plan.problems });
          }

          const pid = tool.restart.detectHostPid(config.port);
          if (pid === undefined) {
            return send(res, 409, {
              error: '查不到端口上有没有服务，不敢直接写。先确认 DSH 停了，再用命令行 receive --i-stopped-dsh',
            });
          }
          if (pid === null) {
            const outcome = await tool.apply.applyPlan({ plan, bundleDir: ticket.dir, home: HOME });
            tool.mailbox.markSeen(config.mailboxDir, ticket.id);
            tool.mailbox.markTaken(ticket.dir, config.device);
            return send(res, 200, {
              ok: true, mode: 'inline', ticket: ticket.id,
              results: outcome.results.map((row) => ({ id: row.id, action: row.action })),
            });
          }

          if (process.platform !== 'win32') {
            return send(res, 409, {
              error: '这台系统的自动拉起还没实现（只有 Windows 计划任务）。先手动停 DSH，再用命令行 apply',
            });
          }

          const scriptPath = path.join(HOME, 'handoff', 'receive-once.cmd');
          const scriptBody = tool.restart.buildReceiveScript({
            home: HOME,
            bundleDir: ticket.dir,
            port: config.port,
            startCommand: config.startCommand,
            nodeBin: process.execPath,
            binPath: path.join(import.meta.dirname, '..', 'bin', 'dsh-handoff.mjs'),
            scriptPath,
            ticketId: ticket.id,
            ticketDir: ticket.dir,
          });
          const scheduled = tool.restart.scheduleNow({ scriptPath, scriptBody });
          if (!scheduled.scheduled) return send(res, 500, { error: scheduled.detail });
          return send(res, 200, { ok: true, mode: 'restart', ticket: ticket.id });
        }

        return send(res, 404, { error: 'not found' });
      } catch (error) {
        return send(res, 500, { error: String(error?.message ?? error) });
      }
    },
  });
}
