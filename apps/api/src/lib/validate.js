import { ValidationError } from './errors.js';

export function plainObject(value, field = 'body') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(`${field} 必须是对象`);
  }
  return value;
}

export function str(value, field, { min = 0, max = 2000, allowEmpty = true, pattern } = {}) {
  if (value === undefined || value === null) {
    if (min > 0 || !allowEmpty) throw new ValidationError(`${field} 不能为空`);
    return '';
  }
  if (typeof value !== 'string') throw new ValidationError(`${field} 必须是字符串`);
  const v = value.trim();
  if (v.length < min) throw new ValidationError(`${field} 至少需要 ${min} 个字符`);
  if (v.length > max) throw new ValidationError(`${field} 不能超过 ${max} 个字符`);
  if (pattern && !pattern.test(v)) throw new ValidationError(`${field} 格式不正确`);
  return v;
}

export function num(value, field, { min = -Infinity, max = Infinity, integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new ValidationError(`${field} 必须是数字`);
  if (integer && !Number.isInteger(n)) throw new ValidationError(`${field} 必须是整数`);
  if (n < min || n > max) throw new ValidationError(`${field} 必须在 ${min} ~ ${max} 之间`);
  return n;
}

export function bool(value, field) {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  throw new ValidationError(`${field} 必须是布尔值`);
}

export function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) throw new ValidationError(`${field} 只能是：${allowed.join(' / ')}`);
  return value;
}

export function arr(value, field, { min = 0, max = 200 } = {}) {
  if (!Array.isArray(value)) throw new ValidationError(`${field} 必须是数组`);
  if (value.length < min) throw new ValidationError(`${field} 至少需要 ${min} 项`);
  if (value.length > max) throw new ValidationError(`${field} 最多 ${max} 项`);
  return value;
}

export function stringArray(value, field, { maxItems = 30, maxLen = 60 } = {}) {
  return arr(value, field, { max: maxItems }).map((item, i) => str(item, `${field}[${i}]`, { max: maxLen }));
}

export function isoDate(value, field) {
  const v = str(value, field, { min: 8, max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ValidationError(`${field} 需为 YYYY-MM-DD 格式`);
  return v;
}

export function iconKey(value, field, allowedIcons) {
  return oneOf(value, field, allowedIcons);
}

export function mediaUrl(value, field) {
  const v = str(value, field, { max: 2000000, allowEmpty: true });
  if (!v) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(v) ||
      /^https:\/\/[^\s]+$/.test(v) ||
      /^\/(?:uploads|assets)\/[A-Za-z0-9._/-]+$/.test(v)) {
    return v;
  }
  throw new ValidationError(`${field} 必须是图片 data URL、https 链接或站内静态/上传路径`);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeId(value, field = 'id') {
  const v = str(value, field, { min: 1, max: 64 });
  if (!/^[A-Za-z0-9_-]+$/.test(v)) throw new ValidationError(`${field} 包含非法字符`);
  return v;
}
