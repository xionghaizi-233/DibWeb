/** 展示层格式化工具（无副作用，SSR 与客户端行为一致） */

export function priceText(product) {
  if (!product) return '询价';
  if (product.priceText) return product.priceText;
  if (Number(product.price) > 0) return `¥${Number(product.price).toFixed(2)}`;
  return '询价';
}

export function productCode(product) {
  return product?.catalogNo || product?.skuCode || product?.id || '';
}

export function initials(title = '') {
  const cleaned = String(title).replace(/[\s\-_/]/g, '');
  return cleaned.slice(0, 2) || 'DI';
}

export function formatDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function excerpt(text = '', max = 90) {
  const s = String(text).replace(/\s+/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/** 富文本（产品扩展说明等）按换行拆段，模板中只做文本插值，不渲染 HTML */
export function toParagraphs(text = '') {
  return String(text)
    .split(/\n{2,}|\r\n\r\n/)
    .map(p => p.trim())
    .filter(Boolean);
}

export function specsToRows(specs) {
  if (!Array.isArray(specs)) return [];
  return specs.filter(row => Array.isArray(row) && row.length >= 2 && row[1] !== '');
}
