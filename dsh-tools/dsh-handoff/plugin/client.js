/**
 * Handoff 面板 · 浏览器半边。
 *
 * 四个注册点：
 *   settings.section                     设置里一整页 —— 随时可达
 *   sidebar.footer.action                底栏胶囊 —— 只在「有事」时出现
 *   shell.overlay                        居中卡片 —— 从胶囊点开
 *   sidebar.workspaces.session.row.action 会话行悬停的 ⇄ —— 发出去
 *
 * 文案全部走下面的 STRINGS：界面语言由 <html lang> 决定（应用切语言时这个属性会变）。
 * 2026-11-28 的教训：把中文写死在组件里，英文界面就会露出中文——设置项的标签也是硬编码的
 * '接力'，于是英文导航里挂着一个中文字。标签改成 thunk，每次投影重新取。
 */

window.__ModuleLoader__.load({
  id: 'dsh-handoff-panel',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const EP = '/dsh-handoff';

    // 只用系统色和 currentColor：明暗主题都能自适应，不猜主题变量名
    const line = 'color-mix(in srgb, CanvasText 16%, transparent)';
    const soft = 'color-mix(in srgb, CanvasText 8%, transparent)';
    const dim = { color: 'color-mix(in srgb, CanvasText 62%, transparent)' };
    const mono = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' };

    // ── 文案 ──────────────────────────────────────────────────
    const STRINGS = {
      en: {
        sectionTitle: 'Handoff',
        sectionDesc: 'Send a session to another machine, or receive one it sent. Transfers go through a mailbox repository — no ports are opened.',
        pendingH: 'Waiting',
        pendingEmpty: 'Nothing. Hover a session row on the other machine and click ⇄; it appears here within 20 seconds.',
        receive: 'Receive',
        receiving: 'Receiving…',
        sentH: 'Sent',
        waitingPeer: 'waiting for the other side',
        receivedBy: (devices) => `received by ${devices}`,
        sessions: (n) => `${n} ${n === 1 ? 'session' : 'sessions'}`,
        devicesSeen: (list) => `Machines seen: ${list}`,
        devicesSolo: 'Machines seen: only this one. Clone the same mailbox repository on the other machine and it shows up here.',
        lastH: 'Last receive',
        restartAuto: 'If DSH is running here, receiving stops it once and starts it again (about 10–15 seconds).',
        restartManual: 'Stop DSH yourself before receiving.',
        stateError: 'Cannot read state: the endpoint did not answer',
        close: 'Close',
        pillPending: (n) => `${n} to receive`,
        pillFailed: 'last receive failed',
        pillRecent: 'just received',
        pillTitle: 'Handoff',
        sendTo: 'Send to the other machine',
        sending: 'Sending…',
        sendDone: 'Sent',
        sendFailed: 'Send failed',
        noteRestart: 'Scheduled: stop, import, start again. The page drops for a moment; the session is in the list when it comes back.',
        noteReceived: (ids) => `Received: ${ids}`,
      },
      zh: {
        sectionTitle: '接力',
        sectionDesc: '把会话发到另一台机器，或接收另一台发来的会话。走中转仓库，不需要开端口。',
        pendingH: '待接收',
        pendingEmpty: '没有。另一台机器上悬停会话行点 ⇄，这边 20 秒内会自己出现。',
        receive: '接收',
        receiving: '接收中…',
        sentH: '已发出',
        waitingPeer: '等待对方接收',
        receivedBy: (devices) => `已被 ${devices} 接收`,
        sessions: (n) => `${n} 个会话`,
        devicesSeen: (list) => `见过的设备：${list}`,
        devicesSolo: '见过的设备：只有本机。另一台 clone 同一个中转仓库就会出现在这里。',
        lastH: '上次接收',
        restartAuto: '接收时若本机服务在跑，会自动停一次再拉起（约 10–15 秒）。',
        restartManual: '接收前需要你手动停掉 DSH。',
        stateError: '读不到状态：接口没响应',
        close: '关闭',
        pillPending: (n) => `${n} 个待接收`,
        pillFailed: '上次失败',
        pillRecent: '刚刚收完',
        pillTitle: '接力',
        sendTo: '发送到另一台',
        sending: '发送中…',
        sendDone: '已投递',
        sendFailed: '发送失败',
        noteRestart: '已安排：停服务 → 导入 → 拉起。页面会断一下，回来之后会话就在列表里。',
        noteReceived: (ids) => `已接收：${ids}`,
      },
    };

    /** 展示用路径：把本机 home 段换成 ~，截图和页面里不出现用户名。 */
    function shortPath(dir) {
      if (typeof dir !== 'string' || dir.length === 0) return dir;
      const trimmed = dir
        .replace(/^[A-Za-z]:[\\/]Users[\\/][^\\/]+[\\/]/, '~/')
        .replace(/^\/Users\/[^/]+\//, '~/')
        .replace(/^\/home\/[^/]+\//, '~/');
      // 显示统一用正斜杠：Windows 上 ~/.dsh\\handoff 这种混合写法看着像 bug
      return trimmed.replace(/\\/g, '/');
    }

    /** 每渲染一次取一次：应用切语言时 <html lang> 会变，文案跟着走。 */
    function L() {
      const lang = String((typeof document !== 'undefined' && document.documentElement?.lang) || 'en').toLowerCase();
      return lang.startsWith('zh') ? STRINGS.zh : STRINGS.en;
    }

    // ── 卡片开合（胶囊和浮层共享） ──────────────────────────────
    let isOpen = false;
    const openListeners = new Set();
    function setOpen(next) {
      isOpen = next;
      for (const listener of openListeners) listener();
    }
    function useOpenState() {
      const [value, setValue] = React.useState(isOpen);
      React.useEffect(() => {
        const listener = () => setValue(isOpen);
        openListeners.add(listener);
        return () => { openListeners.delete(listener); };
      }, []);
      return value;
    }

    // ── 数据（多个注册点共用一次轮询） ──────────────────────────
    const stateCache = { value: null };
    const stateListeners = new Set();
    function useSharedState() {
      const [value, setValue] = React.useState(stateCache.value);
      React.useEffect(() => {
        const listener = () => setValue(stateCache.value);
        stateListeners.add(listener);
        return () => { stateListeners.delete(listener); };
      }, []);
      React.useEffect(() => {
        let alive = true;
        const tick = async () => {
          try {
            const next = await call('/state');
            if (!alive) return;
            stateCache.value = next;
            for (const listener of stateListeners) listener();
          } catch { /* 一次失败不扩散 */ }
        };
        tick();
        const timer = setInterval(tick, 20000);
        return () => { alive = false; clearInterval(timer); };
      }, []);
      return value;
    }

    // 收成功后保留底栏入口 10 分钟
    let recentUntil = 0;
    function signalRecent() {
      recentUntil = Date.now() + 10 * 60 * 1000;
    }

    async function call(path, init) {
      const res = await fetch(EP + path, {
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        ...init,
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`);
      return data;
    }

    function Button({ children, onClick, disabled, primary }) {
      return h('button', {
        type: 'button',
        onClick,
        disabled,
        style: {
          font: 'inherit', fontSize: 12, lineHeight: '18px',
          padding: '3px 10px', borderRadius: 6,
          cursor: disabled ? 'default' : 'pointer',
          border: `1px solid ${primary ? 'color-mix(in srgb, CanvasText 34%, transparent)' : line}`,
          background: primary ? soft : 'transparent',
          color: 'CanvasText', opacity: disabled ? 0.5 : 1,
        },
      }, children);
    }

    /** 一份数据，卡片和设置页共用。 */
    function useHandoff() {
      const state = useSharedState();
      const [busy, setBusy] = React.useState('');
      const [error, setError] = React.useState('');
      const [note, setNote] = React.useState('');
      const receive = React.useCallback(async (ticketId) => {
        setBusy(ticketId);
        setError('');
        setNote('');
        try {
          const result = await call('/receive', { method: 'POST', body: JSON.stringify({ ticketId }) });
          signalRecent();
          const t = L();
          setNote(result.mode === 'restart'
            ? t.noteRestart
            : t.noteReceived((result.results || []).map((row) => row.id).join(', ')));
        } catch (err) {
          setError(String((err && err.message) || err));
        } finally {
          setBusy('');
        }
      }, []);
      return { state, busy, error, note, receive };
    }

    function Content({ state, busy, error, note, receive }) {
      const t = L();
      const pending = state && state.tickets ? state.tickets.length : 0;
      const sent = (state && state.sent) || [];
      const devices = (state && state.devices) || [];
      const last = state && state.last;

      return h('div', null,
        state
          ? h('div', { style: { ...dim, ...mono, fontSize: 11, marginBottom: 12, wordBreak: 'break-all' } }, shortPath(state.mailboxDir) || state.mailboxShort)
          : h('div', { style: dim }, t.stateError),

        !state ? null : h('div', { style: { fontSize: 12, marginBottom: 6 } }, t.pendingH),
        !state ? null : (pending === 0
          ? h('div', { style: { ...dim, fontSize: 12.5, paddingBottom: 8 } }, t.pendingEmpty)
          : h('div', null, ...state.tickets.map((ticket) => h('div', {
            key: ticket.id,
            style: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', borderTop: `1px solid ${line}` },
          },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', null, ticket.from ? `${ticket.from}` : ticket.id),
            h('div', { style: { ...dim, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              (ticket.sessions || []).length > 0
                ? ticket.sessions.map((item) => item.title || item.id.slice(0, 14)).join(' · ')
                : t.sessions(ticket.sessionCount ?? 0))),
          h(Button, { primary: true, disabled: Boolean(busy), onClick: () => receive(ticket.id) },
            busy === ticket.id ? t.receiving : t.receive))))),

        sent.length > 0
          ? h('div', { style: { marginTop: 14 } },
            h('div', { style: { fontSize: 12, marginBottom: 4 } }, t.sentH),
            ...sent.map((item) => h('div', {
              key: item.id,
              style: { display: 'flex', gap: 8, alignItems: 'baseline', padding: '3px 0', fontSize: 12, borderTop: `1px solid ${line}` },
            },
            h('span', { style: mono }, item.id),
            h('span', { style: dim }, t.sessions(item.sessionCount)),
            h('span', { style: { flex: 1 } }),
            h('span', { style: dim },
              (item.takenBy && item.takenBy.length > 0)
                ? t.receivedBy(item.takenBy.join(', '))
                : t.waitingPeer))))
          : null,

        h('div', { style: { ...dim, fontSize: 11.5, marginTop: 12 } },
          devices.length > 0 ? t.devicesSeen(devices.map((item) => item.name).join(', ')) : t.devicesSolo),

        last
          ? h('div', { style: { ...dim, fontSize: 11.5, marginTop: 6 } },
            `${t.lastH} `,
            h('span', mono, last.status || '?'),
            last.applyExit && last.applyExit !== '0' ? ` · exit ${last.applyExit}` : '',
            last.http ? ` · HTTP ${last.http}` : '')
          : null,

        h('div', { style: { ...dim, fontSize: 11.5, marginTop: 6 } },
          state && state.restart === 'auto' ? t.restartAuto : t.restartManual),

        note ? h('div', { style: { marginTop: 10 } }, note) : null,
        error ? h('div', { style: { marginTop: 10, color: '#d05a4a' } }, error) : null);
    }

    /** 设置里的一整页。 */
    function Section() {
      const t = L();
      const handoff = useHandoff();
      return h('div', { style: { padding: '8px 2px', fontSize: 13, lineHeight: '20px' } },
        h('div', { style: { fontSize: 15, marginBottom: 2 } }, t.sectionTitle),
        h('div', { style: { ...dim, fontSize: 12, marginBottom: 14 } }, t.sectionDesc),
        h(Content, handoff));
    }

    /** 居中卡片。 */
    function Panel() {
      const open = useOpenState();
      const t = L();
      const handoff = useHandoff();

      React.useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [open]);

      if (!open) return null;
      const state = handoff.state;

      return h('div', {
        style: {
          position: 'fixed', inset: 0, zIndex: 70,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'color-mix(in srgb, #000 34%, transparent)',
        },
        onClick: () => setOpen(false),
      },
      h('div', {
        onClick: (event) => event.stopPropagation(),
        style: {
          width: 480, maxWidth: '86vw', maxHeight: '76vh', overflow: 'auto',
          padding: '16px 18px', borderRadius: 12,
          border: `1px solid ${line}`, background: 'Canvas', color: 'CanvasText',
          boxShadow: '0 12px 40px color-mix(in srgb, #000 26%, transparent)',
          fontSize: 13, lineHeight: '20px',
        },
      },
      h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 } },
        h('strong', { style: { fontSize: 15 } }, t.sectionTitle),
        h('span', { style: { ...dim, fontSize: 12 } }, state ? state.device : ''),
        h('span', { style: { flex: 1 } }),
        h(Button, { onClick: () => setOpen(false) }, t.close)),
      h(Content, handoff)));
    }

    /** 底栏胶囊：只在「有事」的时候出现。 */
    function FooterEntry() {
      const state = useSharedState();
      const t = L();
      const [hover, setHover] = React.useState(false);
      const [, force] = React.useState(0);

      React.useEffect(() => {
        const timer = setInterval(() => force((n) => n + 1), 30000);
        return () => clearInterval(timer);
      }, []);

      const pending = state && state.tickets ? state.tickets.length : 0;
      const failed = Boolean(state && state.last && state.last.status && state.last.status !== 'ok');
      const recent = Date.now() < recentUntil;
      if (!state || (pending === 0 && !failed && !recent)) return null;

      const text = pending > 0 ? t.pillPending(pending) : (failed ? t.pillFailed : t.pillRecent);
      return h('button', {
        type: 'button',
        title: t.pillTitle,
        'aria-label': `${t.pillTitle}: ${text}`,
        onClick: () => setOpen(true),
        onMouseEnter: () => setHover(true),
        onMouseLeave: () => setHover(false),
        style: {
          display: 'inline-flex', alignItems: 'center', gap: 5,
          height: 26, padding: '0 9px', marginRight: 2,
          border: `1px solid ${pending > 0 || failed ? 'color-mix(in srgb, CanvasText 32%, transparent)' : line}`,
          borderRadius: 13,
          background: hover ? 'color-mix(in srgb, CanvasText 10%, transparent)' : 'transparent',
          color: 'inherit', font: 'inherit', fontSize: 12, lineHeight: 1,
          cursor: 'pointer', whiteSpace: 'nowrap',
        },
      },
      h('span', { 'aria-hidden': true, style: { fontSize: 12, opacity: 0.85 } }, '⇄'),
      h('span', null, text));
    }

    /** 会话行末尾的发送按钮。 */
    function SendButton({ sessionId, displayTitle }) {
      const t = L();
      const [step, setStep] = React.useState('idle');
      async function send(event) {
        event.stopPropagation();
        event.preventDefault();
        if (step === 'busy') return;
        setStep('busy');
        try {
          await call('/send', { method: 'POST', body: JSON.stringify({ ids: [sessionId] }) });
          setStep('done');
          setTimeout(() => setStep('idle'), 1800);
        } catch {
          setStep('failed');
          setTimeout(() => setStep('idle'), 2600);
        }
      }
      const label = step === 'busy' ? t.sending : (step === 'done' ? t.sendDone : (step === 'failed' ? t.sendFailed : t.sendTo));
      const glyph = step === 'done' ? '✓' : (step === 'failed' ? '!' : '⇄');
      return h('button', {
        type: 'button',
        title: displayTitle ? `${label}: ${displayTitle}` : label,
        'aria-label': label,
        onClick: send,
        style: {
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 20, height: 20, padding: 0, marginLeft: 2,
          border: 'none', background: 'transparent', color: 'inherit',
          cursor: step === 'busy' ? 'default' : 'pointer',
          fontSize: 12, lineHeight: 1,
          opacity: step === 'idle' ? 0.72 : 1, borderRadius: 4,
        },
      }, glyph);
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        // 设置项标签写成 thunk：应用切语言时重新取，不会像 2026-11-28 那样在英文导航里留中文
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'handoff',
          order: 25,
          label: () => L().sectionTitle,
        }, Section));

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'dsh-handoff-entry',
          order: 10,
        }, FooterEntry));

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-handoff-panel',
          order: 70,
        }, Panel));

        ctx.slots.inject('sidebar.workspaces.session.row.action', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.row.action',
          id: 'dsh-handoff-send',
          order: 300,
        }, SendButton));
      },
    };
  },
});
