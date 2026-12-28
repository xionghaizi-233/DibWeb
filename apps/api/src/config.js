import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const APP_DIR = path.resolve(__dirname, '..');
export const ROOT_DIR = path.resolve(APP_DIR, '..', '..');

/** 依次加载仓库根目录与 apps/api 下的 .env（后者优先覆盖已存在的键） */
function loadDotEnv() {
  for (const envPath of [path.join(ROOT_DIR, '.env'), path.join(APP_DIR, '.env')]) {
    if (!fs.existsSync(envPath)) continue;
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq < 0) continue;
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      // 显式传入的环境变量优先（部署时可用进程环境覆盖 .env）
      if (!(key in process.env)) process.env[key] = val;
    }
  }
}

function intEnv(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`环境变量 ${name} 必须是 ${min}~${max} 之间的整数`);
  }
  return n;
}

function boolEnv(name, fallback = false) {
  const raw = (process.env[name] || '').trim().toLowerCase();
  if (!raw) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw);
}

function requiredEnv(name) {
  const val = (process.env[name] || '').trim();
  if (!val) throw new Error(`缺少必需的环境变量 ${name}，请参考 .env.example 配置 .env`);
  return val;
}

loadDotEnv();

const isProduction = process.env.NODE_ENV === 'production';

const publicOrigin = (process.env.PUBLIC_ORIGIN || '').trim().replace(/\/$/, '');

/**
 * 写请求的来源白名单。
 * 生产环境只认 PUBLIC_ORIGIN；开发态额外放行三个本地端口，
 * 因为浏览器发往 5173 / 3001 的请求会被代理转发到 3000，Origin 与 Host 天然不一致。
 */
const allowedOrigins = [
  publicOrigin,
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(item => item.trim().replace(/\/$/, ''))
    .filter(Boolean),
  ...(isProduction
    ? []
    : [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3001',
        'http://localhost:5173',
        'http://127.0.0.1:5173'
      ])
].filter(Boolean);

const config = {
  isProduction,
  port: intEnv('PORT', 3000, 1, 65535),
  host: process.env.HOST || '127.0.0.1',
  /** 数据目录：默认仓库根目录 data/（上传文件、会话密钥、可选本地 MySQL 数据目录） */
  dataDir: path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data'),
  logLevel: ['debug', 'info', 'warn', 'error'].includes(process.env.LOG_LEVEL) ? process.env.LOG_LEVEL : 'info',
  sessionTtlHours: intEnv('SESSION_TTL_HOURS', 24, 1, 720),
  maxBodyBytes: intEnv('MAX_BODY_BYTES', 262144, 1024, 10485760),
  cookieName: 'dib_admin_session',
  /** 允许的跨站来源白名单（同域部署时留空即可，同 host 自动放行） */
  publicOrigin,
  /** 写请求来源白名单：PUBLIC_ORIGIN + ALLOWED_ORIGINS + （开发态）本地三端端口 */
  allowedOrigins,
  /** 是否信任反向代理透传的 X-Forwarded-For / X-Forwarded-Proto */
  trustProxy: boolEnv('TRUST_PROXY', false),
  /** 生产环境应关闭：本地便携版 MySQL 自动拉起仅用于开发 */
  autoLocalMysql: boolEnv('AUTO_LOCAL_MYSQL', !isProduction),
  /** 启动时自动执行迁移与演示数据播种：生产环境应改为部署脚本显式执行 */
  runMigrationsOnBoot: boolEnv('RUN_MIGRATIONS_ON_BOOT', !isProduction),
  seedDemoOnBoot: boolEnv('SEED_DEMO_ON_BOOT', !isProduction),
  /** 官网数据读取缓存时间（毫秒），写操作会主动失效 */
  siteCacheTtlMs: intEnv('SITE_CACHE_TTL_MS', 3000, 0, 60000),
  db: {
    host: requiredEnv('DB_HOST'),
    port: intEnv('DB_PORT', 3306, 1, 65535),
    user: requiredEnv('DB_USER'),
    password: requiredEnv('DB_PASSWORD'),
    database: requiredEnv('DB_NAME'),
    connectionLimit: intEnv('DB_POOL_LIMIT', 10, 1, 100),
    ssl: boolEnv('DB_SSL', false)
  }
};
config.sessionKeyPath = path.join(config.dataDir, 'session.key');
config.uploadsDir = path.join(config.dataDir, 'uploads');
config.mysqlRuntimeDir = path.join(ROOT_DIR, '.runtime', 'mysql');
config.mysqlConfigFile = path.join(ROOT_DIR, '.runtime', 'my.cnf');
config.mysqlDataDir = path.join(config.dataDir, 'mysql-data');

export default config;
