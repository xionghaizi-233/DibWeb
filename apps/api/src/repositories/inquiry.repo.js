import crypto from 'node:crypto';
import { query, execute, rowsToPlain } from '../db/connection.js';

export async function createInquiry(data) {
  const id = 'INQ-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const now = new Date().toISOString();
  await execute(`INSERT INTO inquiries(id, created_at, type, name, contact, extra_label, extra, message, status, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', '')`,
    [id, now, data.type, data.name, data.contact, data.extraLabel, data.extra, data.message]);
  return { ...data, id, createdAt: now, status: 'new', note: '' };
}

export async function listInquiries({ status, limit = 100 } = {}) {
  if (status) {
    return rowsToPlain(await query('SELECT * FROM inquiries WHERE status = ? ORDER BY created_at DESC LIMIT ?', [status, Number(limit)]));
  }
  return rowsToPlain(await query('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?', [Number(limit)]));
}

export async function updateInquiry(id, { status, note }) {
  const existing = (await query('SELECT * FROM inquiries WHERE id = ?', [id]))[0];
  if (!existing) return null;
  await execute('UPDATE inquiries SET status = ?, note = ? WHERE id = ?',
    [status ?? existing.status, note ?? existing.note, id]);
  return { ...(await query('SELECT * FROM inquiries WHERE id = ?', [id]))[0] };
}

export async function deleteInquiry(id) {
  const result = await execute('DELETE FROM inquiries WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
