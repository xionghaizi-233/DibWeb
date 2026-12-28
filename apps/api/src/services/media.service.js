import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import config from '../config.js';
import { query } from '../db/connection.js';
import { insertMediaItem, deleteMediaItem } from '../repositories/site.repo.js';
import { ValidationError, NotFoundError } from '../lib/errors.js';
import { plainObject, str } from '../lib/validate.js';

const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'image/gif': 'gif', 'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/zip': 'zip',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/octet-stream': 'bin'
};
const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_ATTACHMENT = 20 * 1024 * 1024;

export function getUploadsDir() {
  const dir = config.uploadsDir;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function uploadMedia(body) {
  const d = plainObject(body, 'media');
  const dataUrl = str(d.dataUrl, 'media.dataUrl', { min: 20, max: MAX_UPLOAD * 2 });
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new ValidationError('仅支持 PNG / JPEG / WebP / GIF / SVG 图片的 base64 数据');
  const mime = m[1], ext = MIME_EXT[mime];
  const buffer = Buffer.from(m[2], 'base64');
  if (!buffer.length || buffer.length > MAX_UPLOAD) throw new ValidationError('图片大小需在 1 B ~ 5 MB 之间');
  if (mime === 'image/svg+xml' && /<script|onload=|onerror=/i.test(buffer.toString('utf8'))) {
    throw new ValidationError('SVG 不允许包含脚本或事件处理器');
  }
  const id = 'MED-' + crypto.randomBytes(6).toString('hex');
  const filename = `${id}.${ext}`;
  fs.writeFileSync(path.join(getUploadsDir(), filename), buffer);
  const item = {
    id,
    created_at: new Date().toISOString(),
    filename: str(d.filename || filename, 'media.filename', { max: 200 }),
    url: `/uploads/${filename}`,
    mime,
    size: buffer.length,
    alt: str(d.alt || '', 'media.alt', { max: 200 }),
    group_name: str(d.group_name || '', 'media.group_name', { max: 80 }),
    sort_order: 0
  };
  try {
    await insertMediaItem(item);
  } catch (err) {
    fs.unlinkSync(path.join(getUploadsDir(), filename));
    throw err;
  }
  return item;
}

/** 产品附件上传（PDF / Office / 图片 / 压缩包，≤ 20 MB），仅落盘并返回 URL，由 product_attachments 负责绑定 */
export async function uploadAttachment(body) {
  const d = plainObject(body, 'attachment');
  const dataUrl = str(d.dataUrl, 'attachment.dataUrl', { min: 20, max: MAX_ATTACHMENT * 2 });
  const m = dataUrl.match(/^data:([A-Za-z0-9.+-]+\/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || !MIME_EXT[m[1]]) throw new ValidationError('不支持的附件类型，请上传 PDF / Word / Excel / 图片 / ZIP / CSV');
  const mime = m[1], ext = MIME_EXT[mime];
  const buffer = Buffer.from(m[2], 'base64');
  if (!buffer.length || buffer.length > MAX_ATTACHMENT) throw new ValidationError('附件大小需在 1 B ~ 20 MB 之间');
  if (mime === 'image/svg+xml' && /<script|onload=|onerror=/i.test(buffer.toString('utf8'))) {
    throw new ValidationError('SVG 不允许包含脚本或事件处理器');
  }
  const id = 'ATT-FILE-' + crypto.randomBytes(6).toString('hex');
  const filename = `${id}.${ext}`;
  fs.writeFileSync(path.join(getUploadsDir(), filename), buffer);
  return {
    id, filename: str(d.filename || filename, 'attachment.filename', { max: 200 }),
    url: `/uploads/${filename}`, mime, size: buffer.length
  };
}

export async function removeMedia(id) {
  const clean = str(id, 'id', { max: 64 });
  if (!/^[A-Za-z0-9_-]+$/.test(clean)) throw new ValidationError('媒体 ID 不合法');
  const rows = await query('SELECT filename FROM media WHERE id = ?', [clean]);
  if (!rows.length) throw new NotFoundError('媒体记录不存在');
  const filename = path.basename(rows[0].filename);
  await deleteMediaItem(clean);
  const file = path.join(getUploadsDir(), filename);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  return { ok: true, id: clean };
}
