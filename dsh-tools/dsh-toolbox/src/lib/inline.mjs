// 行内标记：`x` → <code>，[文字](路径) → <a>，**x** → <strong>。
// 先转义 HTML 再套标签，避免内容被当成标签执行。
//
// 加粗单独立一条规矩：只认 **成对双星号**，中间的星号不超过一对，
// 不跨行。这样单个星号、残缺的 ** 都原样留着，不会把正文吃掉。
// 顺序上放在行内代码之后：代码片段里即使出现 ** 也已经被 <code> 包住，
// 正则再匹配到时包一层 <strong> 也不破坏结构。
export function inline(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*/g, '<strong>$1</strong>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy" />')
    .replace(/\[([^\]]+)\]\((\/(?!\/)[^)\s]*|https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
}
