// 页面最后更新时间：按内容真实改动的那一批分配，不要全站写构建日。
export const UPDATED_DEFAULT = '2026-11-12';

export const UPDATED = {
  '': '2026-11-28',
  'sync-hub': '2026-11-24',
  'reference': '2026-11-12',
  'compare/sync-hub-vs-plugins': '2026-11-12',
  'compare/vs-claude-code': '2026-11-12',
  'compare/vs-codex-harness': '2026-11-12',
  'compare/vs-opencode': '2026-11-12',
  'tools/zstd-frame-inspector': '2026-11-24',
  'tools/context-budget': '2026-11-24',
  'tools/session-index-doctor': '2026-11-24',
  'tools/skill-load-audit': '2026-11-24',
  'tools/deai-kit': '2026-11-24',
  'tools/session-purge': '2026-11-24',
  'plugins': '2026-11-28',
  'guides/what-is-deepseek-harness': '2026-11-12',
  'guides/install': '2026-11-12',
  'guides/cli': '2026-11-12',
  'guides/desktop': '2026-11-12',
  'guides/android': '2026-11-12',
  'guides/docker': '2026-11-12',
  'guides/errors': '2026-11-14',
  'guides/errors/messages-transport-failed': '2026-11-14',
  'guides/errors/corepack-command-not-found': '2026-11-14',
  'guides/errors/plugin-incompatible': '2026-11-14',
  'guides/errors/ebadengine': '2026-11-14',
  'guides/errors/host-wildcard-rejected': '2026-11-14',
  'plugins/conflicts': '2026-11-14',
  'plugins/dsh-cordis': '2026-11-14',
  'plugins/dsh-schemastery': '2026-11-14',
  'plugins/dsh-home-paths': '2026-11-23',
  'plugins/dsh-credentials': '2026-11-23',
  'plugins/dsh-client-ui-primitives': '2026-11-23',
  'plugins/kuailexiaozixin/skill-mcp-market': '2026-11-28',
  'guides/errors': '2026-11-23',
  'guides/errors/corepack-command-not-found': '2026-11-23',
  'guides/errors/no-matching-version': '2026-11-23',
  'guides/errors/command-not-found-dsh': '2026-11-23',
  'guides/desktop': '2026-11-23',
  'guides/mcp': '2026-11-24',
  'guides/skills': '2026-11-24',
  'guides/subagent': '2026-11-24',
  'plugins/dsh-todo-bar': '2026-11-24',
  'plugins/dsh-prompt-pocket': '2026-11-25',
  'tools/handoff': '2026-11-28',
  'guides/handoff': '2026-11-28',
  'plugins': '2026-11-28',
  'plugins/ccch1mneyyy/tui': '2026-11-28',
  'plugins/DDDMUC/free-search': '2026-11-28',
  'plugins/dream-num/univer-office': '2026-11-28',
  'plugins/fan56/llm-proxy': '2026-11-28',
  'plugins/Fei2411/deep-view': '2026-11-28',
  'plugins/fengzhaoy/web-ide': '2026-11-28',
  'plugins/flymysql/remote': '2026-11-28',
  'plugins/JimLiu/motion-skill': '2026-11-28',
  'plugins/JimLiu/whiteboard-skill': '2026-11-28',
  'plugins/kuailexiaozixin/skill-mcp-market': '2026-11-28',
  'plugins/lijiaqi-AI-Product-Manager/agent-compare': '2026-11-28',
  'plugins/liustack/modsearch': '2026-11-28',
  'plugins/loyalchiiina/skill-browser': '2026-11-28',
  'plugins/MichengAI/archive-manager': '2026-11-28',
  'plugins/MichengAI/skills-manager': '2026-11-28',
  'plugins/MYCF711/session-superagent': '2026-11-28',
  'plugins/mzzsfy/tool-gate': '2026-11-28',
  'plugins/NanmiCoder/agent-teams': '2026-11-28',
  'plugins/rivenshanghai/sidebar-fold': '2026-11-28',
  'plugins/SouleyMoni1/database-tool': '2026-11-28',
  'plugins/tencent-connect/qq-bot': '2026-11-28',
  'plugins/weicy98/permission-remote': '2026-11-28',
  'plugins/WNLUO/mobile-plugin': '2026-11-28',
  'plugins/xiaoso456/tool-plus': '2026-11-28',
  'plugins/xiechenghua01/skill-manager': '2026-11-28',
  'plugins/xirang-ai/teamflow': '2026-11-28',
  'plugins/xmanrui/im-bridge': '2026-11-28',
  'plugins/xuanyuanchumo/codegraph': '2026-11-28',
  'plugins/yyh-001/meme': '2026-11-28',
};

export function updatedFor(slug) {
  const key = String(slug ?? '').replace(/^zh\/?/, '').replace(/\/$/, '');
  if (UPDATED[key]) return UPDATED[key];
  if (/^plugins\/[^/]+\/[^/]+$/.test(key)) return '2026-11-14'; // 社区插件页：上一轮逐页改写
  if (/^plugins\/[^/]+$/.test(key)) return '2026-11-13'; // 官方包页：更早一批
  return UPDATED_DEFAULT;
}

// 层级权重：首页 1.0、sync-hub 0.9、工具与指南 0.8、插件页 0.5、其余 0.6
export function priorityFor(page) {
  const slug = String(page.slug ?? '').replace(/^zh\/?/, '').replace(/\/$/, '');
  if (slug === '') return '1.0';
  if (slug === 'sync-hub') return '0.9';
  if (slug.startsWith('tools/') || slug.startsWith('guides/')) return '0.8';
  if (slug.startsWith('plugins')) return '0.5';
  return '0.6';
}