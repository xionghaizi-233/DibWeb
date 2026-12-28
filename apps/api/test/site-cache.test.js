import assert from 'node:assert/strict';
import test from 'node:test';

process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_USER ||= 'test';
process.env.DB_PASSWORD ||= 'test';
process.env.DB_NAME ||= 'test';
process.env.SITE_CACHE_TTL_MS = '60';

const { withSiteCache, invalidateSiteCache } = await import('../src/lib/site-cache.js');

test('TTL 内复用缓存，避免重复查询', async () => {
  invalidateSiteCache();
  let calls = 0;
  const loader = async () => {
    calls++;
    return { value: calls };
  };
  const first = await withSiteCache(loader);
  const second = await withSiteCache(loader);
  assert.equal(first.value, 1);
  assert.equal(second.value, 1);
  assert.equal(calls, 1);
});

test('并发请求只触发一次加载（in-flight 合并）', async () => {
  invalidateSiteCache();
  let calls = 0;
  const loader = async () => {
    calls++;
    await new Promise(r => setTimeout(r, 20));
    return { ok: true };
  };
  const [a, b, c] = await Promise.all([withSiteCache(loader), withSiteCache(loader), withSiteCache(loader)]);
  assert.equal(calls, 1);
  assert.deepEqual(a, b);
  assert.deepEqual(b, c);
});

test('invalidate 后重新加载（后台保存即生效）', async () => {
  invalidateSiteCache();
  let calls = 0;
  const loader = async () => ({ value: ++calls });
  assert.equal((await withSiteCache(loader)).value, 1);
  invalidateSiteCache();
  assert.equal((await withSiteCache(loader)).value, 2);
});

test('过期后自动重新加载', async () => {
  invalidateSiteCache();
  let calls = 0;
  const loader = async () => ({ value: ++calls });
  await withSiteCache(loader);
  await new Promise(r => setTimeout(r, 80));
  assert.equal((await withSiteCache(loader)).value, 2);
});
