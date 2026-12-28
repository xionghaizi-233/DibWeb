import { query, execute, transaction, rowsToPlain } from '../db/connection.js';
import { buildSeedData } from '../db/seed-data.js';
import { buildStandardCategoryTree, ATTACHMENT_TYPES, ACTIVE_BRANDS } from '../db/catalog-dictionary.js';

function parseJson(text, fallback) {
  if (text === null || text === undefined) return fallback;
  if (typeof text !== 'string') return text;
  try { return JSON.parse(text); } catch { return fallback; }
}

async function bulkInsert(conn, table, columns, rows) {
  if (!rows.length) return;
  const placeholders = rows.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
  const flat = rows.flat();
  await conn.execute(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders}`, flat);
}

export async function getSite() {
  const settingRows = await query('SELECT data FROM site_settings WHERE id = 1');
  const settings = settingRows.length ? parseJson(settingRows[0].data, {}) : {};
  const qcRows = rowsToPlain(await query('SELECT range_key, sort_order, label, value FROM qc_series ORDER BY range_key, sort_order'));
  const qcSeries = { '7': [], '30': [], '90': [] };
  qcRows.forEach(r => { (qcSeries[r.range_key] ||= []).push({ label: r.label, v: Number(r.value) }); });

  const catRows = rowsToPlain(await query('SELECT id, parent_id, name, level, slug, code, description, enabled, sort_order FROM categories ORDER BY level, sort_order, id'));
  const categories = catRows.map(c => ({ ...c, parent_id: c.parent_id || null, level: Number(c.level), enabled: Boolean(c.enabled) }));
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]));
  const pathOf = id => {
    const out = [];
    let cur = catMap[id];
    while (cur) { out.unshift(cur.name); cur = cur.parent_id ? catMap[cur.parent_id] : null; }
    return out;
  };

  return {
    settings,
    stats: rowsToPlain(await query('SELECT eyebrow, value, decimals, suffix, label FROM stats ORDER BY sort_order, id'))
      .map(r => ({ ...r, value: Number(r.value) })),
    products: rowsToPlain(await query('SELECT * FROM products ORDER BY sort_order, id'))
      .map(p => ({
        id: p.id, icon: p.icon, title: p.title, carouselSummary: p.carousel_summary,
        description: p.description, tags: parseJson(p.tags, []), active: Boolean(p.active),
        slug: p.slug || p.id.toLowerCase(), art: p.art, l1: p.l1, l2: p.l2, l3: p.l3,
        sub: p.sub, summary: p.summary, specs: parseJson(p.specs, []), views: parseJson(p.views, [p.art]),
        price: Number(p.price), unit: p.unit, path: pathOf(p.l3),
        skuCode: p.sku_code || '', catalogNo: p.catalog_no || '', englishName: p.english_name || '',
        brandId: p.brand_id || '', salesUnit: p.sales_unit || '', spec: p.spec || '',
        listPrice: p.list_price === null ? null : Number(p.list_price), priceText: p.price_text || '',
        casNo: p.cas_no || '', stock: Number(p.stock ?? 999), leadTime: p.lead_time || '1周内',
        shippingRule: p.shipping_rule || '', recommended: Boolean(p.recommended),
        promo: Boolean(p.promo), imageUrl: p.image_url || '', extra: parseJson(p.extra, {})
      })),
    advantages: rowsToPlain(await query('SELECT title, description FROM advantages ORDER BY sort_order, id')),
    processSteps: rowsToPlain(await query('SELECT icon, step_label, title, description FROM process_steps ORDER BY sort_order, id'))
      .map(r => ({ icon: r.icon, stepLabel: r.step_label, title: r.title, description: r.description })),
    qcSeries,
    ringMetrics: rowsToPlain(await query('SELECT percent, title, description FROM ring_metrics ORDER BY sort_order, id'))
      .map(r => ({ ...r, percent: Number(r.percent) })),
    certifications: rowsToPlain(await query('SELECT icon, title, description FROM certifications ORDER BY sort_order, id')),
    news: rowsToPlain(await query('SELECT id, category, date, title, summary, detail, published FROM news ORDER BY sort_order, id'))
      .map(n => ({ ...n, published: Boolean(n.published) })),
    categories,
    documents: rowsToPlain(await query('SELECT id, name, code, type, date, cats FROM documents ORDER BY sort_order, id'))
      .map(d => ({ ...d, cats: parseJson(d.cats, []) })),
    solutions: rowsToPlain(await query('SELECT cat, title, brief, detail, date FROM solutions ORDER BY sort_order, id')),
    gallery: rowsToPlain(await query('SELECT title, cat, art, ratio, description FROM gallery ORDER BY sort_order, id'))
      .map(g => ({ ...g, desc: g.description })),
    media: rowsToPlain(await query('SELECT id, created_at, filename, url, mime, size, alt, group_name FROM media ORDER BY sort_order, created_at'))
      .map(m => ({ ...m, size: Number(m.size) })),
    brands: rowsToPlain(await query('SELECT * FROM brands ORDER BY sort_order, id'))
      .map(b => ({ ...b, enabled: Boolean(b.enabled), certified: Boolean(b.certified), sort_order: Number(b.sort_order) })),
    attachmentTypes: rowsToPlain(await query('SELECT * FROM attachment_types ORDER BY sort_order, id'))
      .map(t => ({ ...t, enabled: Boolean(t.enabled), sort_order: Number(t.sort_order) })),
    productAttachments: rowsToPlain(await query('SELECT * FROM product_attachments ORDER BY sort_order, created_at, id'))
      .map(a => ({
        ...a,
        // 前端统一用驼峰字段：数据库是 product_id / type_code，必须在这里转一次
        productId: a.product_id,
        typeCode: a.type_code,
        enabled: Boolean(a.enabled),
        size: Number(a.size),
        sort_order: Number(a.sort_order)
      })),
    importRecords: rowsToPlain(await query('SELECT * FROM import_records ORDER BY created_at DESC, id'))
      .map(r => ({ ...r, total_rows: Number(r.total_rows), success_rows: Number(r.success_rows), failed_rows: Number(r.failed_rows), errors: parseJson(r.errors, []) })),
    categoryDictionary: rowsToPlain(await query('SELECT id, parent_id, name, level, code, description, sort_order FROM category_dictionary ORDER BY level, sort_order, id'))
      .map(c => ({ ...c, parent_id: c.parent_id || null, level: Number(c.level), sort_order: Number(c.sort_order) }))
  };
}

async function insertStats(conn, items) {
  await bulkInsert(conn, 'stats', ['sort_order', 'eyebrow', 'value', 'decimals', 'suffix', 'label'],
    items.map((it, i) => [i, it.eyebrow, it.value, it.decimals, it.suffix, it.label]));
}

async function insertProducts(conn, items) {
  await bulkInsert(conn, 'products',
    ['id', 'sort_order', 'icon', 'title', 'carousel_summary', 'description', 'tags', 'active',
      'slug', 'art', 'l1', 'l2', 'l3', 'sub', 'summary', 'specs', 'views', 'price', 'unit',
      'sku_code', 'catalog_no', 'english_name', 'brand_id', 'sales_unit', 'spec', 'list_price',
      'price_text', 'cas_no', 'stock', 'lead_time', 'shipping_rule', 'recommended', 'promo', 'image_url', 'extra'],
    items.map((it, i) => [
      it.id, i, it.icon || 'i-flask', it.title, it.carouselSummary || it.summary || '',
      it.description || it.summary || '', JSON.stringify(it.tags || []), it.active === false ? 0 : 1,
      it.slug || it.id.toLowerCase(), it.art || 'flask', it.l1 || '', it.l2 || '', it.l3 || '',
      it.sub || '', it.summary || '', JSON.stringify(it.specs || []), JSON.stringify(it.views || []),
      Number(it.price || 0), it.unit || '',
      it.skuCode || '', it.catalogNo || '', it.englishName || '', it.brandId || '',
      it.salesUnit || '', it.spec || '', it.listPrice === null || it.listPrice === undefined ? null : Number(it.listPrice),
      it.priceText || '', it.casNo || '', Number(it.stock ?? 999), it.leadTime || '1周内',
      it.shippingRule || '', it.recommended ? 1 : 0, it.promo ? 1 : 0, it.imageUrl || '',
      JSON.stringify(it.extra || {})
    ]));
}

async function insertCategories(conn, items) {
  await bulkInsert(conn, 'categories', ['id', 'parent_id', 'name', 'level', 'slug', 'code', 'description', 'enabled', 'sort_order'],
    items.map((it, i) => [it.id, it.parent_id || null, it.name, Number(it.level || 1), it.slug || it.id,
      it.code || '', it.description || '', it.enabled === false ? 0 : 1, it.sort_order ?? i]));
}

async function insertBrands(conn, items) {
  await bulkInsert(conn, 'brands',
    ['id', 'name', 'en_name', 'code', 'logo', 'sort_order', 'enabled', 'certified', 'shipping_rule', 'description', 'created_at'],
    items.map((it, i) => [it.id, it.name, it.enName || '', it.code || '', it.logo || '',
      it.sort_order ?? i, it.enabled === false ? 0 : 1, it.certified ? 1 : 0,
      it.shippingRule || '全国包邮', it.description || '', it.createdAt || new Date().toISOString()]));
}

async function insertAttachmentTypes(conn, items) {
  await bulkInsert(conn, 'attachment_types', ['id', 'name', 'code', 'description', 'sort_order', 'enabled', 'created_at'],
    items.map((it, i) => [it.id, it.name, it.code, it.description || '', it.sort_order ?? i,
      it.enabled === false ? 0 : 1, it.createdAt || new Date().toISOString()]));
}

async function insertProductAttachments(conn, items) {
  await bulkInsert(conn, 'product_attachments',
    ['id', 'product_id', 'type_code', 'name', 'filename', 'url', 'mime', 'size', 'enabled', 'sort_order', 'created_at'],
    items.map((it, i) => [it.id, it.productId, it.typeCode || 'MANUAL', it.name, it.filename || '',
      it.url, it.mime || '', Number(it.size || 0), it.enabled === false ? 0 : 1, it.sort_order ?? i,
      it.createdAt || new Date().toISOString()]));
}

async function insertCategoryDictionary(conn, tree) {
  const flat = [];
  const walk = nodes => nodes.forEach((n, i) => {
    const { children, ...rest } = n;
    flat.push({ ...rest, parent_id: n.parent_id || null, sort_order: n.sort_order ?? i });
    if (children) walk(children);
  });
  walk(tree);
  await bulkInsert(conn, 'category_dictionary',
    ['id', 'parent_id', 'name', 'level', 'code', 'description', 'sort_order'],
    flat.map(c => [c.id, c.parent_id, c.name, Number(c.level), c.code || '', c.description || '', c.sort_order]));
}

async function insertDocuments(conn, items) {
  await bulkInsert(conn, 'documents', ['id', 'sort_order', 'name', 'code', 'type', 'date', 'cats'],
    items.map((it, i) => [it.id || `DOC-${String(i + 1).padStart(3, '0')}`, i, it.name, it.code || '', it.type || 'manual', it.date || '', JSON.stringify(it.cats || [])]));
}

async function insertSolutions(conn, items) {
  await bulkInsert(conn, 'solutions', ['sort_order', 'cat', 'title', 'brief', 'detail', 'date'],
    items.map((it, i) => [i, it.cat || '', it.title, it.brief || '', it.detail || '', it.date || '']));
}

async function insertGallery(conn, items) {
  await bulkInsert(conn, 'gallery', ['sort_order', 'title', 'cat', 'art', 'ratio', 'description'],
    items.map((it, i) => [i, it.title, it.cat || '', it.art || 'flask', it.ratio || '1/1', it.description || '']));
}

async function insertMedia(conn, items) {
  await bulkInsert(conn, 'media', ['id', 'created_at', 'filename', 'url', 'mime', 'size', 'alt', 'group_name', 'sort_order'],
    items.map((it, i) => [it.id, it.created_at || new Date().toISOString(), it.filename, it.url, it.mime || '',
      Number(it.size || 0), it.alt || '', it.group_name || '', it.sort_order ?? i]));
}

async function insertAdvantages(conn, items) {
  await bulkInsert(conn, 'advantages', ['sort_order', 'title', 'description'],
    items.map((it, i) => [i, it.title, it.description]));
}

async function insertProcessSteps(conn, items) {
  await bulkInsert(conn, 'process_steps', ['sort_order', 'icon', 'step_label', 'title', 'description'],
    items.map((it, i) => [i, it.icon, it.stepLabel ?? it.step_label, it.title, it.description]));
}

async function insertQcSeries(conn, series) {
  const rows = [];
  for (const key of ['7', '30', '90']) {
    (series[key] || []).forEach((p, i) => rows.push([key, i, p.label, p.v]));
  }
  await bulkInsert(conn, 'qc_series', ['range_key', 'sort_order', 'label', 'value'], rows);
}

async function insertRingMetrics(conn, items) {
  await bulkInsert(conn, 'ring_metrics', ['sort_order', 'percent', 'title', 'description'],
    items.map((it, i) => [i, it.percent, it.title, it.description]));
}

async function insertCertifications(conn, items) {
  await bulkInsert(conn, 'certifications', ['sort_order', 'icon', 'title', 'description'],
    items.map((it, i) => [i, it.icon, it.title, it.description]));
}

async function insertNews(conn, items) {
  await bulkInsert(conn, 'news', ['id', 'sort_order', 'category', 'date', 'title', 'summary', 'detail', 'published'],
    items.map((it, i) => [it.id, i, it.category, it.date, it.title, it.summary, it.detail, it.published ? 1 : 0]));
}

export async function seedIfEmpty() {
  const exists = await query('SELECT 1 FROM site_settings WHERE id = 1');
  if (exists.length) return false;
  const seed = buildSeedData();
  await transaction(async conn => {
    await conn.execute('INSERT INTO site_settings(id, data, updated_at) VALUES (1, ?, ?)',
      [JSON.stringify(seed.settings), new Date().toISOString()]);
    await insertStats(conn, seed.stats);
    await insertProducts(conn, seed.products);
    await insertAdvantages(conn, seed.advantages);
    await insertProcessSteps(conn, seed.processSteps);
    await insertQcSeries(conn, seed.qcSeries);
    await insertRingMetrics(conn, seed.ringMetrics);
    await insertCertifications(conn, seed.certifications);
    await insertNews(conn, seed.news);
  });
  return true;
}

/** 目录字典与品牌/附件类型初始化（对已有站点幂等补齐） */
export async function seedCatalogAdmin() {
  const [{ c: brandCount }] = await query('SELECT COUNT(*) AS c FROM brands');
  const [{ c: typeCount }] = await query('SELECT COUNT(*) AS c FROM attachment_types');
  const [{ c: dictCount }] = await query('SELECT COUNT(*) AS c FROM category_dictionary');
  if (brandCount || typeCount || dictCount) return false;
  const now = new Date().toISOString();
  const brands = ACTIVE_BRANDS.map((name, i) => ({
    id: 'BR-' + String(i + 1).padStart(3, '0'), name, enName: name,
    code: 'DIB', sort_order: i, certified: true, shippingRule: '全国包邮', createdAt: now
  }));
  await transaction(async conn => {
    await insertBrands(conn, brands);
    await insertAttachmentTypes(conn, ATTACHMENT_TYPES.map(t => ({ ...t, createdAt: now })));
    await insertCategoryDictionary(conn, buildStandardCategoryTree());
  });
  return true;
}

export const replaceHandlers = {
  stats: items => transaction(async conn => { await conn.execute('DELETE FROM stats'); await insertStats(conn, items); }),
  products: items => transaction(async conn => { await conn.execute('DELETE FROM products'); await insertProducts(conn, items); }),
  advantages: items => transaction(async conn => { await conn.execute('DELETE FROM advantages'); await insertAdvantages(conn, items); }),
  processSteps: items => transaction(async conn => { await conn.execute('DELETE FROM process_steps'); await insertProcessSteps(conn, items); }),
  qcSeries: series => transaction(async conn => { await conn.execute('DELETE FROM qc_series'); await insertQcSeries(conn, series); }),
  ringMetrics: items => transaction(async conn => { await conn.execute('DELETE FROM ring_metrics'); await insertRingMetrics(conn, items); }),
  certifications: items => transaction(async conn => { await conn.execute('DELETE FROM certifications'); await insertCertifications(conn, items); }),
  news: items => transaction(async conn => { await conn.execute('DELETE FROM news'); await insertNews(conn, items); }),
  categories: items => transaction(async conn => { await conn.execute('DELETE FROM categories'); await insertCategories(conn, items); }),
  documents: items => transaction(async conn => { await conn.execute('DELETE FROM documents'); await insertDocuments(conn, items); }),
  solutions: items => transaction(async conn => { await conn.execute('DELETE FROM solutions'); await insertSolutions(conn, items); }),
  gallery: items => transaction(async conn => { await conn.execute('DELETE FROM gallery'); await insertGallery(conn, items); }),
  media: items => transaction(async conn => { await conn.execute('DELETE FROM media'); await insertMedia(conn, items); }),
  brands: items => transaction(async conn => { await conn.execute('DELETE FROM brands'); await insertBrands(conn, items); }),
  attachmentTypes: items => transaction(async conn => { await conn.execute('DELETE FROM attachment_types'); await insertAttachmentTypes(conn, items); }),
  productAttachments: items => transaction(async conn => { await conn.execute('DELETE FROM product_attachments'); await insertProductAttachments(conn, items); })
};

export async function insertMediaItem(item) {
  await execute(
    'INSERT INTO media(id, created_at, filename, url, mime, size, alt, group_name, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [item.id, item.created_at, item.filename, item.url, item.mime, item.size, item.alt || '', item.group_name || '', item.sort_order || 0]
  );
}

export async function deleteMediaItem(id) {
  await execute('DELETE FROM media WHERE id = ?', [id]);
}

export async function updateSettings(settings) {
  await execute(`INSERT INTO site_settings(id, data, updated_at) VALUES (1, ?, ?) AS new
    ON DUPLICATE KEY UPDATE data = new.data, updated_at = new.updated_at`,
    [JSON.stringify(settings), new Date().toISOString()]);
}
