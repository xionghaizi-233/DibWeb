import { query, transaction } from '../db/connection.js';
import { NotFoundError } from '../lib/errors.js';

export const PRODUCT_COLUMNS = [
  'id', 'sort_order', 'icon', 'title', 'carousel_summary', 'description', 'tags', 'active',
  'slug', 'art', 'l1', 'l2', 'l3', 'sub', 'summary', 'specs', 'views', 'price', 'unit',
  'sku_code', 'catalog_no', 'english_name', 'brand_id', 'sales_unit', 'spec', 'list_price',
  'price_text', 'cas_no', 'stock', 'lead_time', 'shipping_rule', 'recommended', 'promo',
  'image_url', 'extra'
];

function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return fallback; }
}

export async function getCategoryMap() {
  const rows = await query('SELECT id, parent_id, name FROM categories');
  const map = Object.fromEntries(rows.map(c => [c.id, c]));
  const pathOf = id => {
    const out = [];
    let cur = map[id];
    let guard = 0;
    while (cur && guard++ < 8) { out.unshift(cur.name); cur = cur.parent_id ? map[cur.parent_id] : null; }
    return out;
  };
  return { map, pathOf };
}

export function mapProductRow(p, pathOf = () => []) {
  return {
    id: p.id, sort_order: Number(p.sort_order ?? 0), icon: p.icon, title: p.title,
    carouselSummary: p.carousel_summary, description: p.description, tags: parseJson(p.tags, []),
    active: Boolean(p.active), slug: p.slug || p.id.toLowerCase(), art: p.art,
    l1: p.l1, l2: p.l2, l3: p.l3, sub: p.sub, summary: p.summary,
    specs: parseJson(p.specs, []), views: parseJson(p.views, [p.art]),
    price: Number(p.price), unit: p.unit,
    skuCode: p.sku_code || '', catalogNo: p.catalog_no || '', englishName: p.english_name || '',
    brandId: p.brand_id || '', salesUnit: p.sales_unit || '', spec: p.spec || '',
    listPrice: p.list_price === null ? null : Number(p.list_price), priceText: p.price_text || '',
    casNo: p.cas_no || '', stock: Number(p.stock ?? 999), leadTime: p.lead_time || '1周内',
    shippingRule: p.shipping_rule || '', recommended: Boolean(p.recommended),
    promo: Boolean(p.promo), imageUrl: p.image_url || '', extra: parseJson(p.extra, {}),
    path: pathOf(p.l3 || p.l2 || p.l1)
  };
}

export function toRowValues(p) {
  return [
    p.id, p.sort_order ?? 0, p.icon || 'i-flask', p.title, p.carouselSummary || p.summary || '',
    p.description || p.summary || '', JSON.stringify(p.tags || []), p.active === false ? 0 : 1,
    p.slug || p.id.toLowerCase(), p.art || 'flask', p.l1 || '', p.l2 || '', p.l3 || '',
    p.sub || '', p.summary || '', JSON.stringify(p.specs || []), JSON.stringify(p.views || []),
    Number(p.price || 0), p.unit || '',
    p.skuCode || '', p.catalogNo || '', p.englishName || '', p.brandId || '',
    p.salesUnit || '', p.spec || '', p.listPrice === null || p.listPrice === undefined ? null : Number(p.listPrice),
    p.priceText || '', p.casNo || '', Number(p.stock ?? 999), p.leadTime || '1周内',
    p.shippingRule || '', p.recommended ? 1 : 0, p.promo ? 1 : 0, p.imageUrl || '',
    JSON.stringify(p.extra || {})
  ];
}

export async function countProducts() {
  const rows = await query('SELECT COUNT(*) AS c FROM products');
  return Number(rows[0]?.c || 0);
}

export async function listProducts(filters = {}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const size = Math.min(100, Math.max(1, Number(filters.size) || 20));
  const where = [];
  const params = [];
  if (filters.q) {
    where.push('(title LIKE ? OR catalog_no LIKE ? OR sku_code LIKE ? OR english_name LIKE ? OR cas_no LIKE ? OR id LIKE ?)');
    const like = `%${filters.q}%`;
    params.push(like, like, like, like, like, like);
  }
  if (filters.catalogNo) { where.push('catalog_no LIKE ?'); params.push(`%${filters.catalogNo}%`); }
  if (filters.brandId) { where.push('brand_id = ?'); params.push(filters.brandId); }
  if (filters.category) { where.push('(l1 = ? OR l2 = ? OR l3 = ?)'); params.push(filters.category, filters.category, filters.category); }
  if (filters.status === 'active') where.push('active = 1');
  else if (filters.status === 'inactive') where.push('active = 0');
  if (filters.recommended === '1') where.push('recommended = 1');
  if (filters.promo === '1') where.push('promo = 1');
  const clause = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const totalRows = await query(`SELECT COUNT(*) AS c FROM products${clause}`, params);
  const total = Number(totalRows[0]?.c || 0);
  const rows = await query(
    `SELECT * FROM products${clause} ORDER BY sort_order, id LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );
  const { pathOf } = await getCategoryMap();
  return { items: rows.map(r => mapProductRow(r, pathOf)), total, page, size, pages: Math.max(1, Math.ceil(total / size)) };
}

export async function getProduct(id) {
  const rows = await query('SELECT * FROM products WHERE id = ?', [id]);
  if (!rows.length) throw new NotFoundError(`产品不存在：${id}`);
  const { pathOf } = await getCategoryMap();
  return mapProductRow(rows[0], pathOf);
}

export async function createProduct(data) {
  await transaction(async conn => {
    await conn.execute(`INSERT INTO products (${PRODUCT_COLUMNS.join(', ')}) VALUES (${PRODUCT_COLUMNS.map(() => '?').join(', ')})`, toRowValues(data));
  });
  return getProduct(data.id);
}

export async function updateProduct(id, data) {
  const existing = await query('SELECT * FROM products WHERE id = ?', [id]);
  if (!existing.length) throw new NotFoundError(`产品不存在：${id}`);
  const merged = { ...mapProductRow(existing[0]), ...data, id };
  await transaction(async conn => {
    const set = PRODUCT_COLUMNS.filter(c => c !== 'id').map(c => `${c} = ?`).join(', ');
    await conn.execute(`UPDATE products SET ${set} WHERE id = ?`, [...toRowValues(merged).slice(1), id]);
  });
  return getProduct(id);
}

export async function removeProduct(id) {
  const existing = await query('SELECT id FROM products WHERE id = ?', [id]);
  if (!existing.length) throw new NotFoundError(`产品不存在：${id}`);
  await transaction(async conn => {
    await conn.execute('DELETE FROM product_attachments WHERE product_id = ?', [id]);
    await conn.execute('DELETE FROM products WHERE id = ?', [id]);
  });
  return { ok: true, id };
}
