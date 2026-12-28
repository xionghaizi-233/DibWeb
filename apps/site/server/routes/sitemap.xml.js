/**
 * /sitemap.xml — 由内容 API 实时生成，保证产品与新闻的新增/下线自动同步到搜索引擎。
 */
const escapeXml = value =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export default defineEventHandler(async event => {
  const config = useRuntimeConfig(event);
  const origin = config.public.siteUrl || `${getRequestProtocol(event)}://${getRequestHost(event)}`;

  let site = { products: [], news: [] };
  try {
    site = await $fetch('/api/site', { baseURL: config.apiInternal });
  } catch {
    // API 暂不可用时仍返回静态页地图，避免整站 sitemap 404
  }

  const staticPaths = ['/', '/products', '/solutions', '/gallery', '/news', '/downloads', '/about', '/contact'];
  const urls = [
    ...staticPaths.map(path => ({ loc: `${origin}${path}`, changefreq: 'weekly', priority: path === '/' ? '1.0' : '0.8' })),
    ...(site.products || []).map(p => ({
      loc: `${origin}/products/${p.slug || p.id}`,
      lastmod: undefined,
      changefreq: 'weekly',
      priority: '0.7'
    })),
    ...(site.news || []).map(n => ({
      loc: `${origin}/news/${n.id}`,
      lastmod: n.date,
      changefreq: 'monthly',
      priority: '0.6'
    }))
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    u =>
      `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`;

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
  setHeader(event, 'Cache-Control', 'public, max-age=3600');
  return body;
});
