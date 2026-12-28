import crypto from 'node:crypto';
import { query, execute, transaction } from '../db/connection.js';
import { NotFoundError, ConflictError } from '../lib/errors.js';
import { str } from '../lib/validate.js';
import {
  validateBrands, validateAttachmentTypes, validateProductAttachments
} from './site.service.js';

const TABLES = {
  brands: {
    table: 'brands', prefix: 'BR-', validate: validateBrands,
    columns: ['id', 'name', 'en_name', 'code', 'logo', 'sort_order', 'enabled', 'certified', 'shipping_rule', 'description', 'created_at'],
    toRow: b => [b.id, b.name, b.enName, b.code, b.logo, b.sort_order, b.enabled ? 1 : 0, b.certified ? 1 : 0, b.shippingRule, b.description, b.createdAt],
    fromRow: r => ({ ...r, enabled: Boolean(r.enabled), certified: Boolean(r.certified), sort_order: Number(r.sort_order) })
  },
  'attachment-types': {
    table: 'attachment_types', prefix: 'ATT-', validate: validateAttachmentTypes,
    columns: ['id', 'name', 'code', 'description', 'sort_order', 'enabled', 'created_at'],
    toRow: t => [t.id, t.name, t.code, t.description, t.sort_order, t.enabled ? 1 : 0, t.createdAt],
    fromRow: r => ({ ...r, enabled: Boolean(r.enabled), sort_order: Number(r.sort_order) })
  },
  attachments: {
    table: 'product_attachments', prefix: 'ATTF-', validate: validateProductAttachments,
    columns: ['id', 'product_id', 'type_code', 'name', 'filename', 'url', 'mime', 'size', 'enabled', 'sort_order', 'created_at'],
    toRow: a => [a.id, a.productId, a.typeCode, a.name, a.filename, a.url, a.mime, a.size, a.enabled ? 1 : 0, a.sort_order, a.createdAt],
    fromRow: r => ({ ...r, enabled: Boolean(r.enabled), size: Number(r.size), sort_order: Number(r.sort_order) })
  }
};

function configOf(kind) {
  const cfg = TABLES[kind];
  if (!cfg) throw new NotFoundError(`未知目录资源：${kind}`);
  return cfg;
}

export async function listRecords(kind) {
  const cfg = configOf(kind);
  const rows = await query(`SELECT * FROM ${cfg.table} ORDER BY sort_order, id`);
  return { items: rows.map(cfg.fromRow) };
}

export async function createRecord(kind, body) {
  const cfg = configOf(kind);
  const item = { ...body };
  if (!item.id) item.id = cfg.prefix + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(3).toString('hex');
  const clean = cfg.validate([item])[0];
  const exists = await query(`SELECT id FROM ${cfg.table} WHERE id = ?`, [clean.id]);
  if (exists.length) throw new ConflictError(`ID 已存在：${clean.id}`);
  await execute(`INSERT INTO ${cfg.table} (${cfg.columns.join(', ')}) VALUES (${cfg.columns.map(() => '?').join(', ')})`, cfg.toRow(clean));
  return clean;
}

export async function updateRecord(kind, id, body) {
  const cfg = configOf(kind);
  const cleanId = str(id, 'id', { min: 1, max: 64 });
  const rows = await query(`SELECT * FROM ${cfg.table} WHERE id = ?`, [cleanId]);
  if (!rows.length) throw new NotFoundError(`记录不存在：${cleanId}`);
  const merged = cfg.validate([{ ...cfg.fromRow(rows[0]), ...body, id: cleanId }])[0];
  const set = cfg.columns.filter(c => c !== 'id').map(c => `${c} = ?`).join(', ');
  await execute(`UPDATE ${cfg.table} SET ${set} WHERE id = ?`, [...cfg.toRow(merged).slice(1), cleanId]);
  return merged;
}

export async function deleteRecord(kind, id) {
  const cfg = configOf(kind);
  const cleanId = str(id, 'id', { min: 1, max: 64 });
  const res = await transaction(async conn => {
    const [r] = await conn.execute(`DELETE FROM ${cfg.table} WHERE id = ?`, [cleanId]);
    return r.affectedRows;
  });
  if (!res) throw new NotFoundError(`记录不存在：${cleanId}`);
  return { ok: true, id: cleanId };
}
