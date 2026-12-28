/**
 * 将官网原型目录数据导入 MySQL（可重复执行，幂等替换目录类表）。
 * 正式上线后应以 /admin 后台维护为准，本脚本仅用于初始化或原型同步。
 */
import { getDb, closeDb, ensureMySqlRunning, transaction } from '../src/db/connection.js';
import { PROTOTYPE_CATALOG } from '../src/db/prototype-catalog.js';

function loadPrototypeData() {
  return PROTOTYPE_CATALOG;
}

const ICON_BY_ART = {
  flask: 'i-flask', bottle: 'i-serum', vial: 'i-serum', tube: 'i-reagent',
  dish: 'i-consumable', plate: 'i-consumable', tip: 'i-consumable', bag: 'i-consumable',
  box: 'i-consumable', pack: 'i-consumable'
};

async function bulkInsert(conn, table, columns, rows) {
  if (!rows.length) return;
  const ph = rows.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
  await conn.execute(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${ph}`, rows.flat());
}

async function main() {
  await ensureMySqlRunning();
  await getDb();
  const D = loadPrototypeData();

  const categories = [];
  const walk = (nodes, parentId, level, order) => {
    nodes.forEach((n, i) => {
      categories.push([n.key, parentId, n.name, level, n.key, order * 100 + i]);
      if (n.children) walk(n.children, n.key, level + 1, i);
    });
  };
  walk(D.categoryTree, null, 1, 0);

  const products = D.products.map((p, i) => [
    p.id, i, ICON_BY_ART[p.art] || 'i-flask', p.title, p.summary, p.summary,
    JSON.stringify(p.path), p.active === false ? 0 : 1,
    p.slug, p.art, p.l1, p.l2, p.l3, p.sub, p.summary,
    JSON.stringify(p.specs), JSON.stringify(p.views), p.price, p.unit
  ]);

  const documents = D.downloads.map((d, i) => [
    'DOC-' + String(i + 1).padStart(3, '0'), i, d.name, d.code, d.type, d.date,
    JSON.stringify(d.cats || [])
  ]);

  const solutions = D.solutions.map((s, i) => [i, s.cat, s.title, s.brief, s.detail, s.date]);
  const gallery = D.gallery.map((g, i) => [i, g.title, g.cat, g.art, g.ratio, g.desc]);

  await transaction(async conn => {
    await conn.execute('DELETE FROM products');
    await conn.execute('DELETE FROM categories');
    await conn.execute('DELETE FROM documents');
    await conn.execute('DELETE FROM solutions');
    await conn.execute('DELETE FROM gallery');
    await bulkInsert(conn, 'categories', ['id', 'parent_id', 'name', 'level', 'slug', 'sort_order'], categories);
    await bulkInsert(conn, 'products',
      ['id', 'sort_order', 'icon', 'title', 'carousel_summary', 'description', 'tags', 'active',
        'slug', 'art', 'l1', 'l2', 'l3', 'sub', 'summary', 'specs', 'views', 'price', 'unit'], products);
    await bulkInsert(conn, 'documents', ['id', 'sort_order', 'name', 'code', 'type', 'date', 'cats'], documents);
    await bulkInsert(conn, 'solutions', ['sort_order', 'cat', 'title', 'brief', 'detail', 'date'], solutions);
    await bulkInsert(conn, 'gallery', ['sort_order', 'title', 'cat', 'art', 'ratio', 'description'], gallery);
  });

  console.log(`目录数据导入完成：categories=${categories.length}, products=${products.length}, documents=${documents.length}, solutions=${solutions.length}, gallery=${gallery.length}`);
  await closeDb();
}

main().catch(async err => {
  console.error('目录数据导入失败：', err.message);
  await closeDb();
  process.exitCode = 1;
});
