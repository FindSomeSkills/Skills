// 从 npm registry 抓每个插件包的真实元数据，写成本地 JSON，供页面渲染。
// 只写事实：版本、发布时间、解包体积、依赖数、周下载。没有的字段就不写。
import { writeFileSync } from 'node:fs';
import { PLUGINS } from '../src/lib/content-plugins.mjs';

const pkgs = [...new Set(PLUGINS.map((p) => p.pkg).filter(Boolean))];
const facts = {};
for (const name of pkgs) {
  try {
    const meta = await (await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`)).json();
    const latest = meta['dist-tags']?.latest;
    const v = meta.versions?.[latest] || {};
    const dl = await (await fetch(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(name)}`)).json();
    facts[name] = {
      version: latest || null,
      published: meta.time?.[latest] || null,
      unpacked: v.dist?.unpackedSize ?? null,
      deps: v.dependencies ? Object.keys(v.dependencies).length : 0,
      weekly: typeof dl.downloads === 'number' ? dl.downloads : null,
    };
  } catch {
    /* 单个包失败不影响其它 */
  }
}
writeFileSync(new URL('../src/lib/plugin-facts.json', import.meta.url), JSON.stringify(facts, null, 2) + '\n');
console.log('facts for', Object.keys(facts).length, 'packages');
