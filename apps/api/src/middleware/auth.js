import crypto from 'node:crypto';
import config from '../config.js';
import { getAdmin, getSessionSecret } from '../repositories/admin.repo.js';
import { UnauthorizedError } from '../lib/errors.js';

function sign(data) {
  return crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
}

export function createSessionToken(username) {
  const payload = {
    uid: 1,
    u: username,
    exp: Math.floor(Date.now() / 1000) + config.sessionTtlHours * 3600,
    nonce: crypto.randomBytes(8).toString('hex')
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

export async function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = sign(parts[0]);
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (payload.uid !== 1 || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    const admin = await getAdmin();
    if (!admin || admin.username !== payload.u) return null;
    return { username: admin.username };
  } catch {
    return null;
  }
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function setSessionCookie(res, token) {
  const parts = [
    `${config.cookieName}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${config.sessionTtlHours * 3600}`
  ];
  if (config.isProduction) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${config.cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

export async function attachSession(req, _res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    req.session = await verifySessionToken(cookies[config.cookieName]);
    req.authenticated = Boolean(req.session);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req, _res, next) {
  if (!req.authenticated) return next(new UnauthorizedError());
  next();
}
