import config from '../config.js';
import { ValidationError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import { escapeHtml } from '../lib/validate.js';

export function jsonBodyParser(req, _res, next) {
  const type = req.headers['content-type'] || '';
  if (!type.includes('application/json')) {
    req.body = {};
    return next();
  }
  const chunks = [];
  let size = 0;
  let failed = false;
  req.on('data', chunk => {
    if (failed) return;
    size += chunk.length;
    if (size > config.maxBodyBytes) {
      failed = true;
      chunks.length = 0;
      return next(new ValidationError(`请求体超过 ${config.maxBodyBytes} 字节上限`, { limit: config.maxBodyBytes }));
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (failed) return;
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) {
      req.body = {};
      return next();
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return next(new ValidationError('请求体必须是 JSON 对象'));
      }
      req.body = parsed;
      next();
    } catch {
      next(new ValidationError('JSON 格式不正确'));
    }
  });
  req.on('error', next);
}

/** 真实客户端 IP：信任代理时取 X-Forwarded-For 首个地址 */
export function clientIp(req) {
  if (config.trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const first = String(forwarded).split(',')[0].trim();
      if (first) return first;
    }
    const real = req.headers['x-real-ip'];
    if (real) return String(real).trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isSameHost(origin, host) {
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * 跨站写请求防护：允许同 host 与显式白名单（PUBLIC_ORIGIN / ALLOWED_ORIGINS / 开发态三端端口）；
 * 无 Origin 的非浏览器客户端放行，由 SameSite=Strict Cookie 兜底。
 */
export function sameOriginGuard(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  const host = req.headers.host;
  if (isSameHost(origin, host)) return next();
  // 开发态浏览器访问 5173 / 3001，请求经代理转发到 3000，Origin 与 Host 必然不同
  if (config.allowedOrigins.includes(origin)) return next();
  return next(new ForbiddenError('跨站请求已被拒绝'));
}

export function notFoundHandler(_req, _res, next) {
  next(new NotFoundError('接口不存在'));
}

export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  if (config.isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export { escapeHtml };
