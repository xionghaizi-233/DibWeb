import crypto from 'node:crypto';
import config from '../config.js';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const REDACT_KEYS = new Set(['password', 'passwordHash', 'salt', 'token', 'authorization', 'cookie', 'set-cookie', 'secret']);

function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = '[redacted]';
    } else if (v && typeof v === 'object') {
      out[k] = sanitize(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function createLogger(requestId) {
  const emit = (level, meta, message) => {
    if (LEVELS[level] < LEVELS[config.logLevel]) return;
    const record = {
      ts: new Date().toISOString(),
      level,
      requestId: requestId || '-',
      message,
      ...sanitize(meta || {})
    };
    const line = JSON.stringify(record);
    if (level === 'error') process.stderr.write(line + '\n');
    else process.stdout.write(line + '\n');
  };
  return {
    debug: (meta, msg) => emit('debug', meta, msg),
    info: (meta, msg) => emit('info', meta, msg),
    warn: (meta, msg) => emit('warn', meta, msg),
    error: (meta, msg) => emit('error', meta, msg)
  };
}

export function requestLogger(req, res, next) {
  req.id = crypto.randomUUID().slice(0, 12);
  req.log = createLogger(req.id);
  const started = process.hrtime.bigint();
  res.setHeader('X-Request-Id', req.id);
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    req.log.info({
      method: req.method,
      path: req.url.split('?')[0],
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(2))
    }, 'http_request');
  });
  next();
}
