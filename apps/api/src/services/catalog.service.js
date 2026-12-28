import crypto from 'node:crypto';
import { validateProducts } from './site.service.js';
import { query } from '../db/connection.js';
import { ConflictError } from '../lib/errors.js';
import { str } from '../lib/validate.js';
import {
  listProducts, getProduct, createProduct, updateProduct, removeProduct
} from '../repositories/catalog.repo.js';

function validateOne(input) {
  const list = validateProducts([input]);
  return list[0];
}

async function ensureUniqueSlug(slug, excludeId = '') {
  const rows = await query('SELECT id FROM products WHERE slug = ?', [slug]);
  if (rows.some(r => r.id !== excludeId)) throw new ConflictError(`产品 URL 标识已被占用：${slug}`);
}

export async function getProductsPage(params = {}) {
  return listProducts(params);
}

export async function getProductDetail(id) {
  const clean = str(id, 'id', { min: 1, max: 64 });
  return getProduct(clean);
}

export async function addProduct(body) {
  const d = { ...body };
  if (!d.id) d.id = 'SKU-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(3).toString('hex');
  if (!d.slug) d.slug = String(d.id).toLowerCase();
  const product = validateOne(d);
  await ensureUniqueSlug(product.slug);
  return createProduct(product);
}

export async function editProduct(id, body, partial = false) {
  const clean = str(id, 'id', { min: 1, max: 64 });
  const current = await getProduct(clean);
  const candidate = partial ? { ...current, ...body, id: clean } : { ...body, id: clean };
  if (!candidate.slug) candidate.slug = clean.toLowerCase();
  const product = validateOne(candidate);
  await ensureUniqueSlug(product.slug, clean);
  return updateProduct(clean, product);
}

export async function deleteProduct(id) {
  const clean = str(id, 'id', { min: 1, max: 64 });
  return removeProduct(clean);
}

export async function distinctCas() {
  const rows = await query('SELECT DISTINCT cas_no FROM products WHERE cas_no <> "" ORDER BY cas_no LIMIT 500');
  return rows.map(r => r.cas_no);
}
