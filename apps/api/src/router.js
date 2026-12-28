import { api } from './controllers/api.controller.js';
import { requireAuth } from './middleware/auth.js';

const routes = [
  { method: 'GET', path: '/health', handler: api.health },
  { method: 'GET', path: '/ready', handler: api.ready },
  { method: 'GET', path: '/api/auth/status', handler: api.authStatus },
  { method: 'GET', path: '/api/search/suggest', handler: api.searchSuggest },
  { method: 'GET', path: '/api/search', handler: api.searchProducts },
  { method: 'POST', path: '/api/auth/setup', handler: api.authSetup },
  { method: 'POST', path: '/api/auth/login', handler: api.authLogin },
  { method: 'POST', path: '/api/auth/logout', handler: api.authLogout },
  { method: 'POST', path: '/api/auth/password', handler: api.authPassword, auth: true },
  { method: 'GET', path: '/api/site', handler: api.getSite },
  { method: 'PUT', regex: /^\/api\/site\/([A-Za-z]+)$/, keys: ['section'], handler: api.putSiteSection, auth: true },
  { method: 'POST', path: '/api/inquiries', handler: api.createInquiry },
  { method: 'GET', path: '/api/inquiries', handler: api.listInquiries, auth: true },
  { method: 'PATCH', regex: /^\/api\/inquiries\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.patchInquiry, auth: true },
  { method: 'DELETE', regex: /^\/api\/inquiries\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.deleteInquiry, auth: true },
  { method: 'POST', path: '/api/media/upload', handler: api.uploadMedia, auth: true },
  { method: 'DELETE', regex: /^\/api\/media\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.deleteMedia, auth: true },
  { method: 'GET', path: '/api/catalog/template', handler: api.catalogTemplate, auth: true },
  { method: 'GET', path: '/api/catalog/dictionary', handler: api.catalogDictionary, auth: true },
  { method: 'GET', path: '/api/catalog/import-records', handler: api.catalogImportRecords, auth: true },
  { method: 'POST', path: '/api/catalog/import', handler: api.catalogImport, auth: true },
  { method: 'POST', path: '/api/catalog/attachments/upload', handler: api.uploadAttachment, auth: true },
  { method: 'GET', path: '/api/catalog/products', handler: api.catalogProducts, auth: true },
  { method: 'GET', path: '/api/catalog/cas', handler: api.catalogCas, auth: true },
  { method: 'POST', path: '/api/catalog/products', handler: api.catalogProductCreate, auth: true },
  { method: 'GET', regex: /^\/api\/catalog\/products\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.catalogProductDetail, auth: true },
  { method: 'PUT', regex: /^\/api\/catalog\/products\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.catalogProductUpdate, auth: true },
  { method: 'PATCH', regex: /^\/api\/catalog\/products\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.catalogProductPatch, auth: true },
  { method: 'DELETE', regex: /^\/api\/catalog\/products\/([A-Za-z0-9_-]+)$/, keys: ['id'], handler: api.catalogProductDelete, auth: true },
  { method: 'GET', regex: /^\/api\/catalog\/(brands|attachment-types|attachments)$/, keys: ['kind'], handler: api.catalogRecordsList, auth: true },
  { method: 'POST', regex: /^\/api\/catalog\/(brands|attachment-types|attachments)$/, keys: ['kind'], handler: api.catalogRecordsCreate, auth: true },
  { method: 'PUT', regex: /^\/api\/catalog\/(brands|attachment-types|attachments)\/([A-Za-z0-9_-]+)$/, keys: ['kind', 'id'], handler: api.catalogRecordsUpdate, auth: true },
  { method: 'DELETE', regex: /^\/api\/catalog\/(brands|attachment-types|attachments)\/([A-Za-z0-9_-]+)$/, keys: ['kind', 'id'], handler: api.catalogRecordsDelete, auth: true }
];

export function handleApi(req, res, next) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  if (!pathname.startsWith('/api/') && pathname !== '/health' && pathname !== '/ready') return next();

  for (const route of routes) {
    if (route.method !== req.method) continue;
    let params = null;
    if (route.path && route.path === pathname) params = {};
    else if (route.regex) {
      const m = pathname.match(route.regex);
      if (m) {
        params = {};
        route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      }
    }
    if (!params) continue;
    const invoke = () => Promise.resolve(route.handler(req, res, params, Object.fromEntries(url.searchParams))).catch(next);
    if (route.auth) return requireAuth(req, res, err => err ? next(err) : invoke());
    return invoke();
  }
  next();
}
