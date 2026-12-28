export default defineEventHandler(event => {
  const config = useRuntimeConfig(event);
  const origin = config.public.siteUrl || `${getRequestProtocol(event)}://${getRequestHost(event)}`;

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  setHeader(event, 'Cache-Control', 'public, max-age=86400');
  return `User-agent: *
Allow: /
Disallow: /search

Sitemap: ${origin}/sitemap.xml
`;
});
