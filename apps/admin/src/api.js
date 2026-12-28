/** 统一请求封装：同源凭据、4xx 不重试、5xx 指数退避最多 3 次、断网给出可读提示 */
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const withBase = path => (API_BASE ? API_BASE + path : path);

export async function api(path, options = {}) {
  // 同域部署用 same-origin；API 独立域名时需要用 include 才能带上会话 Cookie
  const init = { credentials: API_BASE ? 'include' : 'same-origin', ...options };
  if (init.body && typeof init.body !== 'string') {
    init.headers = { 'Content-Type': 'application/json', ...(init.headers || {}) };
    init.body = JSON.stringify(init.body);
  }
  const retryable = ['GET', 'HEAD', 'PUT', 'DELETE'].includes((init.method || 'GET').toUpperCase());
  const maxAttempts = retryable ? 4 : 1;
  let res;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      res = await fetch(withBase(path), init);
    } catch {
      throw new Error('网络连接失败，请检查服务是否在线后重试');
    }
    if (res.status < 500 || attempt === maxAttempts - 1) break;
    await new Promise(r => setTimeout(r, 200 * Math.pow(2, attempt)));
  }
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) {
    const msg = data && data.error && data.error.message ? data.error.message : `请求失败（${res.status}）`;
    throw new Error(msg);
  }
  return data;
}

export const getAuthStatus = () => api('/api/auth/status');
export const setupAdmin = body => api('/api/auth/setup', { method: 'POST', body });
export const loginAdmin = body => api('/api/auth/login', { method: 'POST', body });
export const logoutAdmin = () => api('/api/auth/logout', { method: 'POST' });
export const changePassword = body => api('/api/auth/password', { method: 'POST', body });
export const getSite = () => api('/api/site');
export const putSection = (section, value) => api(`/api/site/${section}`, { method: 'PUT', body: { [section]: value } });
export const getInquiries = () => api('/api/inquiries');
export const patchInquiry = (id, body) => api(`/api/inquiries/${id}`, { method: 'PATCH', body });
export const deleteInquiry = id => api(`/api/inquiries/${id}`, { method: 'DELETE' });
export const uploadMedia = body => api('/api/media/upload', { method: 'POST', body });
export const deleteMedia = id => api(`/api/media/${id}`, { method: 'DELETE' });
export const uploadAttachment = body => api('/api/catalog/attachments/upload', { method: 'POST', body });
export const getCatalogDictionary = () => api('/api/catalog/dictionary');
export const getImportRecords = () => api('/api/catalog/import-records');
export const importCatalog = body => api('/api/catalog/import', { method: 'POST', body });
export const listCatalogProducts = params => api('/api/catalog/products?' + new URLSearchParams(params).toString());
export const getCatalogProduct = id => api(`/api/catalog/products/${encodeURIComponent(id)}`);
export const createCatalogProduct = body => api('/api/catalog/products', { method: 'POST', body });
export const updateCatalogProduct = (id, body, partial = false) =>
  api(`/api/catalog/products/${encodeURIComponent(id)}`, { method: partial ? 'PATCH' : 'PUT', body });
export const deleteCatalogProduct = id => api(`/api/catalog/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const getCasOptions = () => api('/api/catalog/cas');
export const listCatalogRecords = kind => api(`/api/catalog/${kind}`);
export const createCatalogRecord = (kind, body) => api(`/api/catalog/${kind}`, { method: 'POST', body });
export const updateCatalogRecord = (kind, id, body) => api(`/api/catalog/${kind}/${encodeURIComponent(id)}`, { method: 'PUT', body });
export const deleteCatalogRecord = (kind, id) => api(`/api/catalog/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE' });

export async function downloadCatalogTemplate() {
  const res = await fetch('/api/catalog/template', { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`模板下载失败（${res.status}）`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dib-product-import-template.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
