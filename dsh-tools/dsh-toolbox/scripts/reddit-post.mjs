#!/usr/bin/env node
// Reddit 发帖 / 校验。用 OAuth 的 script app + password grant，不碰任何浏览器。
//
// 为什么不用「复制你的 Chrome 登录态」：那要读浏览器 profile 里的 cookie，
// 桌面客户端不许动（全局规则 21），而且 Reddit 的 cookie 在 Windows 上是 DPAPI 加密的，
// 换个进程解不开。所以走官方 OAuth，凭据由你放一次。
//
// 用法：
//   node scripts/reddit-post.mjs whoami
//   node scripts/reddit-post.mjs post --sr <subreddit> [--file <md>] [--title <标题>] [--dry-run]
//   node scripts/reddit-post.mjs check --id <thingId>
//
// 凭据（~/.dsh/.credentials.yaml，一行一个）：
//   REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET / REDDIT_USERNAME / REDDIT_PASSWORD
//   开了两步验证再加 REDDIT_REFRESH_TOKEN（password grant 过不了 2FA）
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh');
const CREDS = join(HOME, '.credentials.yaml');
const LOG = join(process.cwd(), 'artifacts', 'reddit-log.json');
const UA = 'windows:dsh-handoff-publisher:0.1 (by /u/handoff-publisher)';

/** 从 credentials.yaml 读一行；读不到再看环境变量。 */
function cred(name) {
  if (process.env[name]) return process.env[name].trim();
  if (!existsSync(CREDS)) return '';
  const hit = readFileSync(CREDS, 'utf8').match(new RegExp(`^\\s*${name}\\s*:\\s*['"]?([^'"\\s]+)['"]?\\s*$`, 'm'));
  return hit ? hit[1] : '';
}

const args = process.argv.slice(2);
const cmd = args[0] ?? 'whoami';
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const has = (name) => args.includes(`--${name}`);

function requireCreds() {
  const id = cred('REDDIT_CLIENT_ID');
  const secret = cred('REDDIT_CLIENT_SECRET');
  const user = cred('REDDIT_USERNAME');
  const pass = cred('REDDIT_PASSWORD');
  const refresh = cred('REDDIT_REFRESH_TOKEN');
  if (!id || !secret) throw new Error('缺 REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET（在 https://www.reddit.com/prefs/apps 建 script 应用）');
  if (!refresh && (!user || !pass)) throw new Error('缺 REDDIT_USERNAME / REDDIT_PASSWORD，或直接给 REDDIT_REFRESH_TOKEN');
  return { id, secret, user, pass, refresh };
}

async function token() {
  const { id, secret, user, pass, refresh } = requireCreds();
  const basic = Buffer.from(`${id}:${secret}`).toString('base64');
  const body = refresh
    ? new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh })
    : new URLSearchParams({ grant_type: 'password', username: user, password: pass });
  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      authorization: `Basic ${basic}`,
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': UA,
    },
    body,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`取 token 失败 ${res.status}: ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  if (!json.access_token) throw new Error(`token 响应异常：${text.slice(0, 300)}`);
  return json.access_token;
}

async function api(path, accessToken, init = {}) {
  const res = await fetch(`https://oauth.reddit.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${accessToken}`,
      'user-agent': UA,
      'content-type': 'application/x-www-form-urlencoded',
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, text };
}

/** 发帖前先看清这个账号的底子：新号发外链基本会被过滤。 */
async function whoami() {
  const t = await token();
  const r = await api('/api/v1/me', t, { method: 'GET' });
  if (!r.ok) throw new Error(`me 失败 ${r.status}: ${r.text.slice(0, 200)}`);
  const me = JSON.parse(r.text);
  const days = Math.floor((Date.now() / 1000 - me.created_utc) / 86400);
  console.log(`账号 ${me.name} · 注册 ${days} 天 · 链接 karma ${me.link_karma} · 评论 karma ${me.comment_karma}`);
  if (days < 30 || me.link_karma + me.comment_karma < 50) {
    console.log('提示：账号偏新/karma 偏低，带外链的帖子很可能被自动过滤。先发纯技术帖，链接放评论。');
  }
}

/** 文章正文：去掉 front matter，取正文。 */
function readBody(file) {
  const raw = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw.trim() };
  const meta = Object.fromEntries(
    m[1].split('\n').filter(Boolean).map((l) => {
      const i = l.indexOf(':');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
  );
  return { meta, body: m[2].trim() };
}

async function post() {
  const sr = flag('sr');
  const file = flag('file');
  if (!sr) throw new Error('必须给 --sr <subreddit>');
  const { meta, body } = file ? readBody(file) : { meta: {}, body: '' };
  const title = flag('title') ?? meta.title ?? '';
  if (!title) throw new Error('缺标题（--title 或文件 front matter 的 title）');
  if (!body) throw new Error('正文为空');

  const payload = { api_type: 'json', kind: 'self', sr, title, text: body, sendreplies: 'false' };
  if (has('dry-run')) {
    console.log(`[dry-run] 目标 r/${sr} · 标题 ${title} · 正文 ${body.length} 字`);
    console.log('前 200 字：' + body.slice(0, 200).replace(/\n/g, ' '));
    return;
  }

  const t = await token();
  const r = await api('/api/submit', t, { method: 'POST', body: new URLSearchParams(payload) });
  let parsed;
  try { parsed = JSON.parse(r.text); } catch { parsed = null; }
  const errors = parsed?.json?.errors ?? [];
  if (!r.ok || errors.length > 0) {
    throw new Error(`发帖失败 ${r.status}: ${JSON.stringify(errors).slice(0, 400)} ${r.text.slice(0, 200)}`);
  }
  const data = parsed.json.data;
  console.log(`已提交：${data.url}  id ${data.id}  id36 ${data.name}`);

  // 立刻自查一次：被过滤的帖子对匿名访问是看不到的
  const anon = await fetch(`https://www.reddit.com${new URL(data.url).pathname}`, { headers: { 'user-agent': UA } });
  const visible = anon.status === 200;
  console.log(`匿名可访问：${visible ? '是' : `否（HTTP ${anon.status}，多半被版规/风控过滤，去 modqueue 看）`}`);

  const log = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : [];
  log.push({ at: new Date().toISOString(), sr, title, id: data.name, url: data.url, visible });
  writeFileSync(LOG, JSON.stringify(log, null, 2), 'utf8');
  console.log(`记录写入 ${LOG}`);
}

async function check() {
  const id = flag('id');
  if (!id) throw new Error('必须给 --id <thingId，例如 t3_abc123>');
  const t = await token();
  const r = await api(`/api/info?id=${id}`, t, { method: 'GET' });
  if (!r.ok) throw new Error(`查询失败 ${r.status}: ${r.text.slice(0, 200)}`);
  const j = JSON.parse(r.text);
  const child = j?.data?.children?.[0]?.data;
  if (!child) { console.log('查不到（可能已删除/被过滤）'); return; }
  console.log(`r/${child.subreddit} · ${child.title} · 分数 ${child.score} · 评论 ${child.num_comments} · removed_by_category ${child.removed_by_category ?? '无'}`);
}

/**
 * 授权码流程。当账号建不出新的 script app 时（Reddit 报 Max clients have been reached），
 * 用现成的任意类型 app 也能拿到 token：浏览器点一次 allow，把回跳地址贴回来。
 *
 *   node scripts/reddit-post.mjs auth --url        # 打印授权地址
 *   node scripts/reddit-post.mjs auth --code <code 或整条回跳地址>
 */
async function auth() {
  const { id, secret } = requireCreds();
  const redirect = cred('REDDIT_REDIRECT_URI') || 'http://127.0.0.1:8080';
  const raw = flag('code');
  if (!raw) {
    const url = new URL('https://www.reddit.com/api/v1/authorize');
    url.searchParams.set('client_id', id);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', 'dshhandoff');
    url.searchParams.set('redirect_uri', redirect);
    url.searchParams.set('duration', 'permanent');
    url.searchParams.set('scope', 'identity,submit,read');
    console.log('在浏览器打开这个地址，点 allow，然后把地址栏整条贴回来：');
    console.log(url.toString());
    console.log('');
    console.log(`回跳后地址形如 ${redirect}/?state=dshhandoff&code=XXXX#_`);
    return;
  }
  const code = raw.includes('code=') ? new URL(raw).searchParams.get('code') : raw;
  if (!code) throw new Error('没从这段里解析出 code');
  const basic = Buffer.from(`${id}:${secret}`).toString('base64');
  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      authorization: `Basic ${basic}`,
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': UA,
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirect,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`换 token 失败 ${res.status}: ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  if (!json.refresh_token) throw new Error(`响应里没有 refresh_token：${text.slice(0, 300)}`);
  console.log('refresh_token（永久有效，粘进 ~/.dsh/.credentials.yaml 的 REDDIT_REFRESH_TOKEN）：');
  console.log(json.refresh_token);
  console.log('');
  console.log(`范围 ${json.scope} · 有效期 ${json.expires_in}s`);
}

try {
  if (cmd === 'whoami') await whoami();
  else if (cmd === 'post') await post();
  else if (cmd === 'check') await check();
  else if (cmd === 'auth') await auth();
  else {
    console.log('用法：whoami | auth [--url|--code <code>] | post --sr <sub> [--file <md>] [--dry-run] | check --id <thingId>');
  }
} catch (error) {
  console.error('出错：' + error.message);
  process.exit(1);
}
