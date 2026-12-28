import { reactive } from 'vue';
import { getAuthStatus, getSite } from './api.js';

export const store = reactive({
  initialized: false,
  authenticated: false,
  username: '',
  section: 'dashboard',
  site: null,
  inquiries: [],
  toast: null,
  toastError: false,
  dirty: false,
  filterProductId: ''
});

let toastTimer = null;
export function notify(message, isError = false) {
  store.toast = message;
  store.toastError = isError;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { store.toast = null; }, 3200);
}

export async function refreshAuth() {
  const s = await getAuthStatus();
  store.initialized = s.initialized;
  store.authenticated = s.authenticated;
  store.username = s.username || '';
  return s;
}

export async function reloadSite() {
  store.site = await getSite();
  return store.site;
}
