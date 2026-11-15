// 行内代码：把 `x` 变成 <code>x</code>，同时转义 HTML，避免内容被当成标签。
// 也支持 [文字](/站内路径) 或 [文字](https://...) 这种内链，仅这两类协议。
export function inline(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((\/(?!\/)[^)\s]*|https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
}
