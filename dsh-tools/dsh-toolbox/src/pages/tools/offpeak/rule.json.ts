// 把规则发布成 JSON，供脚本与其它工具判断，避免抓页面。
// 只发规则，不发「答案」——答案随时间变，缓存答案必然出错。
import type { APIRoute } from 'astro';
import { ruleSnapshot } from '../../../lib/offpeak-rules.mjs';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(ruleSnapshot(new Date()), null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
