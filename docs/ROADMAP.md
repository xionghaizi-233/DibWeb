# DIB 帝博生物官网 · 产品详情页与图片媒体能力建设方案

> 版本：2.0 · 最后更新：2026-12-25 · 适用：`dib-bio-cms@3.0.0`
> 配套：[TECHNICAL.md](./TECHNICAL.md)（架构与约束）· [DEPLOYMENT.md](./DEPLOYMENT.md)（部署与容量）· [DESIGN.md](./DESIGN.md)（视觉规范）· [API.md](./API.md)（接口规范）

> **落地状态（v3.0）**：Phase 1（本地磁盘 + 媒体库）与 Phase 2（三级分类树 + 产品列表/详情页 + 价格）已落地，迁移文件实际命名为 `002_catalog.sql`（下文 `002_media.sql` 为早期规划名）。产品详情页已含「商品介绍 / 相关产品 / 资料下载」三标签与资料按分类匹配；Phase 3（瀑布流图片墙、CSS `columns` + 懒加载 + 灯箱）与 OSS/CDN 迁移留待后续图片量增长后实施。

---

## 1. 需求与目标

1. **产品详情页**：为每个产品提供独立页面（含规格参数、详情图文、关联图片、SEO 元信息），从首页产品卡/轮播卡可进入。
2. **瀑布流产品图片墙**：支持大量产品实拍图/应用图以瀑布流形式展示，分类筛选、懒加载、点击灯箱看大图。
3. **图片存储与维护**：部署上线后由后台上传图片，图片存到可靠位置，返回的链接存入数据库，个人维护省心、不拖垮服务器与数据库。

---

## 2. 推荐总体架构

```text
后台浏览器 ──① 申请上传凭证──> Node 服务（鉴权 + 生成 OSS 签名）
     │                                │
     │<── 临时签名 / policy / 过期时间 ─┘
     │
     └──② 直传原图────────────────────> 阿里云 OSS（bucket: dib-bio-media）
                                          │
                                          ├─③ 返回 object_key / URL
                                          └─> CDN（img.dib-bio.com）+ 图片处理（缩略图/WebP）

后台 ──④ 保存 URL 与元数据──> Node 服务 ──> MySQL（media 表只存链接与元数据）
官网 ──⑤ 按需取 URL 渲染───> Node SSR ──> 浏览器 <── CDN 加载图片（不经过应用服务器）
```

**核心原则**：
- **图片二进制不进 MySQL、不经过 Node 中转**（Node 只签发凭证与存元数据）；
- **数据库只存 URL 与 `object_key`**，便于迁移、换域名、删除与审计；
- **一份原图 + 多尺寸动态处理**，不为缩略图存多份文件；
- **前台 SSR 延展**，产品详情页与官网保持同一技术栈与视觉令牌。

---

## 3. 图片存储方案对比

| 方案 | 做法 | 服务器带宽 | 个人维护 | 扩展性 | 结论 |
| --- | --- | --- | --- | --- | --- |
| **A. 阿里云 OSS + CDN（推荐）** | 服务端签名直传，数据库存 URL，CDN 分发 | 几乎为零 | ★★★★★ 免磁盘/备份/扩容，自带图片处理 | 几千到几十万张无压力 | **首选** |
| B. 服务器本地磁盘 + Nginx 直出 | `busboy` 解析 multipart，落盘 `data/uploads`，Nginx 服务 | 上传+下载都占服务器带宽 | ★★★☆☆ 需管磁盘、容量、备份、防发版覆盖 | 受单盘限制 | 图片几百张以内可用 |
| C. 数据库 base64（现状 Logo 做法） | 图片转 base64 存 JSON | 每次请求全量传输 | ★☆☆☆☆ | 几张即恶化 | **禁止扩展到批量图片** |
| D. 第三方外链图床 | 手工填外部 URL | 无 | ★★☆☆☆ 依赖第三方稳定性与合规 | 不可控 | 仅临时过渡 |

OSS 费用通常按存储量 + 外网流量计费，企业官网几十 GB 图片月成本一般很低（以阿里云实时报价为准），相比省下的维护精力与服务器扩容成本非常划算。

### 为什么推荐「服务端签名直传」而不是「先传到 Node 再转存 OSS」

- 大图不占应用服务器内存与带宽，上传并发能力直接由 OSS 承接；
- 访问密钥（AccessKey Secret）只留在服务端，前端拿到的只是短期、限定目录与大小的上传凭证；
- 可强制限制文件类型、单文件大小与上传前缀，避免恶意上传；
- 上传成功后由服务端登记 `media` 表，形成可管理的媒体库。

---

## 4. 上传链路与接口设计

### 4.1 服务端签名直传步骤

1. 后台登录态下调用 `POST /api/media/sign`，传 `{ filename, mime, size, group }`；
2. 服务端校验：已登录、mime ∈ `image/png|jpeg|webp|gif`、size ≤ 单文件上限（如 10 MB）、文件名净化；
3. 生成唯一 `object_key`：`media/{YYYY}/{MM}/{随机16位}.{ext}`，用 OSS STS 或 PostObject Policy 签发**短期上传凭证**（有效期如 5 分钟，限制 size 与 key 前缀）；
4. 后台用该凭证直传 OSS（前端可用 `aliyun-oss-sdk` 或直接 PostObject 表单）；
5. 上传成功后调用 `POST /api/media`，携带 `{ object_key, alt, width, height, group, product_id }`，服务端校验该 key 已存在（HeadObject）并写入 `media` 表，返回完整媒体记录（含可展示 URL）；
6. 产品/新闻编辑器从媒体库选择图片，保存的只是 URL 或媒体 ID。

### 4.2 新增接口（遵循现有分层与错误规范）

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| POST | `/api/media/sign` | 🔒 | 签发 OSS 直传凭证，限类型/大小/目录/有效期 |
| POST | `/api/media` | 🔒 | 登记已上传媒体到数据库，返回记录与 URL |
| GET | `/api/media` | 🔒 | 媒体库列表（`group` / `product_id` / `page` / `limit`） |
| DELETE | `/api/media/:id` | 🔒 | 删除数据库记录并同步删除 OSS 对象（先删库后删对象或异步补偿） |
| GET | `/api/products/:slug` | 公开 | 产品详情数据（若前台 SSR 直接查库，可不暴露该 API） |

> 若暂不上 OSS，可把 `POST /api/media/sign` 替换为 `POST /api/media/upload`（`busboy` multipart 落盘到 `data/uploads`），**上层接口与数据库模型保持一致**，后续切 OSS 只需替换服务实现。

---

## 5. 数据模型变更

新增迁移 `002_media.sql`（沿用 `001_init.sql` 的 `-- up` / `-- down` 格式与 `utf8mb4` / InnoDB，包含 `media`、`categories` 表与 `products` 扩展列）：

### 5.1 `media` 表（媒体库）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `VARCHAR(40) PRIMARY KEY` | 如 `MED-XXXXXXXX` |
| `object_key` | `VARCHAR(255) NOT NULL` | OSS 对象键，唯一，便于迁移与删除 |
| `url` | `VARCHAR(500) NOT NULL` | 可公网访问的完整 URL（CDN 域名） |
| `alt` | `VARCHAR(200)` | 无障碍替代文本，同时用于 SEO |
| `width` / `height` | `INT UNSIGNED` | 原图尺寸，用于瀑布流占位防抖动 |
| `size_bytes` | `INT UNSIGNED` | 文件字节数 |
| `mime` | `VARCHAR(40)` | `image/png` / `image/jpeg` / `image/webp` |
| `group_name` | `VARCHAR(40)` | 分组：`product` / `gallery` / `logo` / `cert` |
| `product_id` | `VARCHAR(64)` | 可选，关联产品 |
| `sort_order` | `INT DEFAULT 0` | 排序 |
| `created_at` | `VARCHAR(40)` | ISO 时间 |

索引：`idx_media_group (group_name, sort_order)`、`idx_media_product (product_id)`、`uk_media_key (object_key)`。

### 5.2 `categories` 多级分类表（自关联，支持任意层级）

产品按「大类 → 二级 → 三级」组织（如 `实验试剂 → 细胞培养试剂 → 培养基`、`化学试剂 → 分析试剂 → 缓冲盐`），后续可扩展到四级而不改表结构。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `VARCHAR(64) PRIMARY KEY` | 如 `lab-reagent` / `cell-culture` / `medium` |
| `parent_id` | `VARCHAR(64) NULL` | 父分类 ID；`NULL` 表示一级大类，外键指向本表 `id` |
| `name` | `VARCHAR(80) NOT NULL` | 分类名称 |
| `level` | `TINYINT UNSIGNED NOT NULL` | 层级：1 大类 / 2 二级 / 3 三级 |
| `slug` | `VARCHAR(80) NOT NULL` | URL 友好标识 |
| `sort_order` | `INT NOT NULL DEFAULT 0` | 同级排序 |

索引：`idx_cat_parent (parent_id, sort_order)`、`idx_cat_level (level)`。
后台提供分类树维护（增删改、同级排序、移动层级），删除前需校验其下是否有子分类或产品。

### 5.3 `products` 表扩展

| 新增字段 | 类型 | 说明 |
| --- | --- | --- |
| `category_id` | `VARCHAR(64) NOT NULL` | 关联 `categories.id`（通常指向末级分类），外键；筛选时按分类树向上聚合 |
| `price` | `DECIMAL(12,2) NOT NULL DEFAULT 0` | 展示价格（¥，官网展示用，交易在已有商城） |
| `unit` | `VARCHAR(40) NOT NULL DEFAULT ''` | 价格对应规格，如 `500 mL` / `1000 μL / 盒` |
| `slug` | `VARCHAR(100) UNIQUE` | 详情页 URL 标识，如 `dmem-high-glucose`，英文小写与短横线 |
| `cover_url` | `VARCHAR(500)` | 列表卡与轮播卡封面图 URL |
| `summary` | `VARCHAR(500)` | 详情页导语 |
| `detail_blocks` | `JSON` | 详情内容块（图文段落、参数表），或存 `detail_html` |
| `specs` | `JSON` | 规格参数键值对数组，用于详情页表格 |
| `gallery_json` | `JSON` | 关联媒体 ID 或 URL 列表（也可由 `media.product_id` 反查） |

同步更新 `backend/db/seed-data.js` 与 `backend/services/site.service.js` 的 `validateProducts`，并为 `slug` 增加唯一性校验与 `safeId` 规则。

---

## 6. 产品详情页设计

**技术选型**：沿用现有 Node SSR，新增页面路由 `/products/:slug`，不引入新框架。

| 项 | 设计 |
| --- | --- |
| 路由 | `GET /products/:slug`（如 `/products/cell-culture`），在 `backend/router.js` 或新增 `pageRouter` 中匹配；不存在返回 404 页面 |
| 模板 | 新增 `dib-product.html`（沿用官网 `tailwind.config`、字体、68px 顶栏、页脚与 DESIGN.md 令牌），由 `backend/render.js` 扩展 `renderProductPage(slug)` 渲染 |
| 内容结构 | 面包屑 → 产品标题与封面 → 导语 → 规格参数表 → 图文详情 → 关联图片瀑布流/灯箱 → 相关产品推荐 → 咨询 CTA |
| SEO | 每页独立 `<title>`、`<meta name="description">`、Open Graph 图；`sitemap.xml` 与结构化数据可后续补 |
| 图片加载 | 封面 `loading="eager"`，详情图 `loading="lazy" decoding="async"`，显式 `width/height` 或 `aspect-ratio` 防布局抖动 |
| 导航联动 | 首页产品卡/轮播卡链接到详情页，scroll spy 与总览逻辑保持兼容 |
| 后台编辑 | 产品编辑器增加 `slug`、封面选择、导语、规格参数表、详情图文与关联图集；保存后详情页实时生效 |

---

## 7. 瀑布流图片墙设计

| 项 | 设计 |
| --- | --- |
| 布局 | **CSS `columns`**（如 `columns-1 sm:columns-2 lg:columns-3 xl:columns-4` + `break-inside: avoid` + `gap-4`），零 JS 依赖、兼容性好；卡片圆角 4–8px 沿用 DESIGN.md |
| 图片尺寸 | OSS 动态处理生成缩略图，例如 `?x-oss-process=image/resize,w_600/format,webp` 用于瀑布流，灯箱用 `w_1600` 或原图；数据库只存原图 URL |
| 防抖动 | 用 `media.width/height` 计算 `aspect-ratio` 占位，图片加载前后高度稳定 |
| 分批加载 | 首屏 20–30 张，滚动到底部 `IntersectionObserver` 继续加载下一页（服务端 `GET /api/media?group=gallery&page=2&limit=24` 或 SSR 分页） |
| 交互 | 分类筛选（沿用新闻筛选样式）、点击灯箱大图 + 左右切换 + Esc 关闭、键盘可访问与 `aria-label` |
| 性能 | 全部 `loading="lazy"` + CDN 强缓存（`Cache-Control: public, max-age=31536000, immutable`），上百张图不影响首屏 |
| 位置 | 可作为首页独立「产品图库」区块，也可嵌在各产品详情页的「应用实拍」区块 |

---

## 8. 需要改动的文件清单

| 文件 | 变更 |
| --- | --- |
| `backend/db/migrations/002_media.sql` | 新增 `media`、`categories` 表与 `products` 扩展列（可回滚 DDL） |
| `backend/repositories/category.repo.js` | 分类树递归查询、按任一祖先聚合产品、分类 CRUD 与排序 |
| `backend/db/seed-data.js` | 补 `slug` / `cover_url` / `summary` / `specs` / `detail_blocks` 示例；常量增加媒体分组与 MIME 白名单 |
| `backend/repositories/media.repo.js` | 新增媒体 CRUD 与分页查询 |
| `backend/repositories/site.repo.js` | `getSite()` 与 `insertProducts` 适配新字段；避免 N+1（批量查询） |
| `backend/services/media.service.js` | 签名直传签发、上传登记、删除编排；输入校验与大小限制 |
| `backend/services/site.service.js` | `validateProducts` 扩展新字段与 `slug` 唯一性 |
| `backend/controllers/api.controller.js` / `backend/router.js` | 新增媒体接口与 `/products/:slug` 页面路由 |
| `backend/render.js` | 新增 `renderProductPage()`；首页产品卡/轮播卡增加详情链接与封面图；图片属性补齐 |
| `dib-website.html` / `dib-website.static.html` | 首页产品区增加图片与详情入口；媒体相关样式遵循 DESIGN.md |
| `dib-product.html` | 新增产品详情页模板 |
| `public/admin.html` / `admin.css` / `admin.js` | 新增「媒体库」栏目、上传控件与图片选择器；产品/新闻编辑器接入封面与图集 |
| `backend/config.js` / `.env.example` | 新增 OSS 配置项（`OSS_REGION / OSS_BUCKET / OSS_CDN_DOMAIN / OSS_ROLE_ARN / OSS_MAX_UPLOAD_BYTES`），全部走环境变量，密钥不入库 |
| `docs/API.md` / `TECHNICAL.md` / `DESIGN.md` | 补媒体接口、表结构、媒体组件规范与上传安全约束 |

---

## 9. 性能与成本影响

- **应用服务器**：图片流量由 CDN 直接承接，Node 只处理 HTML 与 API，2 核 2 GB 仍可长期承载。
- **数据库**：`media` 表每行几百字节，1 万张图约几 MB；查询走索引，几乎无压力。
- **首屏**：瀑布流缩略图 + 懒加载 + 分批加载，首屏只拉 20–30 张 WebP 小图，不影响页面打开速度。
- **维护**：OSS 多副本存储，无需自己备份图片文件；只需常规备份 MySQL（`media` 表记录）与 `session.key`。

---

## 10. 分阶段实施建议

| 阶段 | 内容 | 交付物 |
| --- | --- | --- |
| **Phase 1 · 媒体底座** | OSS 配置 + `media` 表 + 签名直传接口 + 后台媒体库（上传/预览/分组/删除） | 后台可上传管理图片，数据库存 URL |
| **Phase 2 · 产品详情页与分类树** | `categories` 自关联表 + `products` 扩展字段（含 `category_id / price / unit`）+ `/products` 列表页与 `/products/:slug` 详情页 + 后台分类树与产品编辑 | 任意层级分类浏览、完整路径面包屑、每个产品有独立可分享可收录的详情页与价格展示 |
| **Phase 3 · 瀑布流与图库** | 首页/详情页瀑布流区块 + 分类筛选 + 懒加载 + 灯箱 | 大量产品图片以瀑布流展示，体验流畅 |

每个阶段都可独立上线与验收，不阻塞当前官网运行；所有新增视觉元素须遵守 [DESIGN.md](./DESIGN.md)，后端改动须遵守 [TECHNICAL.md](./TECHNICAL.md) 第 10、14 节约束。
