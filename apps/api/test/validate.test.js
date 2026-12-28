import assert from 'node:assert/strict';
import test from 'node:test';

// config.js 会读取 .env / 环境变量，测试里给最小可用的占位值
process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_USER ||= 'test';
process.env.DB_PASSWORD ||= 'test';
process.env.DB_NAME ||= 'test';

const { str, num, bool, arr, oneOf, isoDate, mediaUrl, safeId, escapeHtml, plainObject } = await import(
  '../src/lib/validate.js'
);

test('str 会裁剪空白并校验长度', () => {
  assert.equal(str('  abc  ', 'f', { min: 1, max: 10 }), 'abc');
  assert.throws(() => str('', 'f', { min: 1 }), /至少需要/);
  assert.throws(() => str('abcdef', 'f', { max: 3 }), /不能超过/);
});

test('str 对空值按 allowEmpty 决定是否放行', () => {
  assert.equal(str(undefined, 'f', { min: 0 }), '');
  assert.throws(() => str(null, 'f', { allowEmpty: false }), /不能为空/);
});

test('num 拒绝非数字并支持上下界', () => {
  assert.equal(num('12', 'n', { integer: true }), 12);
  assert.throws(() => num('abc', 'n'), /必须是数字/);
  assert.throws(() => num(11, 'n', { max: 10 }), /必须在/);
  assert.throws(() => num(1.5, 'n', { integer: true }), /必须是整数/);
});

test('bool 接受常见布尔写法', () => {
  assert.equal(bool('true', 'b'), true);
  assert.equal(bool(0, 'b'), false);
  assert.throws(() => bool('yes', 'b'), /必须是布尔值/);
});

test('oneOf / arr / isoDate 边界', () => {
  assert.equal(oneOf('quote', 'f', ['quote', 'other']), 'quote');
  assert.throws(() => oneOf('x', 'f', ['quote']), /只能是/);
  assert.throws(() => arr('x', 'f'), /必须是数组/);
  assert.equal(isoDate('2026-12-25', 'd'), '2026-12-25');
  assert.throws(() => isoDate('2026/12/25', 'd'), /YYYY-MM-DD/);
});

test('mediaUrl 只允许 data URL / https / 站内路径', () => {
  assert.equal(mediaUrl('/uploads/a.png', 'img'), '/uploads/a.png');
  assert.equal(mediaUrl('https://cdn.example.com/a.png', 'img'), 'https://cdn.example.com/a.png');
  assert.equal(mediaUrl('', 'img'), '');
  assert.throws(() => mediaUrl('javascript:alert(1)', 'img'), /必须是图片/);
  assert.throws(() => mediaUrl('http://insecure/a.png', 'img'), /必须是图片/);
});

test('safeId 拒绝路径穿越与特殊字符', () => {
  assert.equal(safeId('MED-abc_1'), 'MED-abc_1');
  assert.throws(() => safeId('../../etc/passwd'), /非法字符/);
});

test('escapeHtml 覆盖五种字符', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});

test('plainObject 拒绝数组与 null', () => {
  assert.deepEqual(plainObject({ a: 1 }), { a: 1 });
  assert.throws(() => plainObject([]), /必须是对象/);
  assert.throws(() => plainObject(null), /必须是对象/);
});
