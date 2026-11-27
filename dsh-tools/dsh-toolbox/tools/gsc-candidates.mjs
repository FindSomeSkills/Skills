// 检查候选 URL：状态码、标题、是否已收录
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const key = JSON.parse(fs.readFileSync(`${process.env.USERPROFILE}/.dsh/gsc-key.json`, 'utf8'));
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

const curl = (args) =>
  execFileSync('curl.exe', ['-s', '--max-time', '40', '-x', 'http://127.0.0.1:7897', ...args], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });

const token = JSON.parse(
  curl([
    '-X', 'POST',
    '-H', 'content-type: application/x-www-form-urlencoded',
    '--data-urlencode', 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer',
    '--data-urlencode', `assertion=${jwt}`,
    'https://oauth2.googleapis.com/token',
  ]),
).access_token;

const candidates = [
  '/plugins/conflicts/',
  '/tools/session-purge/',
  '/plugins/dsh-session/',
  '/plugins/dsh-compaction/',
  '/plugins/dsh-market/',
  '/plugins/dsh-skill/',
  '/plugins/dsh-sandbox/',
  '/plugins/dsh-base/',
  '/plugins/dsh-web-app/',
  '/plugins/dsh-tools/',
  '/plugins/dsh-fs/',
  '/plugins/dsh-shell/',
  '/plugins/dsh-home-paths/',
  '/plugins/dsh-credentials/',
  '/plugins/dsh-otel/',
  '/plugins/dsh-jobs/',
  '/plugins/dsh-cordis/',
  '/plugins/dsh-schemastery/',
  '/plugins/dsh-client-ui-primitives/',
  '/plugins/dsh-sandbox-local/',
  '/plugins/dsh-acp/',
  '/plugins/dsh-headless/',
  '/guides/errors/',
  '/guides/errors/ebadengine/',
  '/guides/errors/corepack-command-not-found/',
  '/guides/errors/plugin-incompatible/',
  '/guides/errors/host-wildcard-rejected/',
  '/guides/errors/messages-transport-failed/',
];

const rows = [];
for (const path of candidates) {
  const url = `https://www.dshtoolbox.com${path}`;
  let title = '';
  try {
    const html = execFileSync('curl.exe', ['-s', '--max-time', '25', url], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] ?? '';
  } catch {}

  const raw = curl([
    '-X', 'POST',
    '-H', `authorization: Bearer ${token}`,
    '-H', 'content-type: application/json',
    '--data-binary', JSON.stringify({ inspectionUrl: url, siteUrl: 'https://www.dshtoolbox.com/' }),
    'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
  ]);
  let verdict = 'error';
  let state = '';
  try {
    const j = JSON.parse(raw);
    verdict = j.inspectionResult?.indexStatusResult?.verdict ?? 'unknown';
    state = j.inspectionResult?.indexStatusResult?.coverageState ?? '';
  } catch {}

  rows.push({ path, title, verdict, state });
  console.log(`${verdict.padEnd(8)} ${path.padEnd(46)} ${state}`);
}

fs.writeFileSync('docs/gsc-index-candidates.json', JSON.stringify(rows, null, 2));
