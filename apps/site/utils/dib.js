/**
 * 原站 assets/data.js 的前端展示工具（纯函数，SSR 安全）。
 * 产品示意图艺术字（art）逐字沿用原实现，保证占位图与原型完全一致。
 */

const ART_SHAPES = {
  flask:
    '<rect x="40" y="22" width="40" height="10" rx="2"/><path d="M45 32h30l-3 18 18 44a8 8 0 0 1-7 11H37a8 8 0 0 1-7-11l18-44z"/><path d="M39 82h42" stroke="#00B3A6"/><path d="M53 58h14" stroke="#C27A47"/>',
  bottle:
    '<path d="M48 18h24v14l10 16v46a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8V48l10-16z"/><path d="M44 68h32" stroke="#C27A47"/><path d="M50 82h20" stroke="#00B3A6"/>',
  tube:
    '<path d="M44 22h32v8H44zM48 30h24l-4 66H52z"/><path d="M51 50h18M52 66h16M53 82h14" stroke="#00B3A6"/><path d="M54 96h12" stroke="#C27A47"/>',
  dish:
    '<circle cx="60" cy="60" r="38"/><circle cx="60" cy="60" r="26" stroke="#00B3A6"/><path d="M60 34v52" stroke="#C27A47" stroke-dasharray="4 4"/>',
  tip:
    '<path d="M48 20h24l-4 68H52z"/><path d="M52 44h16M53 60h14" stroke="#00B3A6"/><path d="M54 88h12l-6 12z" stroke="#C27A47"/>',
  plate:
    '<rect x="22" y="32" width="76" height="56" rx="5"/><path d="M34 44h12v12H34zM54 44h12v12H54zM74 44h12v12H74zM34 64h12v12H34zM54 64h12v12H54zM74 64h12v12H74z" stroke="#00B3A6"/>',
  bag:
    '<rect x="36" y="22" width="48" height="76" rx="6"/><path d="M46 22v-8h28v8M42 56h36M42 74h36" stroke="#00B3A6"/><circle cx="60" cy="90" r="4" fill="#C27A47" stroke="none"/>',
  vial:
    '<path d="M50 20h20v12l8 14v44a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8V46l8-14z"/><path d="M48 62h24" stroke="#00B3A6"/><path d="M52 78h16" stroke="#C27A47"/>'
};

/** 统一的 SVG 产品示意图：深蓝线稿 + 信号青 / 氧化铜点缀 */
export function art(kind, size) {
  const s = size || 130;
  const shape = ART_SHAPES[kind] || ART_SHAPES.bottle;
  return (
    `<svg width="${s}" height="${s}" viewBox="0 0 120 120" fill="none" stroke="#0A1A3A" stroke-width="2.2"` +
    ` stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`
  );
}

/** 价格：后台填写「面议/无价格」文本时直接展示文本 */
export function productPrice(p) {
  if (p?.priceText) return p.priceText;
  return '¥' + Number(p?.price || 0).toLocaleString('zh-CN');
}

export const DOC_LABELS = { manual: '产品说明书', guide: '技术手册', compliance: '合规文件' };
export const NEWS_LABELS = { company: '公司动态', knowledge: '行业知识', product: '产品上新' };

/** 分类中文名（按 id 查扁平分类表） */
export function categoryName(categories, key) {
  const hit = (categories || []).find(c => c.id === key);
  return hit ? hit.name : '';
}

/** 前端轻量 toast（与原站 #site-toast 行为一致） */
export function toast(message) {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('site-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'site-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.remove(), 3200);
}
