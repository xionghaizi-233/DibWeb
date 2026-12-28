# DIB 帝博生物动态官网与内容管理后台 · 技术文档

> 版本：`dib-bio-cms@3.0.0` · 最后更新：2026-12-25 · 数据库：MySQL 8.4.6（本地便携版）

---

## 1. 项目概述

本项目是**多页面服务端动态渲染官网 + Vue 3 内容管理后台**：官网由 `frontend/site/pages/` 下 10 个独立页面模板与 `frontend/site/assets/` 共享样式/脚本/动效组成，每次请求从 MySQL 读取全量目录与站点数据、注入 `window.__DIB_DATA__` 后输出完整 HTML；管理后台采用 Vue 3 + Vite 构建，产物由同一 Node 服务托管在 `/admin`。整体遵循 [DESIGN.md](./DESIGN.md) 的品牌视觉与交互规范。

### 核心能力

| 能力 | 说明 |
| --- | --- |
| 多页面动态官网 | 10 个独立页面（首页、产品中心、产品详情、关于、方案、图库、新闻、资料、联系、搜索），数据由 MySQL 驱动，后台保存后刷新即生效 |
| 产品与分类 | 任意层级分类树（当前 4/7/17 = 28 节点）、17 款产品含价格/单位/三级分类/规格参数/图集视角/上下架 |
| 产品详情资料 | 详情页三标签「商品介绍 / 相关产品 / 资料下载」，资料按产品一级分类自动匹配 |
| 媒体库 | 图片上传至 `data/uploads/`，数据库仅存 URL；统一 `/uploads/` 静态服务，为后续 OSS 迁移预留 |
| 咨询闭环 | 官网 CTA 与在线留言真实写入 `inquiries` 表，后台可按状态筛选、备注、更新、删除 |
| Vue 3 后台 | 9 个功能栏目、组件化表单与列表编辑、保存反馈、实时同步前台 |
| 管理员认证 | 单管理员模式，首次访问初始化，scrypt 加盐哈希 + HMAC 签名 HttpOnly 会话 |
| 一键运行 | `npm start` 自动检测并拉起本地便携版 MySQL、执行迁移与初始种子数据 |

**配套文档**：视觉与交互规范见 [DESIGN.md](./DESIGN.md)，接口定义见 [API.md](./API.md)，部署上线方案与逐文件改造清单见 [DEPLOYMENT.md](./DEPLOYMENT.md)，产品详情页与图片媒体能力建设方案见 [ROADMAP.md](./ROADMAP.md)。第 10 节列出了对所有前端开发具有强制力的设计约束，第 14 节为生产部署约束。

---

## 2. 技术栈与运行环境

| 项目 | 选型 | 说明 |
| --- | --- | --- |
| 运行时 | Node.js ≥ 22.5.0（当前 22.23.4） | 原生 ESM（`"type": "module"`），零 Web 框架 |
| HTTP 服务 | `node:http` | 自研轻量中间件链与路由表，同时托管官网、API 与后台产物 |
| 数据库 | MySQL 8.4.6 winx64 便携版 | 解压于 `.runtime/mysql`，端口 3307，`utf8mb4` / InnoDB |
| 数据库驱动 | `mysql2@^3.27.0` | 连接池 + 参数化查询 + 事务 |
| 官网前端 | 原生 HTML/CSS/JS + Swiper 11 + GSAP 3.13 + ScrollTrigger + anime.js 3.2.2 + animate.css 4.1.1 + typed.js 2.1.0 | 多页面共享 `site.css/site.js/pages.js/motion.css/motion.js`，保留全套动效与 `prefers-reduced-motion` 降级 |
| 后台前端 | Vue 3.5 + Vite 5.4（`@vitejs/plugin-vue`） | 源码在 `frontend/admin/`，`npm run admin:build` 输出至 `backend/public/admin-dist/`，`base: '/admin/'` 与官网 `/assets/` 隔离 |
| 配置与日志 | `.env` + 结构化 JSON 日志 | 请求 ID、敏感字段脱敏 |

**为什么选择便携版 MySQL**：本机未安装 MySQL 服务也没有 Docker，便携版解压到项目 `.runtime` 内即可运行，不修改系统环境、不注册 Windows 服务，数据落在项目 `data/mysql-data`。

### 中文路径兼容方案（Windows 关键设计）

MySQL 在 Windows 下按 ANSI 解析 option 文件与可执行文件路径，工作区路径 `C:\Users\一科\...` 含中文时会导致配置文件解析失败。解决方案：

1. 创建纯 ASCII 目录联接（NTFS Junction）：`C:\Users\Public\dib-bio-mysql` → 项目根目录；
2. `mysqld.exe`、`my.cnf`、数据目录统一通过 ASCII 路径访问；
3. `spawn` 启动子进程时 `cwd` 使用项目根、`stdio: ['ignore', 'pipe', 'pipe']`、非 `detached`（实测 `detached: true` 或 `stdio: 'ignore'` 会导致 mysqld 立即退出）。

对应实现位于 `backend/db/connection.js` 的 `ensureMySqlRunning()` 与 `scripts/mysql-control.js`。

---

## 3. 目录结构

```text
dib-bio-cms/
├── .env                          # 实际配置（含数据库密码，已 gitignore）
├── .env.example                  # 配置模板
├── .gitignore                    # 忽略 .env / .runtime / node_modules / data 运行时数据
├── package.json                  # npm 脚本与依赖
│
├── frontend/                     # ========== 所有前端 ==========
│   ├── site/                     # 动态官网（多页面模板 + 共享资源）
│   │   ├── pages/                # 10 个页面模板：index/products/product-detail/about/solutions/gallery/news/downloads/contact/search
│   │   └── assets/               # site.css / site.js / pages.js / data.js / motion.css / motion.js / logo.png
│   └── admin/                    # Vue 3 + Vite 管理后台源码
│       ├── vite.config.js        # base:'/admin/'，输出至 backend/public/admin-dist
│       ├── index.html
│       └── src/
│           ├── main.js / App.vue / store.js / api.js / styles.css
│           └── views/            # Login/Dashboard/Settings/Categories/Products/Documents/ContentView/Media/Inquiries/Account
│
├── backend/                      # ========== 所有后端 ==========
│   ├── config.js                 # .env 加载、校验、路径常量（viewsDir / assetsDir / adminDistDir）
│   ├── index.js                  # 启动入口、多页面路由、/assets、/uploads、/admin 托管、优雅关闭
│   ├── router.js                 # API 路由表与鉴权分发
│   ├── render.js                 # 多页面渲染：buildFrontData + __DIB_DATA__ 注入
│   ├── lib/
│   │   ├── errors.js             # AppError 体系与统一错误响应
│   │   ├── logger.js             # JSON 日志、请求 ID、敏感字段脱敏
│   │   └── validate.js           # 字符串/数值/布尔/枚举/日期/媒体 URL 校验与 HTML 转义
│   ├── middleware/
│   │   ├── http.js               # JSON body 解析、同源校验、带前缀静态服务、安全头、404
│   │   └── auth.js               # HMAC 会话签发/校验、Cookie 读写、requireAuth
│   ├── controllers/
│   │   └── api.controller.js     # 请求/响应编排
│   ├── services/
│   │   ├── auth.service.js       # 管理员初始化/登录/改密、登录限流、scrypt
│   │   ├── site.service.js       # 14 个内容模块的输入校验与保存分发
│   │   ├── inquiry.service.js    # 咨询提交限流、查询、状态与备注更新
│   │   └── media.service.js      # 图片 base64 校验、落盘 /uploads、登记 media 表
│   ├── repositories/
│   │   ├── site.repo.js          # 站点内容读写、全量替换、种子写入
│   │   ├── inquiry.repo.js       # 咨询 CRUD
│   │   └── admin.repo.js         # 管理员记录与会话密钥文件
│   ├── db/
│   │   ├── connection.js         # MySQL 连接池、事务、自动拉起便携版实例
│   │   ├── migrate.js            # 迁移执行器（up / down，按文件名排序）
│   │   ├── seed.js               # 手动种子命令
│   │   ├── seed-data.js          # 初始内容与常量枚举
│   │   └── migrations/
│   │       ├── 001_init.sql      # 13 张基础表建表与回滚 DDL
│   │       └── 002_catalog.sql   # 分类树/资料/媒体/方案/图库 5 张表 + products 扩展列
│   └── public/
│       └── admin-dist/           # Vue 后台构建产物（由 Node 托管 /admin）
│
├── scripts/
│   ├── mysql-control.js          # db:start / db:stop / db:status
│   ├── seed-catalog.js           # 从 frontend/site/assets/data.js 导入目录数据（幂等）
│   └── smoke-test.mjs            # 23 项端到端冒烟测试
│
├── data/
│   ├── mysql-data/               # MySQL 数据文件（已 gitignore）
│   ├── uploads/                  # 媒体库上传的图片（已 gitignore，通过 /uploads 提供）
│   └── session.key               # HMAC 会话签名密钥（勿删）
│
├── docs/
│   ├── TECHNICAL.md              # 本文档（架构、约束与运维）
│   ├── API.md                    # 接口文档
│   ├── DESIGN.md                 # 官网与后台设计系统
│   ├── DEPLOYMENT.md             # 部署上线方案与逐文件改造清单
│   └── ROADMAP.md                # 产品详情页与图片媒体能力建设方案
│
└── .runtime/
    ├── my.cnf                    # 便携版 MySQL 配置
    ├── mysql/                    # MySQL 8.4.6 运行体
    └── mysql-8.4.6-winx64.zip    # 原始下载缓存（可删除）
```

---

## 4. 系统架构与请求生命周期

### 4.1 分层架构

```text
HTTP 请求
  → middleware/http.js（安全头 → 请求日志 → JSON 解析 → 同源校验）
  → middleware/auth.js（attachSession 解析 Cookie 并验证 HMAC）
  → router.js（按 method + path/regex 匹配，auth 路由经 requireAuth）
  → controllers/api.controller.js（编排、发送 JSON）
  → services/*（业务校验、限流、事务边界）
  → repositories/*（参数化 SQL、JSON 序列化）
  → MySQL（utf8mb4 / InnoDB）

非 API 的 GET 请求：
  → '/', '/products', '/products/:slug', '/about' 等 10 个路由 → render.js 读库注入 __DIB_DATA__ 渲染 frontend/site/pages/*.html
  → '/assets/*'          → frontend/site/assets/*（官网共享资源与 logo.png）
  → '/uploads/*'         → data/uploads/*（媒体库图片）
  → '/admin' 及 '/admin/*' → backend/public/admin-dist/*（Vue 后台，未命中回退 index.html，禁止路径穿越）
```

### 4.2 中间件链顺序

`backend/index.js` 中的 `chain` 顺序为：`securityHeaders` → `requestLogger` → `jsonBodyParser` → `sameOriginGuard` → `attachSession` → `handleApi` → 页面/静态资源 → `notFoundHandler`。任意环节抛错均由 `lib/errors.js` 的 `errorHandler` 统一兜底。

### 4.3 启动流程

`npm start` → `start()`：

1. `ensureMySqlRunning()`：先 `ping()`，失败则按 ASCII 联接路径拉起便携版 `mysqld`，最多等待 15 秒；
2. `getDb()`：建立 `mysql2` 连接池（`connectionLimit` 默认 10）；
3. `migrateUp()`：按文件名顺序执行未应用的 SQL 迁移，成功后写 `schema_migrations`；
4. `seedIfEmpty()`：若 `site_settings` 为空，事务写入整套初始内容（Logo 初始为 `/uploads/LOGO-DIB.png`，以后台「站点设置」上传为准）；
5. `server.listen()`：监听 `HOST:PORT`（默认 `127.0.0.1:3000`）；
6. 收到 `SIGINT` / `SIGTERM` 后关闭 HTTP 服务与连接池（3 秒兜底超时）。

---

## 5. 数据库设计

### 5.1 表清单（23 张，全部 InnoDB / utf8mb4_unicode_ci）

| 表名 | 主键 | 用途 | 关键索引 |
| --- | --- | --- | --- |
| `schema_migrations` | `name` | 迁移版本记录 | — |
| `meta` | `key` | 元数据键值 | — |
| `site_settings` | `id`（约束 = 1） | 站点全局设置，`data` 为 JSON 列 | — |
| `stats` | `id` 自增 | 核心数据带（计数动画） | `idx_stats_order(sort_order, id)` |
| `products` | `id VARCHAR(64)` | 17 款商品，含 `slug`（唯一）、`price`、`unit`、`l1/l2/l3`、`summary`、`specs`/`views` JSON、`art`、`active`，兼容旧字段 `icon`/`carousel_summary`/`tags` | `idx_products_order`、`uk_products_slug` |
| `advantages` | `id` 自增 | 服务优势 | `idx_advantages_order` |
| `process_steps` | `id` 自增 | 服务流程步骤 | `idx_process_steps_order` |
| `qc_series` | `(range_key, sort_order)` | 品控趋势曲线，`range_key` ∈ `7 / 30 / 90` | 联合主键 |
| `ring_metrics` | `id` 自增 | 品控进度环指标 | `idx_ring_metrics_order` |
| `certifications` | `id` 自增 | 资质证书 | `idx_certifications_order` |
| `news` | `id VARCHAR(80)` | 新闻资讯 | `idx_news_order`、`idx_news_category`、`idx_news_date` |
| `inquiries` | `id VARCHAR(40)` | 咨询留言 | `idx_inquiries_created(created_at DESC)`、`idx_inquiries_status` |
| `admins` | `id`（约束 = 1） | 单管理员账号（密码哈希 + salt） | — |
| `categories` | `id VARCHAR(64)` | 自关联分类树：`parent_id / name / level / slug / sort_order`（当前 28 节点） | `idx_categories_parent`、`idx_categories_order` |
| `documents` | `id VARCHAR(80)` | 资料下载：`name / code / type / date / cats` JSON（当前 6 条） | `idx_documents_order` |
| `media` | `id VARCHAR(64)` | 媒体库：`filename / url / mime / size / alt / group_name`，**仅存 URL 不存图片二进制** | `idx_media_order` |
| `solutions` | `id` 自增 | 解决方案与实验指南（当前 4 条） | `idx_solutions_order` |
| `gallery` | `id` 自增 | 产品图库（当前 6 条） | `idx_gallery_order` |
| `brands` | `id VARCHAR(64)` | 自有品牌列表（当前仅 DIB，`name / enName / code / logo / enabled / certified / shippingRule / description`） | `idx_brands_order`、`idx_brands_name` |
| `attachment_types` | `id VARCHAR(64)` | 产品附件类型（`MANUAL / CERT / QC / MSDS / IMAGE`） | `uk_attachment_types_code` |
| `product_attachments` | `id VARCHAR(64)` | 产品附件绑定（`productId / typeCode / name / filename / url / mime / size / enabled`） | `idx_attachments_product`、`idx_attachments_type` |
| `import_records` | `id VARCHAR(64)` | Excel 导入记录（`filename / sheet_name / total_rows / success_rows / failed_rows / status / errors` JSON） | `idx_imports_created` |
| `category_dictionary` | `id VARCHAR(64)` | Excel 标准分类字典树（一级 3 / 二级 21 / 三级 131，共 155 节点），独立于官网启用的 `categories` | `idx_cat_dict_parent`、`idx_cat_dict_order` |

> 3.1 迁移（`003_catalog_admin.sql`）另为 `products` 新增 17 列 Excel 对应字段（`sku_code / catalog_no / english_name / brand_id / sales_unit / spec / list_price / price_text / cas_no / stock / lead_time / shipping_rule / recommended / promo / image_url` 等），为 `categories` 新增 `code / description / enabled`；回滚脚本完整对称。3.2 迁移（`004_product_extra.sql`）为 `products` 新增 `extra` JSON 列，承载弹框多标签的注意事项、文献引用、问答与扩展属性。

### 5.2 迁移机制

- 迁移文件按 `.sql` 文件名升序执行，文件内以 `-- up` 和 `-- down` 分隔升降级语句；
- MySQL DDL 会隐式提交，因此迁移器逐条执行 `up` 语句，全部成功后再写入 `schema_migrations`，保证可重入；
- 回滚：`npm run migrate:down` 撤销最后一条迁移并删除版本记录；
- 当前已应用迁移：`001_init.sql`、`002_catalog.sql`（新增 5 张表 + `products` 扩展列）、`003_catalog_admin.sql`（新增 5 张目录管理表 + Excel 产品字段扩展）、`004_product_extra.sql`（`products.extra` JSON 列）。

### 5.3 数据迁移与目录种子

- `npm run db:import-sqlite`：读取旧 `data/site.db`，将站点内容与管理员账号全量写入 MySQL（幂等，已执行）。
- `npm run seed:catalog`：读取 `frontend/site/assets/data.js` 的原型数据，幂等导入 28 个分类节点、17 款产品（含价格/规格/图集）、6 条资料、4 篇方案、6 条图库。上线后内容以 `/admin` 维护为准，无需重复执行。
- `seedCatalogAdmin()`：启动时幂等补齐 DIB 自有品牌、5 个附件类型与 155 个 Excel 分类字典节点（字典来源 `backend/db/catalog-dictionary.js`；Excel 中的 119 个品牌仅作导入参考，不进入品牌列表）。

---

## 6. 多页面渲染机制

`backend/render.js` 的 `renderViewHtml(page)` 负责动态官网渲染：

1. **路由映射**（`backend/index.js`）：`/` → `index`，`/products` → `products`，`/products/:slug` → `product-detail`，其余 `/about /solutions /gallery /news /downloads /contact /search` 一一对应 `frontend/site/pages/*.html`（兼容 `.html` 后缀）。
2. **数据组装**：`getSite()` 从 23 张表读取全量内容并组装 `categories`（扁平）与 `products`（含 `path` 三级路径），同时返回后台所需的 `brands / attachmentTypes / productAttachments / importRecords / categoryDictionary`；`buildFrontData()` 过滤下架产品、解析品牌名，并透传 `catalogNo / skuCode / englishName / priceText / casNo / extra / imageUrl` 等扩展字段，输出前端 `DIB_DATA` 契约：`categoryTree / stats / products / brands / attachmentTypes / productAttachments / documents / solutions / gallery / news / settings`。路由同时兼容 `/products/:slug` 与前端生成的 `*.html` 路径（含 `/product-detail.html?slug=...`）。联想提示与搜索结果由公开接口 `/api/search/suggest`、`/api/search` 实时查询 MySQL 返回，不在前端写死商品数据。
3. **配置注入**：在 `</head>` 前插入 `<script>window.__DIB_DATA__ = {...}; window.__DIB_CONFIG__ = {...};</script>`，`JSON.stringify` 将 `<`、`>`、`&` 转义防止脚本注入；同时按 `settings.companyName` 更新 `<title>`。
4. **前端消费**：`frontend/site/assets/data.js` 优先读取 `window.__DIB_DATA__`，`frontend/site/assets/site.js` 读取 `settings` 渲染品牌名、电话、邮箱、地址与备案号；`pages.js` 按 `body[data-page]` 分发页面交互（分类树筛选、产品详情三标签、资料匹配、搜索结果等），`motion.js` 统一挂载 8 类动效；无 `__DIB_DATA__` 时回退内置示例数据，便于独立预览。
5. **静态资源**：`/assets/*` 由 Node 从 `frontend/site/assets/` 提供（含 `logo.png`），`/uploads/*` 服务媒体库图片，`/admin/*` 服务 `backend/public/admin-dist/` 的 Vue 构建产物（未构建返回 503 提示执行 `npm run admin:build`）。

> 关键约束：修改官网页面或样式只需改 `frontend/site/pages/` 与 `frontend/site/assets/`；模板在进程内缓存，修改后需重启 `npm start`。历史单页模板、静态原型与初版后台均已清理，项目只保留当前可用文件。

---

## 7. 认证与安全设计

### 7.1 管理员认证

- **单管理员模式**：`admins` 表固定 `id = 1`；首次访问 `/admin` 时通过 `POST /api/auth/setup` 初始化，之后只能登录或改密。
- **密码存储**：`crypto.scryptSync(password, salt, 64)`，16 字节随机 salt，校验使用 `crypto.timingSafeEqual` 防时序攻击。
- **会话令牌**：`base64url(payload) + "." + HMAC-SHA256(payload, sessionSecret)`，payload 含 `uid / u / exp / nonce`；密钥持久化在 `data/session.key`（首次生成，勿删，删除会导致全部登录态失效）。
- **Cookie**：`dib_admin_session`，`HttpOnly`、`SameSite=Strict`、`Max-Age=SESSION_TTL_HOURS*3600`；`NODE_ENV=production` 时追加 `Secure`。
- **限流**：登录按客户端 IP 每 10 分钟最多 8 次；官网咨询提交按 IP 每 10 分钟最多 10 次（进程内 Map，重启清零）。

### 7.2 其他安全控制

| 措施 | 实现 |
| --- | --- |
| 同源校验 | `sameOriginGuard` 对带 `Origin` 头的写请求校验与 `Host` 一致，返回 403 |
| 请求体限制 | 仅接受 `application/json`，上限 `MAX_BODY_BYTES`（默认 256 KB），非对象 JSON 拒绝 |
| 静态文件防护 | 拒绝 `/api/` 前缀与含 `..`、`\` 的路径 |
| 安全响应头 | `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: DENY` |
| 输入校验 | `lib/validate.js` 对长度、数值范围、枚举、日期、ID、图片 URL（data URL / https / 站内路径）逐一校验 |
| 日志脱敏 | `lib/logger.js` 递归将 `password / token / cookie / secret` 等字段替换为 `[redacted]` |
| SQL 注入防护 | 全部查询使用参数化 `?` 占位符，`multipleStatements: false` |

---

## 8. 配置说明（`.env`）

复制 `.env.example` 为 `.env` 后按需修改；`config.js` 启动时会校验数值范围与必需项，缺失即快速失败。

| 变量 | 默认值 | 范围 / 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 1–65535，HTTP 监听端口 |
| `HOST` | `127.0.0.1` | 监听地址 |
| `DB_HOST` | 必需 | MySQL 主机（便携版为 `127.0.0.1`） |
| `DB_PORT` | `3306` | 1–65535（便携版配置为 `3307`） |
| `DB_USER` | 必需 | 数据库账号（当前 `dib_app`） |
| `DB_PASSWORD` | 必需 | 数据库密码（真实值仅存 `.env`） |
| `DB_NAME` | 必需 | 库名（当前 `dib_bio`） |
| `DB_POOL_LIMIT` | `10` | 1–100，连接池上限 |
| `DATA_DIR` | `./data` | 会话密钥与 MySQL 数据目录 |
| `LOG_LEVEL` | `info` | `debug / info / warn / error` |
| `SESSION_TTL_HOURS` | `24` | 1–720，会话有效期（小时） |
| `MAX_BODY_BYTES` | `10485760` | 1024–10485760，JSON 请求体上限（字节）；3.1 起上调至 10 MB 以支持 base64 Excel 批量导入 |
| `NODE_ENV` | 未设置 | 设为 `production` 时 Cookie 增加 `Secure` |

---

## 9. 后台管理模块（Vue 3 + Vite）

后台地址：`http://127.0.0.1:3000/admin`，源码位于 `frontend/admin/`，构建产物 `backend/public/admin-dist/`。侧栏分为「概览 / 产品管理 / 站点内容 / 媒体与运营」四组，共 12 个视图；UI 严格遵循 `docs/DESIGN.md` 2.1（浅色玻璃顶栏 + 深蓝侧栏 + teal/cream/stone 表格与抽屉编辑器）：

| 视图 key | 名称 | 对应 API section / 能力 |
| --- | --- | --- |
| `dashboard` | 总览 | 产品/品牌/分类/附件/媒体/待处理咨询统计卡片、快捷入口、站点信息 |
| `brands` | 品牌列表 | `brands`；DIB 自有品牌，启用/认证/运费规则/Logo，抽屉编辑；Excel 品牌字典仅作导入参考 |
| `categories` | 产品分类 | `categories` + `categoryDictionary`；站点分类树抽屉编辑与 Excel 标准字典合并 |
| `products` | 产品信息管理 | 服务端分页 `GET /api/catalog/products` + 单条 CRUD；按 Excel 15 列建模并扩展 `extra` JSON；居中多标签弹框（基础信息/产品规格/产品图片/产品描述/注意事项/文献引用/常见问答/扩展属性/扩展信息/产品附件）单条保存，开关即时 PATCH 保存 |
| `imports` | 产品导入 | `GET /api/catalog/template`、`POST /api/catalog/import`、`GET /api/catalog/import-records`；模板下载、xlsx/csv 解析、18 条校验、错误明细与导入留痕 |
| `attachments` | 产品附件管理 | `attachmentTypes` + `productAttachments` + `POST /api/catalog/attachments/upload`；附件类型（说明书/证书/质检报告/MSDS/产品图片）与产品附件绑定；支持 PDF/Office/图片 ≤20 MB |
| `documents` | 资料下载 | `documents`；名称/编号/类型/日期/适用一级分类，同步至产品详情页资料标签 |
| `content` | 内容模块 | `stats`、`advantages`、`processSteps`、`ringMetrics`、`certifications`、`qcSeries`、`solutions`、`gallery`、`news` 子标签切换编辑 |
| `settings` | 站点设置 | `settings`；品牌与 Logo（上传回填 URL）、联系方式、首屏与打字机标语、提示与版权 |
| `media` | 媒体库 | `POST /api/media/upload`、`DELETE /api/media/:id`；多图上传、网格预览、复制 URL、删除 |
| `inquiries` | 咨询留言 | `/api/inquiries`；按状态筛选、备注、状态流转、删除 |
| `account` | 账号安全 | `/api/auth/password` 修改密码 |

**构建与开发**：`npm run admin:build` 生成生产产物（`base: '/admin/'`）；`npm run admin:dev` 启动 Vite 开发服务器（5173，代理 `/api` 与 `/uploads` 到 3000）。所有内容保存成功后调用 `reloadSite()` 同步内存数据，前台刷新即生效。

---

## 10. 设计约束与视觉规范（强制）

> 完整设计系统见 [DESIGN.md](./DESIGN.md)。本节是工程实施层面的**硬性约束**，后续所有前端开发、改版与新增功能必须遵守。

### 10.1 唯一视觉真源

| 端 | 令牌定义位置 | 对应规范 |
| --- | --- | --- |
| 官网共享样式 `frontend/site/assets/site.css` | `:root` CSS 变量（`--navy` / `--teal` / `--teal-ink` / `--cream` / `--stone` / `--copper` / `--slate` 等） | DESIGN.md 第 2–5 节 |
| 管理后台 `frontend/admin/src/styles.css` | `:root` CSS 变量（与官网同名同值，另含 `--sidebar: 252px` / `--header: 68px`） | DESIGN.md 第 2–5 节 |

双端核心色值、三套字体（Space Grotesk / Inter / JetBrains Mono）、圆角（4px / 8px）与 **68px 顶栏高度**必须保持一致；单边改色视为违规。

### 10.2 开发硬性规则

1. **取令牌，不写死色值**：新增样式优先使用 Tailwind 令牌或 CSS 变量；禁止硬编码未登记的十六进制色值。确需新增颜色时，必须双端同步定义、在 `DESIGN.md` 登记用途与 WCAG 对比度实测值（正文 ≥ 4.5:1，UI/大字 ≥ 3:1）。
2. **青色分深浅**：深底强调一律用 `teal` `#00B3A6`，浅底文字与焦点环一律用 `teal-ink` `#007A71`；`--muted` `#7A869C`（3.43:1）仅用于辅助信息，不得承载正文。
3. **布局基准不变**：官网容器 `1240px` / 网格间距 `24px`、后台内容 `1280px` / 侧栏 `252px`，顶栏统一 `68px`。修改顶栏高度须同步官网 `scroll-margin-top: 68px` 与总览跳转的 `-68` 偏移量。
4. **动效可降级**：所有新动效必须配合 `prefers-reduced-motion: reduce` 关闭位移、自动播放与 3D 变换；官网滚动浮现保持「首次进入视口触发一次」，避免来回滚动闪烁；任何动画不得让内容永久不可见或不可点击。
5. **前后端数据契约**：官网页面只消费 `window.__DIB_DATA__` / `window.DIB_DATA`，严禁在 HTML 模板里写死业务数据；新增字段须同步 `site.repo.js` → `site.service.js` → `render.js#buildFrontData` → `frontend/admin/src/views` 对应视图；修改 `frontend/site/pages/` 或 `frontend/site/assets/` 后须重启服务（模板有进程内缓存）。
6. **交互命中**：coverflow 等 3D 变换场景下，容器需 `pointer-events: none`、可点击子元素 `pointer-events: auto`，防止父级拦截命中测试；scroll spy 失活时必须同时恢复 `text-stone`，避免导航文字变暗。
7. **面向客户的文案**：官网不得出现技术说明、占位提示或开发者用语；所有可编辑内容走后台/数据库。
8. **主流 CRUD 形态**：目录类实体（产品/品牌/附件类型/产品附件）一律使用单条 REST 接口（`POST` / `PUT` / `PATCH` / `DELETE`）与服务端分页；产品详情编辑采用居中多标签弹框并单条提交，禁止「编辑整张表后统一保存」的全表覆盖模式。开关类字段即时 `PATCH` 并失败回滚；删除需二次确认且后端事务级联清理关联数据。
9. **请求健壮性**：前端 API 客户端对 4xx 不重试、5xx 仅对 GET/HEAD/PUT/DELETE 指数退避重试（≤3 次），断网显示可读提示；所有写操作提供保存中态与错误映射。

### 10.3 提交前检查清单

- [ ] 颜色、字体、圆角、阴影均取自 `DESIGN.md` 登记的令牌，双端未出现单边改色
- [ ] 关键按钮与正文配对对比度达标（可用脚本核算 `WCAG 2.1` 相对亮度）
- [ ] 1280px 桌面与移动端各核对一次布局（含核心数据 4/2/1 列、轮播可见卡片、后台表单）
- [ ] 滚动导航高亮往返正常、轮播卡片点击可切换、后台实时预览与前台一致
- [ ] `prefers-reduced-motion` 下内容完整可见且可操作
- [ ] 修改模板或后端代码后已重启服务，`npm test` 33 项全 PASS

---

## 11. 启动与运维命令

在项目根目录 `C:\Users\一科\WorkBuddy\2026-12-22-13-15-34` 执行：

```bash
npm start              # 启动官网 + 后台（自动拉起 MySQL、迁移、种子）
```

> **Windows 命令行提示「'npm' 不是内部或外部命令」**：本机 Node.js 由 WorkBuddy 安装在 `%USERPROFILE%\.workbuddy\binaries\node\versions\22.23.4-6`，默认只在该工具内部进程可见。已将此项加入当前用户的 `Path` 环境变量；**需关闭已打开的 cmd / PowerShell 窗口并重新打开**才会生效。若不想重开窗口，可直接使用完整路径：
>
> ```bat
> "%USERPROFILE%\.workbuddy\binaries\node\versions\22.23.4-6\npm.cmd" start
> ```
>
> 若在 PowerShell 中提示「禁止运行脚本」（执行策略拦截 `npm.ps1`），改用 `npm.cmd start` 或 `node server\index.js`；cmd.exe 不受此影响。
```bash
npm run dev            # 开发模式，node --watch 自动重启

npm run admin:dev      # Vue 后台开发服务器（5173，代理 /api /uploads）
npm run admin:build    # 构建 Vue 后台至 backend/public/admin-dist/（发布前必执行）

npm run db:start       # 仅启动便携版 MySQL
npm run db:stop        # 关闭便携版 MySQL
npm run db:status      # 查看版本、端口、数据目录

npm run migrate        # 执行数据库迁移（up）
npm run migrate:down   # 回滚最后一条迁移
npm run seed           # 库为空时写入初始内容
npm run seed:catalog   # 从 frontend/site/assets/data.js 幂等导入分类/产品/资料/方案/图库
npm run db:import-sqlite   # 从旧 data/site.db 导入 MySQL
npm test               # 运行 23 项端到端冒烟测试
```

### 首次部署步骤（新环境）

1. 安装 Node.js ≥ 22.5.0；
2. 将 `.runtime/mysql`（含 `mysqld.exe`、`my.cnf`）与 `data/mysql-data` 放到对应位置；如从零开始，下载 MySQL 8.4 winx64 解压到 `.runtime/mysql`，创建 ASCII 目录联接 `mklink /J C:\Users\Public\dib-bio-mysql <项目根>`，用 `--initialize-insecure --basedir=<ASCII路径> --datadir=<ASCII路径>\data\mysql-data` 初始化；
3. 复制 `.env.example` 为 `.env`，填入真实 `DB_PASSWORD`；用 root 创建库与账号：
   ```sql
   CREATE DATABASE IF NOT EXISTS dib_bio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER IF NOT EXISTS 'dib_app'@'127.0.0.1' IDENTIFIED BY '<你的强密码>';
   GRANT ALL PRIVILEGES ON dib_bio.* TO 'dib_app'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```
4. 执行 `npm install` → `npm run migrate` → `npm run seed`（基础内容）→ `npm run seed:catalog`（目录数据）→ `npm run admin:build`（构建后台）→ `npm start`；
5. 访问 `/admin` 初始化管理员账号。

### 备份与恢复

- **备份**：停服（`npm run db:stop`）后复制 `data/mysql-data`、`data/session.key`、`.env` 与 `.runtime/my.cnf`。不停服时可用 `mysqldump`。
- **恢复**：还原上述文件后 `npm start`；只要 `session.key` 未变，已登录会话仍有效。
- **忘记管理员密码**：删除 `dib_bio.admins` 中的记录后访问 `/admin` 重新初始化；内容数据不受影响。

### 常见故障排查

| 现象 | 原因与处理 |
| --- | --- |
| `npm start` 提示 MySQL 未就绪 | 检查 `.runtime/mysql/bin/mysqld.exe`、`.runtime/my.cnf`、ASCII 联接 `C:\Users\Public\dib-bio-mysql` 是否存在；执行 `npm run db:status` |
| cmd 提示 `'npm' 不是内部或外部命令` | Node 未加入当前用户 `Path`；重开命令行窗口，或用完整路径 `"%USERPROFILE%\.workbuddy\binaries\node\versions\22.23.4-6\npm.cmd" start` |
| PowerShell 提示「禁止运行脚本」 | 执行策略拦截 `npm.ps1`；改用 `npm.cmd start` 或 `node server\index.js` |
| 端口冲突 | 修改 `.env` 的 `PORT`（官网）或 `.runtime/my.cnf` 的 `port`（MySQL，需同步改 `DB_PORT`） |
| 后台保存返回 401 | 会话过期或 `data/session.key` 被删，重新登录即可 |
| 跨站请求被拒绝（403） | 请求 `Origin` 与 `Host` 不一致，检查访问域名/端口 |
| 官网页面 404 或样式异常 | 检查 `frontend/site/pages/` 与 `frontend/site/assets/` 是否完整；修改后需重启 `npm start`（模板有进程内缓存） |
| 后台显示旧版界面 | 未执行 `npm run admin:build`，或构建产物 `backend/public/admin-dist/` 缺失 |

---

## 12. 测试与验证

`npm test`（`scripts/smoke-test.mjs`）覆盖 34 项端到端用例：

- 健康检查与就绪探针：`/health`、`/ready`
- 公开接口：`/api/site` 全量目录（17 产品 / 28 分类 / 6 资料 / 4 方案 / 6 图库 / 3 新闻）
- 多页面动态官网：10 个路由均返回 200 并注入 `window.__DIB_DATA__`
- Vue 后台：`/admin` 与构建产物资源加载
- 认证：初始状态、未登录拦截（含 `/api/media/upload`）、`/api/auth/setup`、会话有效性、改密重登
- 内容：`PUT /api/site/settings` 同步官网电话/标题、`stats`、`products`（价格同步详情页）、`documents`、`categories`、非法输入 400 校验
- 媒体：`POST /api/media/upload` 上传 PNG → `/uploads` 访问 → `DELETE /api/media/:id`
- 咨询：`POST` 提交、`GET` 列表、`PATCH` 状态/备注、`DELETE` 删除
- 目录管理：模板下载、字典、`PUT /api/site/brands` / `attachmentTypes`、附件 PDF 上传与产品绑定、`POST /api/catalog/import`（2 有效 + 1 非法 CAS）与导入记录；单条产品分页与 POST/PUT/PATCH/DELETE、品牌/附件类型单条 CRUD
- 清理：恢复测试前管理员状态与修改过的产品/设置/分类/导入记录数据

测试会临时创建 `smoke_admin`，结束后自动恢复原管理员，不影响线上内容。

`npm run site:audit`（`scripts/site-audit.mjs`）为官网功能完整性只读自检（16 项）：53 个动态页面（含 `.html` 形式与 17 个产品详情页的 `.html` 形式）全部 200、数据注入、6 个共享资源引用与可达、Logo 可访问、内部链接可达、`DIB_DATA` 契约、产品扩展字段透传、品牌与附件映射、联想提示与搜索结果均由后端接口驱动、热门词/搜索 API 返回数据、留言提交 `/api/inquiries`、联系方式读站点设置、首页首屏/核心数据/轮播/资讯/CTA 动态挂载、动效脚本存在、无开发占位字样。

---

## 13. 已知限制与扩展建议

1. **单管理员**：当前 `admins` 表限制 `id = 1`，无角色权限体系。若需多人协作，可扩展为多用户 + RBAC。
2. **进程内限流**：登录与咨询限流基于内存 Map，多实例部署时无效，可迁至 MySQL 或 Redis。
3. **媒体存储**：Logo 以 base64 存入 `site_settings.data` JSON（约 30 KB）；图片较多时建议接入文件存储与独立媒体表。
4. **全量替换语义**：`PUT /api/site/:section` 为整段替换（事务内先 `DELETE` 再批量 `INSERT`），调用方需提交完整列表。
5. **上线前待补充真实业务信息**：咨询电话、业务邮箱、ICP 备案号、产品目录下载链接，以及示例统计数字与新闻稿件，均可在后台直接修改并立即生效。
6. **扩展方向**：可在现有路由/服务分层上追加产品详情页、图片上传接口、邮件通知、访问统计与定时备份任务。

---

## 14. 生产部署约束

> 完整方案、方案对比与逐文件改造清单见 [DEPLOYMENT.md](./DEPLOYMENT.md)。本节是上线时的**强制约束**，任何生产环境变更必须遵守。

### 14.1 体量定位与推荐架构

本项目为轻量级内容型全栈站（单 Node 进程、13 张表、读多写少、无实时能力），生产推荐「轻量 VPS + Nginx + HTTPS + 线上 MySQL 8.4 + 进程守护」单机架构；不推荐直接上 Serverless/PaaS（常驻进程、连接池、进程内限流与 `session.key` 文件均需大改）。

### 14.2 上线硬性约束（P0）

1. **HTTPS + `NODE_ENV=production`**：`Secure` Cookie 仅在生产模式启用，必须全站 HTTPS（HTTP 访问会导致后台无法登录）；80 端口 301 跳转 443，配置证书自动续期。
2. **线上 MySQL 与禁用本地自动拉起**：`.env` 指向线上 MySQL 3306/RDS，`DATA_DIR` 指向持久化卷；生产环境不得使用便携版 MySQL 与 `ensureMySqlRunning()` 的中文路径目录联接方案。
3. **真实客户端 IP 解析**：Nginx 反代后 `req.socket.remoteAddress` 恒为 `127.0.0.1`，**必须**在可信代理下解析 `X-Forwarded-For` 首 IP 再用于登录/咨询限流，否则所有访客共享限流桶。
4. **Origin / 代理头一致性**：Nginx 透传 `Host $host` 与 `X-Forwarded-Proto $scheme`，或引入 `PUBLIC_ORIGIN` 白名单；不得放宽为通配符 CORS。
5. **会话密钥持久化**：`session.key`（或 `SESSION_SECRET` 环境变量）必须持久化且不得随代码提交；多实例部署必须共享同一密钥。
6. **前端生产资源**：生产禁用 `cdn.tailwindcss.com` Play CDN，改用构建产物 CSS；Google Fonts 与国外 JS/CSS CDN 建议本地化；令牌必须与 [DESIGN.md](./DESIGN.md) 一致。
7. **合规与真实内容**：中国大陆服务器必须完成 ICP 备案并在后台填入真实备案号；上线前替换示例电话、邮箱、地址、统计数字、新闻与管理员强密码。
8. **媒体存储**：数据库只存图片 URL 与 `object_key`，禁止把多张图片以 base64 写入 JSON 列；批量图片走 OSS 服务端签名直传 + CDN 或本地 `data/uploads` + Nginx 直出，并配套 `media` 表与鉴权上传接口（详见 [DEPLOYMENT.md](./DEPLOYMENT.md) 第 7 节与 [ROADMAP.md](./ROADMAP.md)）。

### 14.3 生产变更检查清单

- [ ] 逐项核对 [DEPLOYMENT.md](./DEPLOYMENT.md) 第 3 节 P0/P1 改造清单
- [ ] `/health`、`/ready` 正常，HTTPS 与后台登录链路实测通过
- [ ] 真实 IP 限流、跨站 403、未授权 401 均生效
- [ ] 数据库与 `session.key` 有每日自动备份且做过恢复演练
- [ ] 未违反第 10 节设计约束与第 12 节测试要求

> 接口字段、枚举与请求/响应示例详见 [API.md](./API.md)。
