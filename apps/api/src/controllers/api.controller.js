import { getAuthStatus, setupAdmin, loginAdmin, changePassword } from '../services/auth.service.js';
import { getPublicSite, updateSiteSection } from '../services/site.service.js';
import { submitInquiry, getInquiries, patchInquiry, removeInquiry } from '../services/inquiry.service.js';
import { uploadMedia, removeMedia, uploadAttachment } from '../services/media.service.js';
import { buildTemplateWorkbook, importCatalog, getDictSummary } from '../services/catalog-import.service.js';
import { getProductsPage, getProductDetail, addProduct, editProduct, deleteProduct, distinctCas } from '../services/catalog.service.js';
import { listRecords, createRecord, updateRecord, deleteRecord } from '../services/catalog-records.service.js';
import { suggestProducts, searchProducts } from '../services/search.service.js';
import { query, ping } from '../db/connection.js';
import { clientIp } from '../middleware/http.js';
import { clearSessionCookie, setSessionCookie } from '../middleware/auth.js';

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

export const api = {
  health: (_req, res) => send(res, 200, { status: 'ok', service: 'dib-bio-api', time: new Date().toISOString() }),
  ready: async (_req, res) => {
    try {
      await ping();
      send(res, 200, { status: 'ready', db: 'up' });
    } catch (err) {
      send(res, 503, { status: 'unavailable', db: 'down', message: err.message });
    }
  },

  authStatus: async (req, res) => send(res, 200, await getAuthStatus(req.authenticated)),
  searchSuggest: async (_req, res, _params, query) => send(res, 200, await suggestProducts(query)),
  searchProducts: async (_req, res, _params, query) => send(res, 200, await searchProducts(query)),

  authSetup: async (req, res) => {
    const result = await setupAdmin(req.body);
    setSessionCookie(res, result.token);
    send(res, 201, { ok: true, username: result.username });
  },

  authLogin: async (req, res) => {
    const result = await loginAdmin(req.body, clientIp(req));
    setSessionCookie(res, result.token);
    send(res, 200, { ok: true, username: result.username });
  },

  authLogout: (_req, res) => {
    clearSessionCookie(res);
    send(res, 200, { ok: true });
  },

  authPassword: async (req, res) => {
    const result = await changePassword(req.body);
    clearSessionCookie(res);
    send(res, 200, result);
  },

  getSite: async (_req, res) => send(res, 200, await getPublicSite()),
  putSiteSection: async (req, res, params) => send(res, 200, await updateSiteSection(params.section, req.body)),

  createInquiry: async (req, res) => {
    const created = await submitInquiry(req.body, clientIp(req));
    send(res, 201, { ok: true, id: created.id, createdAt: created.createdAt });
  },
  listInquiries: async (req, res, _params, query) => send(res, 200, { items: await getInquiries(query) }),
  patchInquiry: async (req, res, params) => send(res, 200, await patchInquiry(params.id, req.body)),
  deleteInquiry: async (req, res, params) => send(res, 200, await removeInquiry(params.id)),

  uploadMedia: async (req, res) => send(res, 201, await uploadMedia(req.body)),
  deleteMedia: async (req, res, params) => send(res, 200, await removeMedia(params.id)),

  catalogTemplate: async (_req, res) => {
    const buf = await buildTemplateWorkbook();
    res.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="dib-product-import-template.xlsx"',
      'Content-Length': buf.length,
      'Cache-Control': 'no-store'
    });
    res.end(Buffer.from(buf));
  },
  catalogDictionary: (_req, res) => send(res, 200, getDictSummary()),
  catalogImport: async (req, res) => send(res, 200, await importCatalog(req.body)),
  catalogProducts: async (_req, res, _params, query) => send(res, 200, await getProductsPage(query)),
  catalogCas: async (_req, res) => send(res, 200, { items: await distinctCas() }),
  catalogProductDetail: async (req, res, params) => send(res, 200, await getProductDetail(params.id)),
  catalogProductCreate: async (req, res) => send(res, 201, await addProduct(req.body)),
  catalogProductUpdate: async (req, res, params) => send(res, 200, await editProduct(params.id, req.body, false)),
  catalogProductPatch: async (req, res, params) => send(res, 200, await editProduct(params.id, req.body, true)),
  catalogProductDelete: async (req, res, params) => send(res, 200, await deleteProduct(params.id)),
  catalogRecordsList: async (req, res, params) => send(res, 200, await listRecords(params.kind)),
  catalogRecordsCreate: async (req, res, params) => send(res, 201, await createRecord(params.kind, req.body)),
  catalogRecordsUpdate: async (req, res, params) => send(res, 200, await updateRecord(params.kind, params.id, req.body)),
  catalogRecordsDelete: async (req, res, params) => send(res, 200, await deleteRecord(params.kind, params.id)),
  catalogImportRecords: async (_req, res) => send(res, 200, {
    items: (await query('SELECT * FROM import_records ORDER BY created_at DESC, id LIMIT 100'))
      .map(r => ({ ...r, errors: (() => { try { return JSON.parse(r.errors || '[]'); } catch { return []; } })() }))
  }),
  uploadAttachment: async (req, res) => send(res, 201, await uploadAttachment(req.body))
};
