import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './config.js';
import { getDb, closeDb, ensureMySqlRunning, ping } from './db/connection.js';
import { migrateUp } from './db/migrate.js';
import { seedIfEmpty, seedCatalogAdmin } from './repositories/site.repo.js';
import { createLogger, requestLogger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { jsonBodyParser, sameOriginGuard, securityHeaders, notFoundHandler } from './middleware/http.js';
import { attachSession } from './middleware/auth.js';
import { invalidateSiteCache } from './lib/site-cache.js';
import { handleApi } from './router.js';

const bootLog = createLogger('boot');

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.zip': 'application/zip',
  '.txt': 'text/plain',
  '.csv': 'text/csv'
};

/** 安全解码 URL：畸形百分号编码直接视为非法请求，不能让异常冒泡到进程级 */
function safeDecode(rawUrl) {
  try {
    return { ok: true, path: decodeURIComponent(String(rawUrl || '/').split('?')[0]) };
  } catch {
    return { ok: false, path: '/' };
  }
}

function serveUpload(req, res, urlPath) {
  if (!['GET', 'HEAD'].includes(req.method)) return false;
  if (!urlPath.startsWith('/uploads/')) return false;
  const rel = urlPath.slice('/uploads/'.length);
  const name = path.basename(rel);
  if (name !== rel || !name) return false;
  const file = path.join(config.uploadsDir, name);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'public, max-age=604800',
    'Content-Length': fs.statSync(file).size,
    'X-Content-Type-Options': 'nosniff',
    // 即便上传了 SVG，也禁止其内联脚本在任何上下文执行
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
  });
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(file).pipe(res);
  return true;
}

function runChain(req, res, middlewares) {
  let i = 0;
  const next = err => {
    if (err) return errorHandler(err, req, res, () => {});
    const fn = middlewares[i++];
    if (!fn) return notFoundHandler(req, res, () => {});
    try {
      Promise.resolve(fn(req, res, next)).catch(next);
    } catch (e) {
      next(e);
    }
  };
  next();
}

export function createServer() {
  return http.createServer((req, res) => {
    const decoded = safeDecode(req.url);
    if (!decoded.ok) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ error: { code: 'BAD_REQUEST', message: '请求路径不合法' } }));
    }
    const urlPath = decoded.path;
    const isApiPath = urlPath.startsWith('/api/') || urlPath === '/health' || urlPath === '/ready';

    // 任何写操作成功落库后立即失效官网数据缓存，保证「保存即生效」
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.on('finish', () => {
        if (res.statusCode < 400) invalidateSiteCache();
      });
    }

    const chain = [
      securityHeaders,
      requestLogger,
      jsonBodyParser,
      sameOriginGuard,
      // 只有接口需要会话解析，静态上传文件不查库、不验签
      (r, s, next) => (isApiPath ? attachSession(r, s, next) : next()),
      handleApi,
      (r, s, next) => {
        if (serveUpload(r, s, urlPath)) return;
        next();
      }
    ];

    runChain(req, res, chain);
  });
}

export async function start() {
  if (config.autoLocalMysql) await ensureMySqlRunning();
  await getDb();
  let migrations = 0;
  let seeded = false;
  let catalogSeeded = false;
  if (config.runMigrationsOnBoot) {
    migrations = await migrateUp();
  }
  if (config.seedDemoOnBoot) {
    seeded = await seedIfEmpty();
    catalogSeeded = await seedCatalogAdmin();
  }
  const server = createServer();
  return new Promise(resolve => {
    server.listen(config.port, config.host, () => {
      bootLog.info(
        { port: config.port, host: config.host, migrations, seeded, catalogSeeded, env: config.isProduction ? 'production' : 'development' },
        'server_started'
      );
      resolve(server);
    });
  });
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntry) {
  process.on('uncaughtException', err => {
    bootLog.error({ err: err.message, stack: err.stack }, 'uncaught_exception');
    process.exitCode = 1;
    setTimeout(() => process.exit(1), 100);
  });
  process.on('unhandledRejection', reason => {
    bootLog.error({ err: reason instanceof Error ? reason.message : String(reason) }, 'unhandled_rejection');
  });

  start()
    .then(server => {
      bootLog.info({ port: config.port }, 'api_ready');
      const shutdown = async signal => {
        bootLog.info({ signal }, 'server_shutting_down');
        server.close(async () => {
          await closeDb();
          process.exit(0);
        });
        setTimeout(async () => {
          await closeDb();
          process.exit(0);
        }, 5000).unref();
      };
      process.on('SIGINT', () => shutdown('SIGINT'));
      process.on('SIGTERM', () => shutdown('SIGTERM'));
    })
    .catch(err => {
      bootLog.error({ err: err.message, stack: err.stack }, 'server_failed');
      process.exit(1);
    });
}

export { ping };
