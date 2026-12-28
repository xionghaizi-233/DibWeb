import fs from 'node:fs';
import crypto from 'node:crypto';
import { query, execute } from '../db/connection.js';
import config from '../config.js';

export async function getAdmin() {
  const rows = await query('SELECT * FROM admins WHERE id = 1');
  return rows.length ? { ...rows[0] } : null;
}

export async function createAdmin(username, passwordHash, salt) {
  const now = new Date().toISOString();
  await execute('INSERT INTO admins(id, username, password_hash, salt, created_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
    [username, passwordHash, salt, now, now]);
  return getAdmin();
}

export async function updateAdminPassword(passwordHash, salt) {
  await execute('UPDATE admins SET password_hash = ?, salt = ?, updated_at = ? WHERE id = 1',
    [passwordHash, salt, new Date().toISOString()]);
  return getAdmin();
}

let cachedSecret = null;

/** 会话签名密钥：进程内缓存，避免每个请求都读盘 */
export function getSessionSecret() {
  if (cachedSecret) return cachedSecret;
  if (fs.existsSync(config.sessionKeyPath)) {
    cachedSecret = fs.readFileSync(config.sessionKeyPath, 'utf8').trim();
    return cachedSecret;
  }
  fs.mkdirSync(config.dataDir, { recursive: true });
  cachedSecret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(config.sessionKeyPath, cachedSecret, { mode: 0o600 });
  return cachedSecret;
}
