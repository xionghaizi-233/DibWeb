import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import mysql from 'mysql2/promise';
import config, { ROOT_DIR } from '../config.js';

let pool = null;
const ASCII_JUNCTION = 'C:/Users/Public/dib-bio-mysql';

export function getDb() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    waitForConnections: true,
    connectionLimit: config.db.connectionLimit,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'Z',
    dateStrings: true,
    allowPublicKeyRetrieval: ['127.0.0.1', 'localhost'].includes(config.db.host),
    decimalNumbers: true,
    supportBigNumbers: false,
    multipleStatements: false,
    ...(config.db.ssl ? { ssl: { rejectUnauthorized: true } } : {})
  });
  return pool;
}

export async function ping() {
  const conn = await getDb().getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

export async function query(sql, params = []) {
  const [rows] = await getDb().query(sql, params);
  return Array.isArray(rows) ? rows : [];
}

export async function execute(sql, params = []) {
  const [result] = await getDb().execute(sql, params);
  return result;
}

export async function transaction(fn) {
  const conn = await getDb().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch { /* 连接可能已断开 */ }
    throw err;
  } finally {
    conn.release();
  }
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export function rowsToPlain(rows) {
  return (rows || []).map(r => ({ ...r }));
}

/**
 * 若使用项目内置便携版 MySQL 且未启动，则自动拉起。
 * 通过纯 ASCII 目录联接访问含中文的工作区路径，规避 MySQL 选项文件的编码限制。
 */
export async function ensureMySqlRunning() {
  const localPort = config.db.port === 3307 && ['127.0.0.1', 'localhost'].includes(config.db.host);
  if (!localPort) return false;
  try {
    if (await ping()) return true;
  } catch { /* 未启动，继续尝试拉起 */ }

  const localExe = path.join(config.mysqlRuntimeDir, 'bin', 'mysqld.exe');
  if (!fs.existsSync(localExe) || !fs.existsSync(config.mysqlConfigFile)) return false;

  if (!fs.existsSync(ASCII_JUNCTION)) {
    try { fs.symlinkSync(ROOT_DIR, ASCII_JUNCTION, 'junction'); }
    catch { return false; }
  }
  const mysqld = 'C:/Users/Public/dib-bio-mysql/.runtime/mysql/bin/mysqld.exe';
  const cnf = 'C:/Users/Public/dib-bio-mysql/.runtime/my.cnf';
  try {
    const child = spawn(mysqld, [`--defaults-file=${cnf}`, '--console'], {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    });
    child.stdout?.resume();
    child.stderr?.resume();
    child.unref();
  } catch { return false; }

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 250));
    try {
      if (await ping()) return true;
    } catch { /* 继续等待 */ }
  }
  return false;
}
