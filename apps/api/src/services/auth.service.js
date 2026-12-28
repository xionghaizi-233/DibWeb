import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { getAdmin, createAdmin, updateAdminPassword } from '../repositories/admin.repo.js';
import { createSessionToken } from '../middleware/auth.js';
import { ConflictError, UnauthorizedError, TooManyRequestsError, ValidationError } from '../lib/errors.js';
import { plainObject, str } from '../lib/validate.js';

const scrypt = promisify(crypto.scrypt);
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const MAX_TRACKED_KEYS = 5000;

/** 限流表按时间窗清理，避免长期运行后内存无上限增长 */
function sweep() {
  if (attempts.size < MAX_TRACKED_KEYS) return;
  const now = Date.now();
  for (const [key, entry] of attempts) {
    if (now - entry.start > WINDOW_MS) attempts.delete(key);
  }
}

function checkRate(key) {
  sweep();
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(key, { start: now, count: 1 });
    return;
  }
  if (entry.count >= MAX_ATTEMPTS) throw new TooManyRequestsError('登录尝试次数过多，请 10 分钟后再试');
  entry.count++;
}

function resetRate(key) {
  attempts.delete(key);
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)).toString('hex');
  return { hash, salt };
}

export async function verifyPassword(password, hashHex, salt) {
  const derived = await scrypt(password, salt, 64);
  const stored = Buffer.from(hashHex, 'hex');
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

export async function getAuthStatus(authenticated) {
  const admin = await getAdmin();
  return {
    initialized: Boolean(admin),
    authenticated: Boolean(authenticated),
    username: authenticated ? admin?.username || '' : ''
  };
}

export async function setupAdmin(body) {
  const data = plainObject(body);
  if (await getAdmin()) throw new ConflictError('管理员已初始化，请直接登录');
  const username = str(data.username, '用户名', { min: 3, max: 32 });
  const password = str(data.password, '密码', { min: 8, max: 128 });
  if (!/^[A-Za-z0-9_.-]+$/.test(username)) throw new ValidationError('用户名仅支持字母、数字、下划线、点或短横线');
  const { hash, salt } = await hashPassword(password);
  const admin = await createAdmin(username, hash, salt);
  return { token: createSessionToken(admin.username), username: admin.username };
}

export async function loginAdmin(body, ip) {
  checkRate(`login:${ip}`);
  const data = plainObject(body);
  const username = str(data.username, '用户名', { min: 1, max: 32 });
  const password = str(data.password, '密码', { min: 1, max: 128 });
  const admin = await getAdmin();
  if (!admin || admin.username !== username || !(await verifyPassword(password, admin.password_hash, admin.salt))) {
    throw new UnauthorizedError('用户名或密码不正确');
  }
  resetRate(`login:${ip}`);
  return { token: createSessionToken(admin.username), username: admin.username };
}

export async function changePassword(body) {
  const data = plainObject(body);
  const currentPassword = str(data.currentPassword, '当前密码', { min: 1, max: 128 });
  const newPassword = str(data.newPassword, '新密码', { min: 8, max: 128 });
  const admin = await getAdmin();
  if (!admin) throw new UnauthorizedError();
  if (!(await verifyPassword(currentPassword, admin.password_hash, admin.salt))) {
    throw new UnauthorizedError('当前密码不正确');
  }
  const { hash, salt } = await hashPassword(newPassword);
  await updateAdminPassword(hash, salt);
  return { ok: true };
}
