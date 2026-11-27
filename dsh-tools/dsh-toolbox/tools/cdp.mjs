// 极简 CDP 驱动：node tools/cdp.mjs eval "<js>" | navigate <url> | text
const base = 'http://127.0.0.1:9222';

async function pageTarget() {
  const list = await (await fetch(base + '/json')).json();
  return list.find((t) => t.type === 'page' && !t.url.startsWith('devtools://'));
}

function rpc(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  });
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
}

const [cmd, ...rest] = process.argv.slice(2);
const target = await pageTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
const send = rpc(ws);

if (cmd === 'navigate') {
  await send('Page.enable');
  await send('Page.navigate', { url: rest[0] });
  await new Promise((r) => setTimeout(r, 6000));
} else if (cmd === 'eval') {
  const res = await send('Runtime.evaluate', { expression: rest.join(' '), returnByValue: true, awaitPromise: true });
  console.log(JSON.stringify(res.result.value ?? res.result.description ?? res, null, 2));
} else if (cmd === 'text') {
  const res = await send('Runtime.evaluate', { expression: 'document.body.innerText', returnByValue: true });
  console.log(res.result.value);
}

ws.close();
