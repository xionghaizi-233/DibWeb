/**
 * 站点数据访问层。
 *
 * - 服务端渲染：走 runtimeConfig.apiInternal（内网回环），避免绕回公网；
 * - 浏览器端：走 runtimeConfig.public.apiBase（同域部署时为空 → 相对路径）。
 */
const EMPTY_SITE = {
  settings: {},
  stats: [],
  products: [],
  advantages: [],
  processSteps: [],
  qcSeries: {},
  ringMetrics: [],
  certifications: [],
  news: [],
  categories: [],
  documents: [],
  solutions: [],
  gallery: [],
  brands: [],
  attachmentTypes: [],
  productAttachments: []
};

export function useApiFetch() {
  const config = useRuntimeConfig();
  const base = import.meta.server ? config.apiInternal : config.public.apiBase || '';
  return (path, options = {}) => $fetch(path, { ...(base ? { baseURL: base } : {}), ...options });
}

/** 全站聚合数据：一次请求拿到设置、产品、分类、新闻、方案、图库等 */
export function useSiteData() {
  const apiFetch = useApiFetch();
  return useAsyncData('dib-site', () => apiFetch('/api/site'), {
    default: () => EMPTY_SITE,
    // 首屏水合直接复用 SSR 结果，避免重复请求；
    // 之后每次站内跳转都重新取数，保证后台保存后切换页面/刷新就能看到新内容
    getCachedData: (key, nuxtApp) => (nuxtApp.isHydrating ? nuxtApp.payload.data[key] : undefined)
  });
}

/** 站点设置中的图片地址：API 独立域名时需要补上前缀 */
export function useMediaUrl() {
  const config = useRuntimeConfig();
  const base = (config.public.apiBase || '').replace(/\/$/, '');
  return path => {
    if (!path) return '';
    if (/^(https?:|data:)/.test(path)) return path;
    return base + path;
  };
}

export function buildCategoryTree(categories) {
  const byId = new Map(
    (categories || []).map(c => [c.id, { key: c.id, id: c.id, name: c.name, slug: c.slug, children: [] }])
  );
  const roots = [];
  for (const c of categories || []) {
    const node = byId.get(c.id);
    if (c.parent_id && byId.has(c.parent_id)) byId.get(c.parent_id).children.push(node);
    else roots.push(node);
  }
  return roots;
}

export { EMPTY_SITE };
