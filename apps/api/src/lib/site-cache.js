import config from '../config.js';

/**
 * 官网聚合数据的进程内缓存。
 * getSite() 会串行查询近 20 张表，而官网每个页面都要用它；
 * 缓存 2~3 秒即可把并发压力从「每请求一次全量查询」降到「每 TTL 一次」，
 * 同时后台保存后立刻失效，不会出现内容长时间不更新的问题。
 */
let cached = null;
let inflight = null;

export function invalidateSiteCache() {
  cached = null;
  inflight = null;
}

export async function withSiteCache(loader) {
  const ttl = config.siteCacheTtlMs;
  if (!ttl) return loader();
  if (cached && cached.expires > Date.now()) return cached.data;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const data = await loader();
      cached = { data, expires: Date.now() + ttl };
      return data;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}
