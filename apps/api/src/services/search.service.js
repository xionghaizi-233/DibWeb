import { query } from '../db/connection.js';
import { mapProductRow } from '../repositories/catalog.repo.js';
import { str } from '../lib/validate.js';

const SEARCH_COLUMNS = [
  'title', 'english_name', 'catalog_no', 'sku_code', 'cas_no', 'id', 'summary', 'sub'
];

function buildWhere(k) {
  const like = `%${k}%`;
  return {
    clause: 'active = 1 AND (' + SEARCH_COLUMNS.map(c => `${c} LIKE ?`).join(' OR ') + ')',
    params: SEARCH_COLUMNS.map(() => like)
  };
}

/** 实时联想提示：后端按关键词检索已上架产品，空关键词返回动态热门词 */
export async function suggestProducts(params = {}) {
  const q = str(params.q ?? '', 'q', { max: 80 }).trim();
  if (!q) {
    const rows = await query(
      'SELECT DISTINCT sub FROM products WHERE active = 1 AND sub <> "" ORDER BY sub LIMIT 6'
    );
    return { items: [], hot: rows.map(r => r.sub) };
  }
  const k = q.toLowerCase();
  const { clause, params: likeParams } = buildWhere(k);
  const rows = await query(
    `SELECT * FROM products WHERE ${clause} ORDER BY
      (title LIKE ?) DESC, (catalog_no = ?) DESC, sort_order, id LIMIT 8`,
    [...likeParams, `${q}%`, q]
  );
  const items = rows.map(r => {
    const p = mapProductRow(r);
    const kind = p.catalogNo.toLowerCase().includes(k) || p.skuCode.toLowerCase().includes(k)
      ? '货号' : p.casNo.toLowerCase().includes(k) ? 'CAS 号' : '商品名称';
    return {
      id: p.id, slug: p.slug, title: p.title, catalogNo: p.catalogNo || p.id,
      skuCode: p.skuCode, casNo: p.casNo, price: p.price, priceText: p.priceText,
      unit: p.unit, path: p.path, kind
    };
  });
  return { items, hot: [] };
}

/** 站内搜索结果：后端分页查询 */
export async function searchProducts(params = {}) {
  const q = str(params.q ?? '', 'q', { max: 80 }).trim();
  const page = Math.max(1, Number(params.page) || 1);
  const size = Math.min(48, Math.max(1, Number(params.size) || 12));
  if (!q) return { items: [], total: 0, page, size, pages: 1, q };
  const { clause, params: likeParams } = buildWhere(q.toLowerCase());
  const [countRow] = await query(`SELECT COUNT(*) AS c FROM products WHERE ${clause}`, likeParams);
  const total = Number(countRow?.c || 0);
  const rows = await query(
    `SELECT * FROM products WHERE ${clause} ORDER BY (title LIKE ?) DESC, sort_order, id LIMIT ? OFFSET ?`,
    [...likeParams, `${q}%`, size, (page - 1) * size]
  );
  return {
    items: rows.map(r => mapProductRow(r)), total, page, size,
    pages: Math.max(1, Math.ceil(total / size)), q
  };
}
