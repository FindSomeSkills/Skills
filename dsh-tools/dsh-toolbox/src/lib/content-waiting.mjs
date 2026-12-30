export const WAITING = {
  en: {
    title: 'Waiting For Me — resume the DSH sessions you left unfinished',
    desc: 'DSH sessions you did not finish: click Save for later in a session, then click Continue next time. It reopens that session and sends the resume message. It is not a login reminder.',
    h1: 'Waiting For Me — one click to save an unfinished session, one click to continue it',
    cite: 'This is not a list of things you should go do. It remembers which DSH sessions still have work left: at the end of the day you click once in a session; next time you open DSH, the bookmark badge shows how many are unfinished.',
    lede: 'In any session, click “Save for later” next to the composer. Later, open the badge and click “Continue →”: DSH opens that session and sends it a message to pick up where it stopped.',
    shotsH: 'Screenshots',
    shotsP: 'The same two controls in the English DSH window: the Save for later button in the composer action row, and the draggable bookmark badge on the left.',
    logicH: 'What gets saved',
    logicP: 'Only unfinished session work — not logins, approvals or payments. One item per session: its title, where it stopped (optional note), and the session id. It stays across days until you mark it done. In 0.2.1 saving also grabs the last assistant reply (last 500 characters) as the note — where the work stopped. A session can still add a shorter note through waiting_for_me.',
    stepsH: 'How to use it',
    steps: [
      { h: 'Click “Save for later” in the session', p: 'The button sits in the composer action row below the input, next to the permission control. One click records that session in the Waiting For Me file with its session id and title.' },
      { h: 'Next time, open the badge', p: 'The bookmark badge shows a number: how many saved sessions are unfinished. Click it for the list — each row is a session title with the time it was saved.' },
      { h: 'Click “Continue →”', p: 'DSH opens that session and sends it one sentence: continue the unfinished work, check the recent context, and do not ask again. The session starts working from there.' },
      { h: 'Mark it done, or drag the badge', p: 'When the work is really finished, click “Done”. Drag the bookmark badge anywhere in the DSH window; its position is saved, double-click returns it to the bottom-left.' }
    ],
    stateH: 'Where the data lives',
    stateP: 'The file is ~/.dsh/waiting-for-me.jsonl — one JSON object per line. Draft fields: id, title, note, sessionId, status, created, updated, lastResumedAt, resumeCount. The same id appearing again replaces the earlier line. Nothing is uploaded; the file stays on this machine.',
    fieldsH: 'Fields',
    fields: [
      ['title', 'What the session was working on. Required.'],
      ['sessionId', 'The DSH session to reopen and send the continue message to.'],
      ['note', 'Where it stopped or what to do next. Optional.'],
      ['id', 'Stable key. A later line with the same id replaces it.'],
      ['status', 'open or done.'],
      ['lastResumedAt / resumeCount', 'Set when “Continue →” is clicked and the prompt is accepted.']
    ],
    limitH: 'What 0.2.1 does not do yet',
    limitP: 'The title is still the session title. The note is an excerpt of the most recent assistant reply (last 500 characters), not a fresh LLM-written summary. It is what the session told you last, which is where to pick up. The inbox also does not collect DSH pending interactions automatically, on purpose — the meaning here is unfinished work, not a to-do reminder.',
    sourceH: 'Source and version',
    sourceP: 'dsh-waiting-for-me 0.2.1, MIT. Source: FindSomeSkills/workspace → projects/dsh-waiting-for-me. Installed in this DSH profile through the normal plugin manager; this page only documents it. Checked on DSH 0.2.2-rc.5, 0.3.0-rc.5 and 0.4.0-rc.1 on 2026-12-28 in the Web profile: the Save for later button mounted and the add, done, reopen and resumed routes persisted. Checked again on DSH 0.4.0-rc.2 on 2026-12-30: the button mounted, the state route returned 200, the 19 smoke assertions passed, and the Web UI rendered with no page or console errors.'
  },
  zh: {
    title: '等我做 — 没做完的 DSH 会话，下次点一下接着做',
    desc: '今天没做完的 DSH 会话：在会话里点「记入等我做」，下次打开 DSH 点「继续」就打开那个会话并让它从断点接着做。这里记的是未完成的会话，不是登录或付款提醒。',
    h1: '等我做：没做完的会话，下次点一下接着做',
    cite: '它不提醒你该去登录、该去付款。它记的是今天哪些会话的事没做完：下班前在会话里点一下，明天打开 DSH，左下角的书签徽标上有几件事没做完。',
    lede: '在任意会话输入框旁点「记入等我做」。下次打开徽标，点「继续 →」：DSH 打开那个会话，并给它发一句话，让它从上次停下的地方接着做。',
    shotsH: '界面截图',
    shotsP: '同一个工具在中文和英文 DSH 窗口里的样子：输入框下方动作行的「记入等我做」/「Save for later」，和左边可拖动的书签徽标。',
    logicH: '它记的是什么',
    logicP: '只记「这个会话还有事没做完」——不是登录、审批或付款提醒。每个会话一条：会话标题、停在哪（可选的 note）和 sessionId。跨天留着，直到你点「完成」。0.2.1 点保存时，会把最近一条助手回复的末 500 字抓进 note——做到哪一步、接着做什么就在里面。会话也可以用 waiting_for_me 写更短的 note。',
    stepsH: '怎么用',
    steps: [
      { h: '在会话里点「记入等我做」', p: '按钮就在每个 DSH 会话的输入框下方动作行里（和权限按钮一排）。点一下，就把这个会话的 sessionId 和标题记进「等我做」的文件里。' },
      { h: '下次打开徽标', p: '书签徽标上的数字，就是没做完的会话数。点开是列表：每条是一个会话标题和记下的时间。' },
      { h: '点「继续 →」', p: 'DSH 打开那个会话，并发一句：继续上次没做完的工作，先看最近的上下文，确认做到哪一步，然后直接接着做。会话就从断点开始了。' },
      { h: '做完点「完成」，挡路就拖走', p: '事情真的做完了点「完成」。徽标可以拖到 DSH 窗口的任意位置，位置记住；双击回到左下角。' }
    ],
    stateH: '数据放在哪',
    stateP: '文件是 ~/.dsh/waiting-for-me.jsonl，一行一个 JSON 对象。字段：id、title、note、sessionId、status、created、updated、lastResumedAt、resumeCount。同一个 id 再出现时以后面的为准。不上传，文件只在本机。',
    fieldsH: '字段',
    fields: [
      ['title', '这个会话在做的事。必填。'],
      ['sessionId', '要点「继续」时打开、并往里发续做消息的那个 DSH 会话。'],
      ['note', '停在哪、接下来做什么。可选。'],
      ['id', '稳定键。同一个 id 后面的行覆盖前面的。'],
      ['status', 'open 或 done。'],
      ['lastResumedAt / resumeCount', '点「继续 →」且续做消息被接收时更新。']
    ],
    limitH: '0.2.1 的边界',
    limitP: '标题还是会话标题。note 是最近一条助手回复的原文摘录（末 500 字），不是新写的一份摘要；它是会话上一次告诉你的进展，够用来接着做。也没有自动收集 DSH 的待交互请求——那不属于「等我做」的含义，这个是未完成会话的续做清单。',
    sourceH: '源码与版本',
    sourceP: 'dsh-waiting-for-me 0.2.1，MIT。源码：FindSomeSkills/workspace → projects/dsh-waiting-for-me。通过 DSH 自己的插件管理装在这个 profile 里；这个页面只做说明。已在 2026-12-28 按 DSH 0.2.2-rc.5、0.3.0-rc.5、0.4.0-rc.1 的 Web profile 复核：保存按钮正常挂载，添加、完成、重开、继续的宿主路由都持久化成功。2026-12-30 在 DSH 0.4.0-rc.2 上再次复核：按钮正常挂载，状态路由返回 200，19 条 smoke 断言全过，Web 界面渲染无页面或控制台报错。'
  }
};
