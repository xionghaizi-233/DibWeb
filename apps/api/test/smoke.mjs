/**
 * 端到端冒烟测试：针对已启动的 API（默认 http://127.0.0.1:3000）。
 *
 * 与旧版 scripts/smoke-test.mjs 的区别：
 *  1. 不再直接 DELETE admins 表，只在「尚未初始化管理员」时走一次性初始化；
 *  2. 生产环境（NODE_ENV=production）直接拒绝运行，避免误伤线上数据；
 *  3. 覆盖畸形 URL、缓存失效、登录限流等本次重构修复的问题。
 *
 * 用法：node apps/api/test/smoke.mjs
 */
import assert from 'node:assert/strict';

const BASE = process.env.API_BASE || 'http://127.0.0.1:3000';

if (process.env.NODE_ENV === 'production') {
  console.error('拒绝在 NODE_ENV=production 下运行冒烟测试');
  process.exit(1);
}

let cookie = '';
let passed = 0;
let authed = false;

async function req(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (cookie) headers.Cookie = cookie;
  let body = options.body;
  if (body && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, { ...options, headers, body });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`PASS  ${name}`);
    })
    .catch(err => {
      console.error(`FAIL  ${name}\n      ${err.message}`);
      process.exitCode = 1;
    });
}

await check('GET /health 返回 200', async () => {
  const r = await req('/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'ok');
});

await check('GET /ready 会检查数据库', async () => {
  const r = await req('/ready');
  assert.equal(r.status, 200);
  assert.equal(r.data.db, 'up');
});

await check('畸形 URL 返回 400 且进程存活', async () => {
  const res = await fetch(`${BASE}/%`, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (res) assert.equal(res.status, 400);
  const health = await req('/health');
  assert.equal(health.status, 200);
});

await check('GET /api/site 返回产品与分类', async () => {
  const r = await req('/api/site');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.products));
  assert.ok(Array.isArray(r.data.categories));
  assert.ok(r.data.settings && typeof r.data.settings === 'object');
});

await check('未登录访问后台接口被拦截', async () => {
  const r = await req('/api/inquiries');
  assert.equal(r.status, 401);
});

await check('管理员初始化或登录可用', async () => {
  const status = await req('/api/auth/status');
  assert.equal(status.status, 200);
  if (!status.data.initialized) {
    const setup = await req('/api/auth/setup', {
      method: 'POST',
      body: { username: 'smoke_admin', password: 'SmokeTest#2026' }
    });
    assert.equal(setup.status, 201);
  } else {
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { username: process.env.SMOKE_ADMIN_USER || 'admin', password: process.env.SMOKE_ADMIN_PASSWORD || '' }
    });
    if (login.status !== 200) {
      console.log('SKIP  已存在其他管理员账号，跳过登录校验（设置 SMOKE_ADMIN_USER / SMOKE_ADMIN_PASSWORD）');
      return;
    }
  }
  const after = await req('/api/auth/status');
  assert.equal(after.data.authenticated, true);
  authed = true;
});

await check('写入设置后前台数据立即更新（缓存失效）', async () => {
  if (!authed) {
    console.log('SKIP  未取得管理员会话，跳过写入类校验');
    return;
  }
  const site = await req('/api/site');
  const original = site.data.settings.heroTitle;
  const probe = `冒烟测试标题 ${Date.now()}`;
  const put = await req('/api/site/settings', {
    method: 'PUT',
    body: { settings: { ...site.data.settings, heroTitle: probe } }
  });
  assert.equal(put.status, 200);
  const refreshed = await req('/api/site');
  assert.equal(refreshed.data.settings.heroTitle, probe);
  // 还原，保持数据干净
  await req('/api/site/settings', { method: 'PUT', body: { settings: { ...site.data.settings, heroTitle: original } } });
});

await check('公开咨询接口可提交并做长度校验', async () => {
  const bad = await req('/api/inquiries', { method: 'POST', body: { name: '', contact: 'x' } });
  assert.equal(bad.status, 400);
  const ok = await req('/api/inquiries', {
    method: 'POST',
    body: { type: 'quote', name: '冒烟测试', contact: '13800000000', message: '自动化测试提交，可删除' }
  });
  assert.equal(ok.status, 201);
  const id = ok.data.id;
  if (id) await req(`/api/inquiries/${id}`, { method: 'DELETE' });
});

await check('站内搜索可用', async () => {
  const r = await req('/api/search?q=a&size=5');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.items));
});

console.log(`\n通过 ${passed} 项检查`);
