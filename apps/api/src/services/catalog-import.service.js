import crypto from 'node:crypto';
import ExcelJS from 'exceljs';
import { query, transaction } from '../db/connection.js';
import { ValidationError } from '../lib/errors.js';
import { str } from '../lib/validate.js';
import {
  IMPORT_HEADERS, ATTACHMENT_TYPES, DICT_LEVEL1, DICT_LEVEL2, DICT_LEVEL3,
  DICT_BRANDS, ACTIVE_BRANDS, DICT_SHIPPING, splitLevel2
} from '../db/catalog-dictionary.js';

const MAX_ROWS = 30000;
const PRICE_TEXT_VALUES = ['无价格', '面议', '（可申请免费试用）', '（检测平台可用）'];
const SKU_COLUMNS = [
  'id', 'sort_order', 'icon', 'title', 'carousel_summary', 'description', 'tags', 'active',
  'slug', 'art', 'l1', 'l2', 'l3', 'sub', 'summary', 'specs', 'views', 'price', 'unit',
  'sku_code', 'catalog_no', 'english_name', 'brand_id', 'sales_unit', 'spec', 'list_price',
  'price_text', 'cas_no', 'stock', 'lead_time', 'shipping_rule', 'recommended', 'promo', 'image_url'
];

const IMPORT_NOTES = [
  '商品导入说明（参照「一科生物科技有限公司-通用模板(1).xlsx」18 条字段规范）：',
  '1. 第 2 行为字段表头，第 3 行起为数据；示例行与空行自动忽略，请勿修改表头名称。',
  '2. 规格编码必须唯一，作为 SKU 唯一标识；同分类 + 同品牌 + 同货号可对应多个规格行。',
  '3. 货号/目录号、商品名称、二级分类、销售单位、统一销售价(元)、库存、货期为必填。',
  '4. 二级分类填写「一级__二级」格式，如 生物试剂__免疫学；三级分类按标准字典选填。',
  '5. 品牌需在品牌列表中存在，默认匹配「一科生物(YIKE)」「DIB」等已认证品牌。',
  '6. 统一销售价支持数值或状态文本（无价格 / 面议 / 可申请免费试用 / 检测平台可用），文本态官网显示「价格面议」。',
  '7. CAS 号仅危化品与常规化学试剂必填，格式 2-8位-2位-1位，如 64-17-5。',
  '8. 产品描述填写后覆盖系统已有描述；留空则保留原描述。',
  '9. 货期统一归一为「1周内」；运费设置可选「全国包邮」或「运费」。',
  '10. 目录价用于协议价参考，未填写时与统一销售价一致。'
];

/** 生成标准 Excel 导入模板（含字段说明、示例行、分类/品牌/附件类型字典页） */
export async function buildTemplateWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'DIB BIO CMS';
  wb.created = new Date();

  const sheet = wb.addWorksheet('商品导入模板');
  sheet.addRow(IMPORT_NOTES);
  sheet.mergeCells('A1:O1');
  sheet.getCell('A1').alignment = { wrapText: true, vertical: 'middle' };
  sheet.getRow(1).height = 110;
  sheet.addRow(IMPORT_HEADERS);
  sheet.getRow(2).font = { bold: true, color: { argb: 'FF0A1A3A' } };
  sheet.getRow(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F7F5' } };
  sheet.addRow([
    'MB1107-1', 'YB115685-100', '【示例请删除】Anti-Collagen III Rabbit pAb',
    '生物试剂__免疫学', '单克隆抗体', '一科生物(YIKE)', '支', '100 μL', 1650,
    '', 999, '产品简介\n用于免疫印迹与免疫组化检测。', '1周内', '全国包邮', 1650
  ]);
  sheet.columns = IMPORT_HEADERS.map((_, i) => ({ width: i === 11 ? 42 : 20 }));

  const dict = wb.addWorksheet('字典参照');
  dict.addRow(['一级分类', '二级分类', '三级分类', '品牌', '运费设置']);
  const maxLen = Math.max(DICT_LEVEL1.length, DICT_LEVEL2.length, DICT_LEVEL3.length, DICT_BRANDS.length);
  for (let i = 0; i < maxLen; i++) {
    dict.addRow([DICT_LEVEL1[i] || '', DICT_LEVEL2[i] || '', DICT_LEVEL3[i] || '', DICT_BRANDS[i] || '', DICT_SHIPPING[i] || '']);
  }
  dict.columns = [{ width: 18 }, { width: 42 }, { width: 26 }, { width: 32 }, { width: 16 }];

  const att = wb.addWorksheet('附件类型');
  att.addRow(['类型名称', '类型编码', '类型描述', '排序', '启用状态']);
  ATTACHMENT_TYPES.forEach(t => att.addRow([t.name, t.code, t.description, t.sort_order, '启用']));
  att.columns = [{ width: 18 }, { width: 16 }, { width: 32 }, { width: 10 }, { width: 12 }];

  return wb.xlsx.writeBuffer();
}

function cellText(row, col) {
  const c = row.getCell(col);
  const v = c.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map(t => t.text).join('').trim();
    if (v.text !== undefined) return String(v.text).trim();
    if (v.result !== undefined) return String(v.result).trim();
    return '';
  }
  return String(v).trim();
}

function normalizeHeader(h) {
  const v = String(h || '').replace(/[\s*（）()]/g, '');
  if (v === '统一销售价元') return '统一销售价(元)';
  if (v === '目录价元') return '目录价(元)';
  if (v === 'CAS' || v === 'CAS号') return 'CAS';
  return v;
}

const ALIASES = {
  '规格编码': 'skuCode', '货号/目录号': 'catalogNo', '货号': 'catalogNo', '目录号': 'catalogNo',
  '商品名称': 'title', '产品名称': 'title', '二级分类': 'level2', '三级分类': 'level3',
  '品牌': 'brand', '销售单位': 'salesUnit', '产品规格': 'spec', '规格': 'spec',
  '统一销售价(元)': 'price', '统一销售价': 'price', 'CAS': 'casNo', 'CAS号': 'casNo',
  '库存': 'stock', '产品描述': 'description', '货期': 'leadTime',
  '运费设置': 'shippingRule', '目录价(元)': 'listPrice', '目录价': 'listPrice',
  '英文名称': 'englishName', '简称': 'shortName'
};

async function parseWorkbook(buffer, filename, sheetName) {
  const wb = new ExcelJS.Workbook();
  if (/\.csv$/i.test(filename)) await wb.csv.load(buffer, { parser: { strict: false } });
  else await wb.xlsx.load(buffer);

  const sheets = wb.worksheets.filter(s => s.name !== 'hidden' && s.name !== '字典参照' && s.name !== '附件类型');
  const sheet = (sheetName && wb.getWorksheet(sheetName)) || sheets[0];
  if (!sheet) throw new ValidationError('文件中没有可导入的工作表');

  let headerRowNum = 0;
  const colMap = {};
  for (let r = 1; r <= Math.min(6, sheet.rowCount); r++) {
    const row = sheet.getRow(r);
    const found = {};
    for (let c = 1; c <= Math.min(24, sheet.columnCount); c++) {
      const key = ALIASES[normalizeHeader(cellText(row, c))];
      if (key && !found[key]) found[key] = c;
    }
    if (found.title && (found.catalogNo || found.level2)) { headerRowNum = r; Object.assign(colMap, found); break; }
  }
  if (!headerRowNum) throw new ValidationError('未找到标准表头（需包含「商品名称」及「货号/目录号」或「二级分类」）');

  const rows = [];
  for (let r = headerRowNum + 1; r <= Math.min(sheet.rowCount, headerRowNum + MAX_ROWS); r++) {
    const row = sheet.getRow(r);
    const rec = { _row: r };
    for (const [key, col] of Object.entries(colMap)) rec[key] = cellText(row, col);
    const meaningful = [rec.skuCode, rec.catalogNo, rec.title, rec.level2].join('').trim();
    if (!meaningful) continue;
    if (String(rec.title || '').startsWith('【示例') || String(rec.title || '').startsWith('示例')) continue;
    rows.push(rec);
  }
  return { sheetName: sheet.name, rows };
}

function slugifyId(raw, prefix) {
  const clean = String(raw || '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  if (clean && /^[A-Za-z]/.test(clean) && clean.toLowerCase() !== 'null') return clean;
  const hash = crypto.createHash('sha1').update(String(raw || crypto.randomUUID())).digest('hex').slice(0, 10);
  return `${prefix}-${clean && clean.toLowerCase() !== 'null' ? clean + '-' : ''}${hash}`;
}

/** 按 Excel 模板导入产品，自动补齐分类节点并记录导入结果 */
export async function importCatalog({ filename, base64, sheetName, mode = 'append', operator = 'admin' }) {
  const cleanFile = str(filename, 'filename', { min: 1, max: 200 });
  if (!/\.(xlsx|csv)$/i.test(cleanFile)) throw new ValidationError('仅支持 .xlsx 或 .csv 文件');
  const raw = str(base64, 'base64', { min: 20, max: 12000000 });
  const b64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
  const buffer = Buffer.from(b64, 'base64');
  if (!buffer.length || buffer.length > 9 * 1024 * 1024) throw new ValidationError('文件大小需在 1 B ~ 9 MB 之间');

  const { sheetName: usedSheet, rows } = await parseWorkbook(buffer, cleanFile, sheetName);
  if (!rows.length) throw new ValidationError('未解析到有效数据行（表头下的示例行已自动忽略，请在示例行下方填写真实数据）');

  const existingBrands = await query('SELECT id, name FROM brands');
  const existingCats = await query('SELECT id, parent_id, name, level FROM categories');
  const existingSkus = await query('SELECT id, sku_code FROM products WHERE sku_code <> ""');

  const brandByName = new Map(existingBrands.map(b => [b.name.trim(), b.id]));
  const catByKey = new Map();
  existingCats.forEach(c => {
    catByKey.set(`${c.level}:${c.parent_id || ''}:${c.name}`, c.id);
    catByKey.set(`${c.level}:${c.name}`, c.id);
  });
  const skuSet = new Set(existingSkus.map(p => p.sku_code));
  const idSet = new Set((await query('SELECT id FROM products')).map(p => p.id));

  const errors = [];
  const valid = [];
  const newCats = new Map();

  const ensureCategory = (level, name, parentId) => {
    if (!name) return '';
    const key = `${level}:${parentId || ''}:${name}`;
    if (catByKey.has(key)) return catByKey.get(key);
    if (newCats.has(key)) return newCats.get(key).id;
    const id = slugifyId(`${parentId ? parentId + '-' : ''}${name}`, `IMP-L${level}`);
    const node = { id, parent_id: parentId || null, name, level, slug: id, code: '', description: '', enabled: 1 };
    newCats.set(key, node);
    return id;
  };

  rows.forEach(rec => {
    const rowNum = rec._row;
    const fail = msg => errors.push({ row: rowNum, message: msg });

    const catalogNo = rec.catalogNo || '';
    const title = rec.title || '';
    if (!catalogNo) return fail('货号/目录号不能为空');
    if (!title) return fail('商品名称不能为空');
    if (!rec.level2) return fail('二级分类不能为空');
    const [l1Name, l2Name] = splitLevel2(rec.level2);
    if (!l1Name) return fail('二级分类需为「一级__二级」格式');

    const skuCode = rec.skuCode || catalogNo;
    if (skuSet.has(skuCode)) return fail(`规格编码重复：${skuCode}`);
    skuSet.add(skuCode);

    const rawPrice = String(rec.price ?? '').trim();
    let price = 0, priceText = '';
    if (!rawPrice) return fail('统一销售价不能为空');
    if (PRICE_TEXT_VALUES.includes(rawPrice) || /无价格|面议|试用|检测平台/.test(rawPrice)) {
      priceText = rawPrice;
    } else {
      price = Number(rawPrice.replace(/[,，¥￥]/g, ''));
      if (!Number.isFinite(price) || price < 0 || price > 100000000) return fail(`统一销售价不合法：${rawPrice}`);
    }

    const stockRaw = String(rec.stock ?? '').trim();
    const stock = stockRaw === '' ? 999 : Number(stockRaw);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000000) return fail(`库存不合法：${stockRaw}`);

    const casNo = String(rec.casNo || '').trim();
    if (casNo && !/^\d{2,8}-\d{2}-\d{1}$/.test(casNo)) return fail(`CAS 号格式不正确：${casNo}`);

    const salesUnit = String(rec.salesUnit || '').trim();
    if (!salesUnit) return fail('销售单位不能为空');
    const spec = String(rec.spec || '').trim() || salesUnit;
    const brandName = String(rec.brand || '').trim();
    // 仅启用单一自有品牌时，Excel 中未精确匹配的品牌名统一归入该品牌（如 DIB）
    const brandId = brandByName.get(brandName) || (existingBrands.length === 1 ? existingBrands[0].id : '');

    const l1 = ensureCategory(1, l1Name, null);
    const l2 = ensureCategory(2, l2Name, l1);
    const l3 = ensureCategory(3, String(rec.level3 || '').trim(), l2);

    let id = slugifyId(skuCode, 'SKU');
    if (idSet.has(id)) id = slugifyId(`${skuCode}-${catalogNo}`, 'SKU');
    if (idSet.has(id)) id = `SKU-${crypto.randomBytes(5).toString('hex')}`;
    idSet.add(id);

    const listPriceRaw = String(rec.listPrice ?? '').trim();
    const listPrice = listPriceRaw === '' ? (priceText ? null : price) : Number(listPriceRaw.replace(/[,，¥￥]/g, ''));
    if (listPrice !== null && !Number.isFinite(listPrice)) return fail(`目录价不合法：${listPriceRaw}`);

    const leadTime = String(rec.leadTime || '1周内').trim() === '一周内' ? '1周内' : String(rec.leadTime || '1周内').trim();
    const shippingRule = DICT_SHIPPING.includes(String(rec.shippingRule || '').trim()) ? String(rec.shippingRule).trim() : '全国包邮';
    const description = String(rec.description || '').trim();
    const summary = title.slice(0, 200);

    valid.push({
      id, sort_order: 1000 + valid.length, icon: 'i-flask',
      title: title.slice(0, 120), carousel_summary: summary, description: description.slice(0, 2000),
      tags: JSON.stringify([l1Name, l2Name].filter(Boolean)), active: 1,
      slug: id.toLowerCase(), art: 'flask', l1, l2, l3,
      sub: String(rec.level3 || l2Name || '').slice(0, 80), summary,
      specs: JSON.stringify([['货号', catalogNo], ['规格', spec], ['品牌', brandName || '无品牌'],
        ['货期', leadTime], ['库存', String(stock)]].filter(r => r[1])),
      views: JSON.stringify(['flask']), price, unit: spec.slice(0, 40),
      sku_code: skuCode.slice(0, 80), catalog_no: catalogNo.slice(0, 80),
      english_name: String(rec.englishName || '').slice(0, 255), brand_id: brandId,
      sales_unit: salesUnit.slice(0, 40), spec: spec.slice(0, 120), list_price: listPrice,
      price_text: priceText.slice(0, 80), cas_no: casNo, stock, lead_time: leadTime.slice(0, 40),
      shipping_rule: shippingRule, recommended: 0, promo: 0, image_url: ''
    });
  });

  const recordId = 'IMP-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(3).toString('hex');
  const createdAt = new Date().toISOString();

  await transaction(async conn => {
    // 补齐导入中出现的分类节点
    for (const c of newCats.values()) {
      await conn.execute(
        'INSERT IGNORE INTO categories(id, parent_id, name, level, slug, code, description, enabled, sort_order) VALUES (?, ?, ?, ?, ?, "", "", 1, ?)',
        [c.id, c.parent_id, c.name, c.level, c.slug, 500 + c.level * 100]
      );
    }
    if (mode === 'replace') await conn.execute('DELETE FROM products WHERE sku_code <> ""');
    for (let i = 0; i < valid.length; i += 200) {
      const chunk = valid.slice(i, i + 200);
      const ph = chunk.map(() => `(${SKU_COLUMNS.map(() => '?').join(', ')})`).join(', ');
      await conn.execute(`INSERT IGNORE INTO products (${SKU_COLUMNS.join(', ')}) VALUES ${ph}`, chunk.flatMap(r => SKU_COLUMNS.map(k => r[k])));
    }
    await conn.execute(
      'INSERT INTO import_records(id, filename, sheet_name, total_rows, success_rows, failed_rows, status, errors, created_at, operator) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [recordId, cleanFile, usedSheet, rows.length, valid.length, errors.length,
        errors.length ? 'partial' : 'done', JSON.stringify(errors.slice(0, 200)), createdAt, operator]
    );
  });

  return {
    ok: true, recordId, filename: cleanFile, sheetName: usedSheet,
    totalRows: rows.length, successRows: valid.length, failedRows: errors.length,
    errors: errors.slice(0, 50)
  };
}

export function getDictSummary() {
  return {
    level1: DICT_LEVEL1, level2: DICT_LEVEL2, level3: DICT_LEVEL3,
    brands: ACTIVE_BRANDS, excelBrands: DICT_BRANDS,
    shipping: DICT_SHIPPING, headers: IMPORT_HEADERS
  };
}
