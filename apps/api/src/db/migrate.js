import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, execute, query, closeDb, ensureMySqlRunning } from './connection.js';
import { createLogger } from '../lib/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const log = createLogger('migrate');

function parseMigration(content) {
  const upMatch = content.match(/--\s*up\s*\n([\s\S]*?)(?=--\s*down\s*\n|$)/i);
  const downMatch = content.match(/--\s*down\s*\n([\s\S]*)$/i);
  if (!upMatch) throw new Error('迁移文件缺少 -- up 段落');
  return { up: upMatch[1].trim(), down: downMatch ? downMatch[1].trim() : '' };
}

function splitStatements(sql) {
  return sql.split(/;\s*(?:\r?\n|$)/).map(s => s.replace(/^\s*--.*$/gm, '').trim()).filter(Boolean);
}

export function loadMigrations() {
  return fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort()
    .map(name => ({ name, ...parseMigration(fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8')) }));
}

export async function getApplied() {
  await getDb();
  await execute(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name VARCHAR(120) NOT NULL PRIMARY KEY,
    applied_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  const rows = await query('SELECT name FROM schema_migrations ORDER BY name');
  return rows.map(r => r.name);
}

/** MySQL DDL 会隐式提交，故逐条执行；记录表仅在全部语句成功后写入，保证可重入。 */
async function runStatements(sql) {
  for (const stmt of splitStatements(sql)) {
    await execute(stmt);
  }
}

export async function migrateUp() {
  const applied = new Set(await getApplied());
  let count = 0;
  for (const m of loadMigrations()) {
    if (applied.has(m.name)) continue;
    await runStatements(m.up);
    await execute('INSERT INTO schema_migrations(name, applied_at) VALUES (?, ?)', [m.name, new Date().toISOString()]);
    log.info({ migration: m.name }, 'migration_applied');
    count++;
  }
  return count;
}

export async function migrateDown() {
  const applied = await getApplied();
  if (!applied.length) return 0;
  const last = applied[applied.length - 1];
  const migration = loadMigrations().find(m => m.name === last);
  if (!migration || !migration.down) throw new Error(`迁移 ${last} 缺少回滚脚本`);
  await runStatements(migration.down);
  await execute('DELETE FROM schema_migrations WHERE name = ?', [last]);
  log.warn({ migration: last }, 'migration_rolled_back');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const direction = process.argv[2] || 'up';
  try {
    await ensureMySqlRunning();
    const count = direction === 'down' ? await migrateDown() : await migrateUp();
    log.info({ direction, count }, 'migration_done');
  } catch (err) {
    log.error({ err: err.message }, 'migration_failed');
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}
