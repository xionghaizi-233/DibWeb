# DIB 帝博生物官网与后台 · REST API 接口文档

> 版本：`dib-bio-cms@3.0.0` · 最后更新：2026-12-25 · 配套文档：[TECHNICAL.md](./TECHNICAL.md) · [DESIGN.md](./DESIGN.md) · [DEPLOYMENT.md](./DEPLOYMENT.md) · [ROADMAP.md](./ROADMAP.md)

---

## 1. 通用约定

| 项目 | 说明 |
| --- | --- |
| Base URL | `http://127.0.0.1:3000`（按 `.env` 的 `HOST` / `PORT` 变化） |
| 数据格式 | 请求与响应均为 `application/json; charset=utf-8`；请求体必须是 JSON 对象 |
| 请求体上限 | `MAX_BODY_BYTES`，默认 262144 字节（256 KB） |
| 认证方式 | 登录后服务端下发 `Set-Cookie: dib_admin_session=...; HttpOnly; SameSite=Strict`；后续请求自动携带 Cookie |
| 请求追踪 | 每个响应带 `X-Request-Id`（12 位 UUID 片段），与服务端 JSON 日志 `requestId` 对应 |
| 缓存控制 | 所有 API 响应 `Cache-Control: no-store` |
| 同源保护 | 带 `Origin` 头的非 GET/HEAD/OPTIONS 请求，`Origin` 必须与 `Host` 一致，否则 403 |
| 时间格式 | ISO 8601 UTC 字符串，如 `2026-12-24T00:39:23.029Z`；新闻日期为 `YYYY-MM-DD` |

### 错误响应统一格式

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "称呼 不能为空"
  }
}
```

| HTTP 状态码 | `code` | 含义 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | 请求体非 JSON 对象、JSON 语法错误、字段校验失败、请求体过大 |
| 401 | `UNAUTHORIZED` | 未登录或会话失效，访问需鉴权接口 |
| 403 | `FORBIDDEN` | 跨站写请求被拒绝 |
| 404 | `NOT_FOUND` | 接口/页面不存在、未知 `section`、咨询记录不存在 |
| 409 | `CONFLICT` | 管理员已初始化，重复调用初始化接口 |
| 429 | `TOO_MANY_REQUESTS` | 登录或咨询提交触发频率限制 |
| 500 | `INTERNAL_ERROR` | 服务端未预期异常（详情仅记录日志，不对外暴露） |

### 鉴权与限流一览

| 分类 | 接口 |
| --- | --- |
| 公开 | `GET /health`、`GET /ready`、`GET /api/auth/status`、`POST /api/auth/setup`、`POST /api/auth/login`、`POST /api/auth/logout`、`GET /api/site`、`POST /api/inquiries` |
| 需管理员登录 | `POST /api/auth/password`、`PUT /api/site/:section`、`GET /api/inquiries`、`PATCH /api/inquiries/:id`、`DELETE /api/inquiries/:id` |
| 登录限流 | 按客户端 IP，10 分钟内最多 8 次失败/尝试，超限返回 429 |
| 咨询限流 | 按客户端 IP，10 分钟内最多 10 次提交，超限返回 429 |

---

## 2. 健康检查

### `GET /health`

存活探针，不依赖数据库。

**响应 200**
```json
{ "status": "ok", "service": "dib-bio-cms", "time": "2026-12-24T00:39:23.029Z" }
```

### `GET /ready`

就绪探针（服务已成功连接 MySQL 并完成迁移后才开始监听）。

**响应 200**
```json
{ "status": "ready" }
```

---

## 3. 管理员认证

### `GET /api/auth/status`

查询管理员是否已初始化及当前登录状态。公开接口。

**响应 200**
```json
{
  "initialized": true,
  "authenticated": false,
  "username": ""
}
```
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `initialized` | boolean | `admins` 表是否已有管理员 |
| `authenticated` | boolean | 当前 Cookie 是否有效 |
| `username` | string | 已认证时返回管理员用户名，否则空字符串 |

### `POST /api/auth/setup`

首次初始化管理员账号，成功后自动登录并下发会话 Cookie。仅当管理员未初始化时可用。

**请求体**
| 字段 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `username` | string | 是 | 3–32 字符，仅允许字母、数字、下划线、点、短横线（`^[A-Za-z0-9_.-]+$`） |
| `password` | string | 是 | 8–128 字符 |

```json
{ "username": "admin", "password": "StrongPass#2026" }
```

**响应 201** + `Set-Cookie`
```json
{ "ok": true, "username": "admin" }
```

**错误**：400 参数不合规；409 管理员已初始化。

### `POST /api/auth/login`

管理员登录，成功后下发会话 Cookie。

**请求体**
| 字段 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `username` | string | 是 | 1–32 字符 |
| `password` | string | 是 | 1–128 字符 |

```json
{ "username": "admin", "password": "StrongPass#2026" }
```

**响应 200** + `Set-Cookie`
```json
{ "ok": true, "username": "admin" }
```

**错误**：400 参数不合规；401 用户名或密码不正确；429 尝试次数过多（10 分钟后再试）。

### `POST /api/auth/logout`

退出登录，清除会话 Cookie（`Max-Age=0`）。无需请求体。

**响应 200**
```json
{ "ok": true }
```

### `POST /api/auth/password` 🔒

修改管理员密码，成功后清除当前会话 Cookie，需重新登录。

**请求体**
| 字段 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `currentPassword` | string | 是 | 1–128 字符 |
| `newPassword` | string | 是 | 8–128 字符 |

```json
{ "currentPassword": "OldPass#2026", "newPassword": "NewPass#2026" }
```

**响应 200**
```json
{ "ok": true }
```

**错误**：401 未登录或当前密码不正确；400 新密码长度不足。

---

## 4. 站点内容

### `GET /api/site`

获取全部官网内容（公开接口，供后台编辑与第三方集成读取）。

**响应 200**
```json
{
  "settings": { "brandName": "帝博生物", "heroTitle": "...", "...": "..." },
  "stats": [ { "eyebrow": "01", "value": 1000, "decimals": 0, "suffix": "+", "label": "在售产品 SKU" } ],
  "products": [ { "id": "CM-101", "slug": "dmem-high-glucose", "icon": "i-flask", "title": "DMEM 高糖培养基", "art": "flask", "l1": "lab-reagent", "l2": "cell-culture", "l3": "medium", "sub": "培养基", "summary": "...", "specs": [["规格", "500 mL"]], "views": ["flask", "bottle"], "price": 68, "unit": "500 mL", "path": ["实验试剂", "细胞培养试剂", "培养基"], "carouselSummary": "...", "description": "...", "tags": ["..."], "active": true } ],
  "advantages": [ { "title": "...", "description": "..." } ],
  "processSteps": [ { "icon": "i-consult", "stepLabel": "STEP 01", "title": "...", "description": "..." } ],
  "qcSeries": { "7": [ { "label": "周一", "v": 99.62 } ], "30": [], "90": [] },
  "ringMetrics": [ { "percent": 99.8, "title": "...", "description": "..." } ],
  "certifications": [ { "icon": "i-shield", "title": "...", "description": "..." } ],
  "news": [ { "id": "news-...", "category": "company", "date": "2026-12-01", "title": "...", "summary": "...", "detail": "...", "published": true } ],
  "categories": [ { "id": "lab-reagent", "parent_id": null, "name": "实验试剂", "level": 1, "slug": "lab-reagent", "sort_order": 0 } ],
  "documents": [ { "id": "DOC-001", "name": "细胞培养基系列 · 产品说明书", "code": "DOC-CM-001", "type": "manual", "date": "2026.10.12", "cats": ["lab-reagent"] } ],
  "solutions": [ { "cat": "血清应用", "title": "...", "brief": "...", "detail": "...", "date": "2026.10.18" } ],
  "gallery": [ { "title": "细胞培养瓶", "cat": "culture", "art": "flask", "ratio": "4/5", "description": "...", "desc": "..." } ],
  "media": [ { "id": "MED-...", "created_at": "...", "filename": "...", "url": "/uploads/MED-....png", "mime": "image/png", "size": 12345, "alt": "", "group_name": "general" } ],
  "brands": [ { "id": "BR-001", "name": "一科生物(YIKE)", "enName": "YIKE", "code": "B001", "logo": "", "sort_order": 24, "enabled": true, "certified": true, "shippingRule": "全国包邮", "description": "", "createdAt": "..." } ],
  "attachmentTypes": [ { "id": "ATT-MANUAL", "name": "说明书", "code": "MANUAL", "description": "产品说明书", "sort_order": 0, "enabled": true } ],
  "productAttachments": [ { "id": "ATTF-...", "productId": "CM-101", "typeCode": "QC", "name": "质检报告", "filename": "qc.pdf", "url": "/uploads/ATT-FILE-....pdf", "mime": "application/pdf", "size": 12345, "enabled": true, "sort_order": 0, "createdAt": "..." } ],
  "importRecords": [ { "id": "IMP-...", "filename": "catalog.xlsx", "sheet_name": "商品导入模板", "total_rows": 100, "success_rows": 98, "failed_rows": 2, "status": "partial", "errors": [], "created_at": "..." } ],
  "categoryDictionary": [ { "id": "EX-L1-01", "parent_id": null, "name": "生物试剂", "level": 1, "code": "L1-1", "description": "", "sort_order": 0 } ]
}
```

> `products` 自 3.1 起新增 Excel 对应字段：`skuCode`（规格编码）、`catalogNo`（货号/目录号）、`englishName`、`brandId`、`salesUnit`、`spec`、`listPrice`、`priceText`、`casNo`、`stock`、`leadTime`、`shippingRule`、`recommended`、`promo`、`imageUrl`。`categories` 新增 `code`、`description`、`enabled`。

### `PUT /api/site/:section` 🔒

按模块整体替换官网内容。事务内先删除旧记录再批量插入新记录，成功后刷新官网即生效。

- 路径参数 `section`：仅允许下表的 17 个值，其他返回 404。
- 请求体支持两种写法：直接传模块值，或包一层同名键（例如 `{ "products": [...] }`）。`settings` 传对象，`qcSeries` 传以 `"7" / "30" / "90"` 为键的对象，其余 15 个模块传数组。

**响应 200**
```json
{
  "section": "products",
  "updatedAt": "2026-12-24T00:39:23.029Z",
  "value": [ "...原样返回校验后的模块值..." ]
}
```

#### 模块清单与字段约束

**公共枚举**
- `icon`（11 个白名单）：`i-flask`、`i-serum`、`i-reagent`、`i-consumable`、`i-shield`、`i-check`、`i-consult`、`i-truck`、`i-support`、`i-phone`、`i-arrow`
- `news.category`：`product`（产品上新）、`knowledge`（行业知识）、`company`（公司动态）
- `id`：1–64 字符，仅允许字母、数字、下划线、短横线；同一模块内不可重复

| section | 类型 | 数量 | 字段约束 |
| --- | --- | --- | --- |
| `settings` | object | 单条（合并更新） | 见下方「settings 字段表」 |
| `stats` | array | 1–8 | `eyebrow` ≤10；`value` 0–10000000；`decimals` 整数 0–2；`suffix` ≤8；`label` 1–60 |
| `products` | array | 1–30000 | `id` 必填且唯一；`slug` 小写字母/数字/短横线且唯一；`icon` 白名单；`art` ≤40；`title` 1–120；`l1/l2/l3` ≤64；`sub` ≤80；`summary` ≤500；`carouselSummary` ≤200；`description` ≤2000；`specs` 二维数组 `[[键,值]]` ≤30 项；`views` 字符串数组 ≤12 项；`price` 0–100000000；`unit` ≤40；`tags` ≤20 项；`active` 布尔；Excel 扩展字段：`skuCode` ≤80、`catalogNo` ≤80、`englishName` ≤255、`brandId` ≤64、`salesUnit` ≤40、`spec` ≤120、`listPrice` 数值或 null、`priceText` ≤80、`casNo` ≤40、`stock` 整数、`leadTime` ≤40、`shippingRule` ≤40、`recommended` / `promo` 布尔、`imageUrl` 图片 URL |
| `advantages` | array | 1–12 | `title` 1–80；`description` ≤400 |
| `processSteps` | array | 1–8 | `icon` 白名单；`stepLabel` 1–30；`title` 1–60；`description` ≤400 |
| `qcSeries` | object | 每个区间 2–30 点 | 键固定 `"7"`、`"30"`、`"90"`，值为 `{ label: 1–40, v: 0–100 }` 数组（至少 2 点） |
| `ringMetrics` | array | 1–8 | `percent` 0–100；`title` 1–80；`description` ≤200 |
| `certifications` | array | 1–30 | `icon` 白名单；`title` 1–80；`description` ≤400 |
| `news` | array | 0–100 | `id` 必填；`category` 枚举；`date` `YYYY-MM-DD`；`title` 1–200；`summary` ≤1000；`detail` ≤10000；`published` 布尔（默认 true） |
| `categories` | array | 1–600 | 自关联分类树：`id` 唯一；`parent_id` 为 null 或已存在的分类 ID；`level` 整数 1–4（一级必须无父级）；`name` 1–120；`slug` ≤80；`code` ≤60；`description` ≤300；`enabled` 布尔；`sort_order` 整数 ≥0 |
| `documents` | array | 0–200 | `id` 唯一；`name` 1–200；`code` ≤60；`type` ∈ `manual / guide / compliance`；`date` ≤10；`cats` 适用一级分类 ID 数组（空 = 全站通用） |
| `solutions` | array | 0–100 | `cat` ≤80；`title` 1–200；`brief` ≤500；`detail` ≤10000；`date` ≤10 |
| `gallery` | array | 0–500 | `title` 1–160；`cat` ≤64；`art` ≤40；`ratio` ≤16；`description` ≤500 |
| `media` | array | 0–500 | 整表替换；`id` 唯一；`filename` 1–200；`url` 图片 URL；`mime` ≤80；`size` 整数；`alt` ≤200；`group_name` ≤80；`sort_order` 整数 ≥0（推荐使用上传接口而非整表替换） |
| `brands` | array | 0–500 | `id` 唯一；`name` 1–120；`enName` ≤120；`code` ≤60；`logo` 图片 URL；`sort_order` 整数；`enabled` / `certified` 布尔；`shippingRule` ∈ `全国包邮 / 运费 / ""`；`description` ≤500 |
| `attachmentTypes` | array | 0–100 | `id` 唯一；`code` 唯一（大写字母/数字/下划线/短横线，默认 `MANUAL / CERT / QC / MSDS / IMAGE`）；`name` 1–120；`description` ≤300；`sort_order` 整数；`enabled` 布尔 |
| `productAttachments` | array | 0–2000 | `id` 唯一；`productId` 对应产品 ID；`typeCode` 对应附件类型编码；`name` 1–200；`filename` ≤200；`url` 站内 `/uploads/` 或 `https://` 路径；`mime` ≤80；`size` ≤104857600；`enabled` 布尔；`sort_order` 整数 |

**settings 字段表**（未提交的键保持原值）

| 字段 | 最大长度 | 说明 |
| --- | --- | --- |
| `brandName` | 40 | 品牌简称 |
| `companyName` | 120 | 公司全称 |
| `logo` | 2000000 | 图片 data URL（`data:image/(png\|jpeg\|jpg\|webp\|svg+xml);base64,...`）、`https://` 链接或 `/uploads/...` 站内路径 |
| `phoneDisplay` | 40 | 页面展示电话 |
| `phoneHref` | 60 | 必须是 `tel:` 电话链接（`^tel:[+0-9\s-]{5,25}$`）或空 |
| `email` / `supportEmail` | 120 | 业务邮箱 / 技术支持邮箱 |
| `address` | 200 | 公司地址 |
| `icp` | 80 | ICP 备案号文案 |
| `icpUrl` | 300 | 必须是 `https://` 链接或空 |
| `heroEyebrow` | 120 | 首屏眉标 |
| `heroTitle` | 200 | 首屏主标题 |
| `heroSubtitle` | 400 | 首屏副标题 |
| `heroTypedDefault` | 200 | 打字机默认文案 |
| `typedStrings` | ≤12 项，每项 ≤120 | 打字机轮播标语数组，至少 1 项 |
| `ctaTitle` / `ctaSubtitle` | 160 / 300 | 咨询区标题与副标题 |
| `catalogToast` / `afterSalesToast` / `shippingToast` / `downloadToast` | 300 | 点击提示文案 |
| `copyright` | 160 | 页脚版权文案 |

**请求示例**

```bash
curl -X PUT http://127.0.0.1:3000/api/site/stats \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "stats": [
      { "eyebrow": "01", "value": 1200, "decimals": 0, "suffix": "+", "label": "在售产品 SKU" },
      { "eyebrow": "02", "value": 300, "decimals": 0, "suffix": "+", "label": "服务科研机构" }
    ]
  }'
```

**错误**：400 校验失败（如数量越界、图标不在白名单、ID 重复、Logo 格式非法）；401 未登录；404 未知 section。

---

## 5. 媒体库

### `POST /api/media/upload` 🔒

上传图片（JSON base64），落盘到 `data/uploads/<MED-xxx>.<ext>` 并在 `media` 表登记元数据；**数据库仅保存 URL，不存图片二进制**。

**请求体**
```json
{
  "dataUrl": "data:image/png;base64,iVBORw0KGgo...",
  "filename": "product.png",
  "alt": "产品实拍图",
  "group_name": "products"
}
```

| 字段 | 约束 |
| --- | --- |
| `dataUrl` | 仅 `image/png`、`image/jpeg`、`image/webp`、`image/gif`、`image/svg+xml` 的 base64 data URL；解码后 1 B – 5 MB；SVG 禁止 `<script>` / `onload=` / `onerror=` |
| `filename` | ≤200 字符，可选 |
| `alt` / `group_name` | ≤200 / ≤80 字符，可选 |

**响应 201**
```json
{
  "id": "MED-a1b2c3d4e5f6",
  "created_at": "2026-12-25T01:45:00.000Z",
  "filename": "product.png",
  "url": "/uploads/MED-a1b2c3d4e5f6.png",
  "mime": "image/png",
  "size": 12345,
  "alt": "产品实拍图",
  "group_name": "products",
  "sort_order": 0
}
```

### `DELETE /api/media/:id` 🔒

删除 `media` 记录并同步删除 `data/uploads/` 下的文件。响应 200 `{ "ok": true, "id": "MED-..." }`。

---

### 官网搜索接口（公开）

#### `GET /api/search/suggest?q=`

实时联想提示。`q` 为空时返回 `{ items: [], hot: [...] }`（热门词从已上架产品的 `sub` 动态去重）；非空时按标题/英文名/货号/规格编码/CAS/编号/摘要/分类模糊匹配，返回最多 8 条 `{ id, slug, title, catalogNo, skuCode, casNo, price, priceText, unit, path, kind }`。前端不写死提示数据。

#### `GET /api/search?q=&page=1&size=12`

站内搜索结果分页查询，返回 `{ items, total, page, size, pages, q }`，仅检索 `active = 1` 的产品，标题前缀与货号精确匹配优先排序。

### 产品目录导入与附件接口（3.1 新增）

#### `GET /api/catalog/template` 🔒

下载标准 Excel 导入模板（`dib-product-import-template.xlsx`）。含 3 个工作表：`商品导入模板`（A1 导入说明、第 2 行 15 列表头、第 3 行示例）、`字典参照`（一级/二级/三级分类、品牌、运费）、`附件类型`。

#### `GET /api/catalog/dictionary` 🔒

返回字典枚举：`level1`（3）、`level2`（21）、`level3`（131）、`brands`（当前启用品牌：`[DIB]`）、`excelBrands`（Excel 参考品牌 119 个）、`shipping`（2）、`headers`（15 列表头）。

#### `POST /api/catalog/import` 🔒

解析 `.xlsx` / `.csv`（base64，最大 9 MB）并按通用模板 18 条规则逐行校验、批量入库、自动补齐分类节点并写 `import_records`。

**请求体**
```json
{
  "filename": "catalog.xlsx",
  "base64": "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,...",
  "sheetName": "商品导入模板",
  "mode": "append",
  "operator": "admin"
}
```

- `mode=append`：跳过已存在的 `sku_code`；`mode=replace`：先删除 `sku_code <> ""` 的已导入产品，保留官网初始产品。
- 必填：`货号/目录号`、`商品名称`、`二级分类`（`一级__二级` 格式）、`销售单位`、`统一销售价(元)`、`库存`、`货期`；`规格编码` 缺省取货号，文件内与库内均须唯一。
- 价格允许数值或状态文本（`无价格` / `面议` / `（可申请免费试用）` / `（检测平台可用）`）；`CAS` 匹配 `^\d{2,8}-\d{2}-\d{1}$`；`一周内` 归一为 `1周内`。
- 示例行（`【示例…` 开头）与空行自动忽略。

**响应 200**
```json
{
  "ok": true, "recordId": "IMP-...", "filename": "catalog.xlsx", "sheetName": "商品导入模板",
  "totalRows": 3, "successRows": 2, "failedRows": 1,
  "errors": [{ "row": 5, "message": "CAS 号格式不正确：BADCAS" }]
}
```

#### `GET /api/catalog/import-records` 🔒

返回最近 100 条导入记录 `{ "items": [...] }`，含成功/失败行数与错误明细。

#### 单条目录 CRUD（3.2 新增，推荐用于后台编辑）🔒

摒弃「整表覆盖保存」，改用单条资源 REST 接口，避免并发覆盖与大数据量传输：

| 方法与路径 | 说明 |
| --- | --- |
| `GET /api/catalog/products?page=1&size=20&q=&catalogNo=&category=&brandId=&status=&recommended=&promo=` | 服务端分页查询，返回 `{ items, total, page, size, pages }` |
| `GET /api/catalog/cas` | 已登记 CAS 号枚举 `{ items }` |
| `GET /api/catalog/products/:id` | 单条产品详情 |
| `POST /api/catalog/products` | 新增产品（201），`slug` 冲突返回 409 |
| `PUT /api/catalog/products/:id` | 全量更新单条产品（弹框「确认编辑」） |
| `PATCH /api/catalog/products/:id` | 局部更新（上架/推荐/促销开关即时保存） |
| `DELETE /api/catalog/products/:id` | 删除产品并在同一事务内清理 `product_attachments` |
| `GET / POST /api/catalog/:kind` | `:kind` ∈ `brands / attachment-types / attachments`，列表或新增 |
| `PUT / DELETE /api/catalog/:kind/:id` | 更新或删除单条品牌 / 附件类型 / 产品附件 |

`products.extra` 为 JSON 字段，承载弹框多标签内容：`shortName / notes / attention / references / faq / extInfo / faqItems[[Q,A]] / extAttrs[[K,V]]`，单字段 ≤10000 字符。

#### `POST /api/catalog/attachments/upload` 🔒

上传产品附件（PDF / Word / Excel / 图片 / ZIP / TXT / CSV，≤ 20 MB），落盘至 `data/uploads/ATT-FILE-*.ext`，返回 `{ id, filename, url, mime, size }`；随后通过 `PUT /api/site/productAttachments` 绑定到产品。

---

## 6. 咨询留言

### `POST /api/inquiries`

官网咨询表单提交（公开接口），写入 `inquiries` 表，初始状态 `new`。

**请求体**
| 字段 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `type` | string | 否 | `quote`（报价咨询，默认）/ `support`（技术支持）/ `selection`（产品选型）/ `other`（其他） |
| `name` | string | 是 | 1–80 字符 |
| `contact` | string | 是 | 3–120 字符 |
| `extraLabel` | string | 否 | ≤60 字符；缺省按 `type` 自动填充：`quote`→预计采购量、`support`→实验方向、`selection`→目标产品类别、`other`→补充说明 |
| `extra` | string | 否 | ≤500 字符 |
| `message` | string | 否 | ≤3000 字符 |

```json
{
  "type": "quote",
  "name": "张工",
  "contact": "13800000000",
  "extra": "每月约 200 瓶",
  "message": "需要细胞培养基报价单"
}
```

**响应 201**
```json
{
  "ok": true,
  "id": "INQ-A1B2C3D4",
  "createdAt": "2026-12-24T00:39:23.029Z"
}
```

**错误**：400 校验失败；429 10 分钟内提交超过 10 次。

### `GET /api/inquiries` 🔒

查询咨询留言列表，按 `created_at` 倒序。

**Query 参数**
| 参数 | 说明 |
| --- | --- |
| `status` | 可选，筛选状态：`new` / `processing` / `done` / `archived`；非法值返回 400 |
| `limit` | 可选，1–200，默认 100 |

**响应 200**
```json
{
  "items": [
    {
      "id": "INQ-A1B2C3D4",
      "created_at": "2026-12-24T00:39:23.029Z",
      "type": "quote",
      "name": "张工",
      "contact": "13800000000",
      "extra_label": "预计采购量",
      "extra": "每月约 200 瓶",
      "message": "需要细胞培养基报价单",
      "status": "new",
      "note": ""
    }
  ]
}
```

> 注意：列表记录使用数据库列名（下划线风格 `created_at`、`extra_label`），其中 `status` 与 `note` 可由后台更新。

### `PATCH /api/inquiries/:id` 🔒

更新单条咨询的状态和/或处理备注。

**路径参数** `id`：`INQ-` 开头的记录 ID（1–64 字符，`[A-Za-z0-9_-]`）。

**请求体**（至少提供一项）
| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `status` | string | `new` / `processing` / `done` / `archived` |
| `note` | string | ≤1000 字符 |

```json
{ "status": "processing", "note": "已转销售跟进" }
```

**响应 200**：返回更新后的完整咨询记录对象（字段同 `GET` 列表项）。

**错误**：400 状态或备注非法；401 未登录；404 记录不存在。

### `DELETE /api/inquiries/:id` 🔒

删除单条咨询记录。

**响应 200**
```json
{ "ok": true }
```

**错误**：401 未登录；404 记录不存在。

---

## 7. 前端集成示例

### 后台通用请求封装

```js
async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
  return data;
}

// 登录并保存站点设置
await api('/api/auth/login', { method: 'POST', body: { username: 'admin', password: '...' } });
await api('/api/site/settings', { method: 'PUT', body: { settings: { heroTitle: '新标题' } } });
```

### 官网表单提交

官网「联系我们 → 在线留言」直接 `POST /api/inquiries`，字段映射：`type: 'quote'`、`name`、`contact: 电话 / 邮箱`、`extraLabel: '公司名称'`、`extra: 公司名称`、`message: 需求描述`；通过验证码后才提交，成功展示受理编号 `id`，失败展示服务端错误信息，按钮防重复提交。

---

## 8. 端点速查表

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| GET | `/health` | 公开 | 服务存活探针 |
| GET | `/ready` | 公开 | 服务就绪探针 |
| GET | `/api/auth/status` | 公开 | 管理员初始化与登录状态 |
| GET | `/api/search/suggest` | 公开 | 搜索联想提示与动态热门词 |
| GET | `/api/search` | 公开 | 站内搜索服务端分页结果 |
| POST | `/api/auth/setup` | 公开（仅首次） | 初始化管理员并自动登录 |
| POST | `/api/auth/login` | 公开 | 管理员登录 |
| POST | `/api/auth/logout` | 公开 | 退出登录 |
| POST | `/api/auth/password` | 🔒 | 修改密码 |
| GET | `/api/site` | 公开 | 获取全站内容 |
| PUT | `/api/site/:section` | 🔒 | 替换指定模块内容（17 个 section） |
| POST | `/api/media/upload` | 🔒 | 上传图片至 `/uploads` 并登记媒体记录 |
| DELETE | `/api/media/:id` | 🔒 | 删除媒体记录与文件 |
| GET | `/api/catalog/template` | 🔒 | 下载标准 Excel 导入模板 |
| GET | `/api/catalog/dictionary` | 🔒 | 获取分类、品牌、运费与表头字典 |
| GET | `/api/catalog/import-records` | 🔒 | 查询导入记录 |
| POST | `/api/catalog/import` | 🔒 | Excel / CSV 批量导入产品 |
| POST | `/api/catalog/attachments/upload` | 🔒 | 上传产品附件至 `/uploads` |
| GET / POST | `/api/catalog/products` | 🔒 | 服务端分页查询 / 单条新增产品 |
| GET / PUT / PATCH / DELETE | `/api/catalog/products/:id` | 🔒 | 单条产品详情 / 全量更新 / 局部更新 / 删除 |
| GET / POST | `/api/catalog/:kind` | 🔒 | 品牌、附件类型、产品附件列表 / 新增 |
| PUT / DELETE | `/api/catalog/:kind/:id` | 🔒 | 单条品牌、附件类型、产品附件更新 / 删除 |
| POST | `/api/inquiries` | 公开 | 提交咨询留言 |
| GET | `/api/inquiries` | 🔒 | 查询咨询列表（可按 status 筛选） |
| PATCH | `/api/inquiries/:id` | 🔒 | 更新咨询状态/备注 |
| DELETE | `/api/inquiries/:id` | 🔒 | 删除咨询记录 |
