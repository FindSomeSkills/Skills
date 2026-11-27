// Pull Search Console data: totals, queries, pages, countries, devices.
// Uses a service-account JWT and curl (Node fetch ignores the system proxy).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const KEY_PATH = process.env.GSC_KEY ?? `${process.env.USERPROFILE}/.dsh/gsc-key.json`;
const PROXY = process.env.GSC_PROXY ?? 'http://127.0.0.1:7897';
const SITE = 'https://www.dshtoolbox.com/';
const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));

const curl = (args) =>
  execFileSync('curl.exe', ['-s', '--max-time', '60', '-x', PROXY, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const claim = {
  iss: key.client_email,
  scope: 'https://www.googleapis.com/auth/webmasters.readonly',
  aud: 'https://oauth2.googleapis.com/token',
  iat: now,
  exp: now + 3600,
};
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(claim)}`;
const signer = crypto.createSign('RSA-SHA256');
signer.update(unsigned);
const jwt = `${unsigned}.${signer.sign(key.private_key, 'base64url')}`;

const tokenRaw = curl([
  '-X', 'POST',
  '-H', 'content-type: application/x-www-form-urlencoded',
  '--data-urlencode', `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`,
  '--data-urlencode', `assertion=${jwt}`,
  'https://oauth2.googleapis.com/token',
]);
const token = JSON.parse(tokenRaw).access_token;
if (!token) throw new Error('no access token: ' + tokenRaw.slice(0, 200));

const query = (dimensions, startDate, endDate, rowLimit = 100) => {
  const body = {
    startDate,
    endDate,
    dimensions,
    rowLimit,
    dataState: 'all',
  };
  const raw = curl([
    '-X', 'POST',
    '-H', `authorization: Bearer ${token}`,
    '-H', 'content-type: application/json',
    '--data-binary', JSON.stringify(body),
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`,
  ]);
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('bad response: ' + raw.slice(0, 300));
  }
};

const fmt = (rows = []) =>
  rows
    .map((r) => {
      const keys = (r.keys ?? []).join(' | ') || '(none)';
      return `  ${String(r.impressions).padStart(4)} imp  ${String(r.clicks).padStart(3)} clk  pos ${r.position.toFixed(1).padStart(5)}  ctr ${(r.ctr * 100).toFixed(1)}%  ${keys}`;
    })
    .join('\n');

const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() - n);
  return iso(d);
};

for (const [label, start, end] of [
  ['last 7 days', daysAgo(7), daysAgo(1)],
  ['last 28 days', daysAgo(28), daysAgo(1)],
  ['last 90 days', daysAgo(90), daysAgo(1)],
]) {
  const t = query([], start, end, 1);
  const row = t.rows?.[0];
  console.log(`\n== ${label} (${start} -> ${end}) ==`);
  console.log(
    row
      ? `  impressions ${row.impressions} | clicks ${row.clicks} | ctr ${(row.ctr * 100).toFixed(2)}% | avg position ${row.position.toFixed(2)}`
      : '  no rows',
  );
}

console.log('\n== queries, last 90 days ==');
console.log(fmt(query(['query'], daysAgo(90), daysAgo(1), 100).rows));

console.log('\n== pages, last 90 days ==');
console.log(fmt(query(['page'], daysAgo(90), daysAgo(1), 100).rows));

console.log('\n== countries, last 90 days ==');
console.log(fmt(query(['country'], daysAgo(90), daysAgo(1), 20).rows));

console.log('\n== devices, last 90 days ==');
console.log(fmt(query(['device'], daysAgo(90), daysAgo(1), 10).rows));

console.log('\n== by date, last 14 days ==');
console.log(fmt(query(['date'], daysAgo(14), daysAgo(1), 30).rows));
