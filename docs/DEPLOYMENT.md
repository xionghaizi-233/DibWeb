# DIB 帝博生物官网 · 部署上线方案与改造清单

> **【v4 重要提示 · 请先读这段】**
> 项目已从「单体 Node 进程（API + 官网渲染 + 后台静态托管）」重构为单仓多端的分离结构：
> `apps/api`（纯 JSON 接口）、`apps/site`（Nuxt 3 SSR 官网）、`apps/admin`（Vue 3 后台）、
> `deploy/`（Nginx 与容器化配置）。**本文档 3.x 章节中提到的 `dib-website.html`、
> `public/admin.*`、`backend/index.js` 等路径已不存在，v3 单体实现已整体下线**。
> 现行开发、构建、部署命令以根目录 [README.md](../README.md) 为准，
> 生产环境落地配置请直接使用 `deploy/nginx.conf`、`deploy/docker-compose.yml`。
> 下方内容保留作为方案对比与上线检查项的参考。

> 版本：2.0 · 最后更新：2026-12-25 · 适用：`dib-bio-cms@3.0.0`
> 配套：[TECHNICAL.md](./TECHNICAL.md)（架构与工程约束）· [DESIGN.md](./DESIGN.md)（视觉规范）· [API.md](./API.md)（接口规范）· [ROADMAP.md](./ROADMAP.md)（产品详情页与媒体能力方案）

> **v3.0 目录与架构提示**：项目已按「前端归前端、后端归后端」整理，历史文件（初代单页 `dib-website*.html`、原生后台 `public/admin.*`、静态原型 `static-site/`、旧迁移/埋点脚本）已删除。当前官网为 `frontend/site/pages/` 10 个多页面 + `frontend/site/assets/` 共享资源，后台为 Vue 3 + Vite（`frontend/admin/` → `backend/public/admin-dist/`，托管于 `/admin`），数据库 18 张表（新增 `categories / documents / media / solutions / gallery`）。下文中仍提到 `dib-website.html`、`public/admin.html|css|js`、`server/` 的条目均为 v1/v2 历史改造记录，对应现行文件 `frontend/site/pages/*.html`、`frontend/site/assets/site.css`、`frontend/admin/src/styles.css`、`backend/`；媒体库已采用本地 `data/uploads` 方案，图片 URL 存数据库，后续可平滑迁至 OSS。发版前必须执行 `npm run admin:build`。

---

## 1. 项目体量评估

| 维度 | 现状 | 对部署的影响 |
| --- | --- | --- |
| 应用形态 | 单 Node.js 常驻进程（`node:http`），服务端实时渲染 10 页官网 + Vue 3 后台 SPA | 不需要 Kubernetes、消息队列或复杂微服务；一台轻量服务器即可 |
| 数据规模 | MySQL 18 张表，当前 28 分类节点 / 17 产品 / 6 资料 / 4 方案 / 6 图库 / 3 新闻 / 27 品控点 / 6 资质 | 数据库负载极低，1–2 GB 内存绰绰有余 |
| 内容类型 | 企业展示官网 + 低频内容更新 + 咨询表单 | 读多写少，日 PV 预估数千至一两万，单机完全承载 |
| 认证 | 单管理员，scrypt + HMAC 签名 HttpOnly Cookie，`session.key` 落盘 | 会话密钥必须持久化；多实例需共享同一密钥 |
| 实时能力 | 无 WebSocket / SSE | 无需长连接与 sticky session |
| 文件存储 | Logo 以 base64 存 `site_settings.data` JSON（约 30 KB），无独立上传目录 | 暂不需要对象存储，但 HTML 响应体积偏大 |
| 外部依赖 | 9 个前端 CDN + Google Fonts（详见第 3 节） | **国内访问稳定性与生产合规性风险**，上线前建议本地化 |
| 限流 | 进程内 Map，按 `req.socket.remoteAddress` 计数 | 反代后所有请求 IP 都是 `127.0.0.1`，**必须修复** |
| 数据库运行 | 便携版 MySQL 8.4（`ensureMySqlRunning()` 自动拉起，端口 3307，ASCII 目录联接） | 仅适用于本地开发，生产应改用线上 MySQL 并关闭自动拉起 |

**体量结论**：这是一个**轻量级内容型全栈站**，推荐「轻量云服务器 + Nginx + HTTPS + 线上 MySQL（同机容器或云 RDS）+ 进程守护」的单机架构，月成本可控、运维简单，后续再按需演进。

---

## 2. 主流部署方案对比与推荐

| 方案 | 组成 | 适配度 | 优点 | 主要代价 |
| --- | --- | --- | --- | --- |
| **A. 轻量 VPS + Nginx + 线上 MySQL（推荐）** | 腾讯云/阿里云轻量应用服务器 2核2–4G + Docker Compose 或 PM2 + Nginx + Let's Encrypt HTTPS + MySQL 8.4（同机容器或云 RDS） | ★★★★★ | 与现有架构零冲突、成本可控、可控性强、备案与域名解析 straightforward | 需自行维护系统、证书续期与备份 |
| **B. 云 RDS + 轻量 VPS（进阶推荐）** | 同 A，但数据库改用云厂商托管 MySQL（基础版） | ★★★★☆ | 自动备份、故障切换、免维护数据库，数据与计算分离便于扩容 | 数据库费用更高，网络需配置内网/VPC |
| **C. Serverless / PaaS** | 云函数 + 云数据库 / Vercel + PlanetScale 等 | ★★☆☆☆ | 免运维、按量计费 | 现有常驻进程、连接池、进程内限流、`session.key` 文件与本地自动拉起均需大改；冷启动影响体验；**不建议当前采用** |
| **D. 官网静态化 + 后台独立部署** | 后台改内容时生成静态官网发布到 CDN / 对象存储 | ★★★☆☆ | 官网访问性能与抗流量能力最佳、攻击面小 | 需引入构建与发布流程，失去「保存即实时生效」的简单模型；适合日 PV 上万后再演进 |

### 推荐架构（方案 A）

```text
访客浏览器
   │  https://www.dib-bio.com（ICP 备案域名）
   ▼
DNS 解析 → 云服务器公网 IP
   │  443 (TLS) / 80 (跳转 443)
   ▼
Nginx（反向代理 + 静态缓存 + 安全头 + HTTP/2）
   │  proxy_pass http://127.0.0.1:3000
   ▼
Node.js 服务（HOST=127.0.0.1，NODE_ENV=production）
   │  MySQL 连接池 / 事务
   ▼
MySQL 8.4（同机 Docker 内网 3306，或云 RDS 内网地址）
   └── 定时 mysqldump 备份 + 异地存储
```

> **常见疑问：为什么配置里会出现 `127.0.0.1:3000`？**
> `127.0.0.1` 是**回环地址**，在服务器上指的是「这台服务器自己」，不是「你本地的电脑」，也不会成为网站域名。访客浏览器始终访问 `https://你的域名`，由 Nginx 在服务器内部把请求转发给只监听本机 `127.0.0.1:3000` 的 Node 进程。这个端口不对公网开放，好处是：① 用户永远看不到内部端口；② 外部无法绕过 Nginx 直接打应用；③ HTTPS 证书、HTTP/2、gzip、静态缓存、真实 IP 解析统一由 Nginx 处理。若用 Docker Compose，等价写法是 `proxy_pass http://app:3000`，同样是容器内网地址，原理一致。

**资源建议**：2 核 2 GB（起步）或 2 核 4 GB（更从容）、系统盘 40–60 GB、带宽 3–5 Mbps；MySQL `innodb_buffer_pool_size` 128–256 MB；Node 常驻内存约 60–100 MB。

**域名与备案**：
- 购买 `.com` / `.cn` 域名，解析 A 记录到服务器公网 IP（可加 `www` 与根域两条）。
- **若服务器在中国大陆**：必须完成工信部 ICP 备案（域名备案 + 网站备案，通常需 1–3 周），备案通过后把备案号填入后台 `settings.icp` 与 `settings.icpUrl`，并在页脚展示。未备案域名无法用大陆服务器对外提供 HTTP 服务。
- **若暂不备案**：可选中国香港或海外机房部署，无需大陆 ICP 备案，但需自行评估访问速度、数据合规与支付/邮件等配套服务可用性。

> 价格与套餐随云厂商调整，请以腾讯云 / 阿里云实时报价为准；正式采购前确认带宽计费方式（按固定带宽或按流量）。

---

## 3. 上线前必须修改的文件与配置（逐项清单）

优先级：**P0 = 不改则无法上线或存在严重功能/安全故障**；**P1 = 强烈建议，影响稳定性、性能与合规**；**P2 = 可选优化**。

### 3.1 总览表

| # | 文件 / 配置项 | 优先级 | 现状 | 上线需要做什么 |
| --- | --- | --- | --- | --- |
| 1 | `.env` | **P0** | 指向便携版 MySQL 3307、明文本地配置 | 改为线上 MySQL 地址/账号/强密码/3306，`NODE_ENV=production`，`DATA_DIR` 指向持久化目录 |
| 2 | `backend/middleware/http.js` | **P0** | `sameOriginGuard` 严格比对 `Origin === http(s)://Host`；限流取 `req.socket.remoteAddress` | 反代 `Host`/`X-Forwarded-Proto` 透传或改 `PUBLIC_ORIGIN` 白名单；解析可信代理传递的真实客户端 IP；补 HSTS |
| 3 | `dib-website.html` | **P0/P1** | Tailwind Play CDN + Google Fonts + 7 个国外 JS/CSS CDN | 生产禁用 Play CDN，改为本地构建 CSS；字体与动画库本地化或换国内可用源；Logo 改静态文件引用 |
| 4 | `public/admin.html` | **P1** | Google Fonts 外链 | 字体本地化，与官网统一 |
| 5 | `backend/middleware/auth.js` | **P0** | `Secure` 仅在 `NODE_ENV=production` 生效；`session.key` 读文件 | 必须全程 HTTPS；`session.key` 持久化到卷，多实例改环境变量 `SESSION_SECRET`；可选 `__Host-` Cookie 前缀 |
| 6 | `backend/db/connection.js` | **P1** | `allowPublicKeyRetrieval` 仅本地开启；`ensureMySqlRunning()` 自动拉起 3307 便携版 | 线上显式关闭本地自动拉起；按需配置 MySQL TLS；调整连接池与超时 |
| 7 | `backend/config.js` | **P1** | 无 `PUBLIC_ORIGIN` / `TRUST_PROXY` / `SESSION_SECRET`；未强制生产环境校验 | 新增生产配置项并启动时校验；生产拒绝占位密码 |
| 8 | `backend/services/auth.service.js`、`inquiry.service.js` | **P1** | 登录/咨询限流为进程内 Map，重启清零 | 单机保持即可，但需配合 #2 的真实 IP；多实例改 Redis/MySQL 存储 |
| 9 | `backend/index.js` | **P1** | 监听 `HOST:PORT`，已有 SIGINT/SIGTERM 优雅停机 | 容器/守护进程确保 `SIGTERM` 直达 Node；启动前检查数据库连通性 |
| 10 | `backend/render.js` | **P2** | 模板进程内缓存，注入配置含 base64 Logo | 发版后重启服务；可加 mtime 热重载；Logo 改 URL 后响应体积显著下降 |
| 11 | `.env.example` | **P1** | 仅本地开发变量 | 补充 `PUBLIC_ORIGIN`、`TRUST_PROXY`、`SESSION_SECRET`、`DB_SSL` 等占位项 |
| 12 | `.gitignore` / `.dockerignore` | **P1** | 已忽略 `.env`、`.runtime`、`data/` | 新增 `.dockerignore` 排除 `node_modules`、`.runtime`、旧 SQLite 与日志 |
| 13 | `package.json` | **P2** | 仅有本地启动/迁移/测试脚本 | 可加 `start:prod`、`docker:up/down/logs`、`db:backup` |
| 14 | 新增 `Dockerfile` / `docker-compose.yml` / `deploy/nginx.conf` | **P1** | 无 | 容器化 Node + MySQL + Nginx，一键编排与重启策略 |
| 15 | 后台内容与备案（数据库数据） | **P0** | 电话/邮箱/ICP 为占位示例，统计与新闻为示例 | 首次初始化管理员强密码；填真实联系方式、备案号、Logo、产品、新闻与统计 |

### 3.2 逐项详细说明

#### ① `.env`（P0，不提交代码库）

```dotenv
NODE_ENV=production
PORT=3000
HOST=127.0.0.1            # 有 Nginx 反代时只监听本机；容器内可设 0.0.0.0 但不映射公网端口
PUBLIC_ORIGIN=https://www.dib-bio.com
TRUST_PROXY=1             # 仅当确认前方只有可信 Nginx 时开启
SESSION_SECRET=<32字节以上随机串>   # 可选：替代 session.key 文件，便于多实例共享
DB_HOST=127.0.0.1         # 或云 RDS 内网地址
DB_PORT=3306
DB_USER=dib_app
DB_PASSWORD=<线上强密码>
DB_NAME=dib_bio
DB_POOL_LIMIT=10
DB_SSL=false              # RDS 要求 TLS 时设 true 并配置 CA
DATA_DIR=/app/data        # 挂载持久化卷，存放 session.key
LOG_LEVEL=info
SESSION_TTL_HOURS=24
MAX_BODY_BYTES=262144
```

必改原因：当前 `.env` 指向 `127.0.0.1:3307` 便携版实例；`NODE_ENV` 未设导致 `Secure` Cookie 不生效；默认 `HOST=127.0.0.1` 在容器里会导致外部无法访问容器端口。

#### ② `backend/middleware/http.js`（P0，两个真实故障点）

1. **限流 IP 失真**：`sameOriginGuard` 与 `api.controller.js` 中客户端 IP 取自 `req.socket.remoteAddress`。经 Nginx 反代后该值恒为 `127.0.0.1`，所有访客共享「10 分钟 10 次咨询」与「10 分钟 8 次登录」额度，会导致正常客户被 429。需新增可信代理 IP 解析函数，读取 `X-Forwarded-For` 首个 IP（仅当 `TRUST_PROXY=1` 时信任），并把它传给 `loginAdmin` / `submitInquiry`。
2. **Origin 校验适配反代**：`sameOriginGuard` 目前要求 `Origin === http(s)://${req.headers.host}`。Nginx 必须设置 `proxy_set_header Host $host;` 与 `proxy_set_header X-Forwarded-Proto $scheme;`，使浏览器 `Origin: https://www.dib-bio.com` 与 Node 看到的 `Host: www.dib-bio.com` 匹配；更稳妥的做法是在配置中增加 `PUBLIC_ORIGIN` 白名单，对生产环境直接校验该值。
3. 建议补 `Strict-Transport-Security: max-age=31536000; includeSubDomains` 安全头；`serveStatic` 对 `admin.html / admin.js / admin.css` 改为 `no-cache`，避免发版后后台旧脚本缓存。

#### ③ `dib-website.html`（P0/P1，外部依赖与生产合规）

当前引用的外部资源：

| 资源 | 地址 | 上线风险 |
| --- | --- | --- |
| Tailwind Play CDN | `https://cdn.tailwindcss.com/3.4.16` | 官方明确**不推荐生产使用**：浏览器端实时编译、首屏闪动、体积大、依赖外网 |
| Google Fonts | `fonts.googleapis.com` / `fonts.gstatic.com` | 中国大陆访问不稳定或不可达 |
| Swiper 11 CSS/JS | `cdn.jsdelivr.net` | 国内偶发慢/不可达 |
| GSAP + ScrollTrigger | `cdn.jsdelivr.net` | 同上 |
| anime.js / typed.js | `cdn.jsdelivr.net` | 同上 |
| animate.css | `cdnjs.cloudflare.com` | 同上 |

**改造建议（按优先级）**：
- **P0**：把 Tailwind Play CDN 改为构建产物 CSS——用 `tailwindcss@3` CLI 扫描 `dib-website.html` 与 `public/admin.js` 生成 `frontend/site/assets/app.css`，并在模板 `<head>` 引入；`tailwind.config` 的 7 色令牌同步到 `tailwind.config.js`（**注意与 DESIGN.md 第 2 节保持一致**）。
- **P1**：将 Swiper / GSAP / anime.js / typed.js / animate.css 下载到 `frontend/site/assets/vendor/`，改成本地相对路径并带版本号（`?v=2.0.0`）；字体自托管 woff2 或优雅回退系统字体栈。
- **P1**：Logo 从 base64 改为 `/uploads/logo.png`（后台上传落盘并持久化卷），可把每次首页 HTML 体积从约 245 KB 降到约 210 KB 以下，并让浏览器缓存图片。

> 若坚持当前「单文件可独立打开」的开发体验，可保留 `dib-website.static.html` 作为本地预览备份，线上模板则使用本地化资源版本。

#### ④ `backend/middleware/auth.js` 与 `backend/config.js`（P0/P1，会话与生产配置）

- `NODE_ENV=production` 时 Cookie 已自动加 `Secure`，**前提是全站 HTTPS**；若 HTTP 访问，浏览器将拒绝保存 `dib_admin_session`，后台无法登录。
- `session.key` 在 `DATA_DIR` 下首次生成，必须挂载持久化卷；容器重建或迁移服务器时若丢失，所有管理员登录态失效。多实例部署时改用 `SESSION_SECRET` 环境变量统一注入。
- 可在 `config.js` 中增加启动校验：`NODE_ENV=production` 时拒绝 `DB_PASSWORD` 为占位值、要求 `PUBLIC_ORIGIN` 为 `https://`、要求 `SESSION_SECRET` 或可写 `DATA_DIR`。
- 生产建议 Cookie 名改为 `__Host-dib_admin_session`（强制 Secure + Path=/ + 无 Domain，浏览器级防子域覆盖）。

#### ⑤ `backend/db/connection.js`（P1，线上数据库接入）

- `ensureMySqlRunning()` 仅在 `DB_PORT===3307 && host∈{127.0.0.1,localhost}` 时尝试拉起便携版；线上 3306/RDS 不会触发，但建议增加显式开关 `LOCAL_MYSQL_RUNTIME=false` 彻底禁用。
- `allowPublicKeyRetrieval` 当前仅本地 host 开启；云 RDS 若强制 TLS，需在 `mysql.createPool` 中增加 `ssl: { ca: fs.readFileSync(...) }` 并关闭公钥检索。
- 连接池 `connectionLimit` 按数据库规格调整（起步 10 足够）；可补 `connectTimeout` / `idleTimeout` 防止连接泄漏。

#### ⑥ 新增部署文件（P1）

| 文件 | 作用 |
| --- | --- |
| `Dockerfile` | 基于 `node:22-alpine`，安装 `mysql2` 生产依赖，非 root 用户运行，`CMD ["node","backend/index.js"]` 保证 `SIGTERM` 直达 |
| `docker-compose.yml` | 编排 `app`（Node）、`db`（mysql:8.4，健康检查、命名卷）、`nginx`（80/443 映射、证书卷）；`restart: unless-stopped` |
| `deploy/nginx.conf` | HTTP→HTTPS 跳转、TLS 证书、`proxy_pass http://app:3000`、透传 `Host` / `X-Forwarded-For` / `X-Forwarded-Proto`、gzip、静态缓存、限流 |
| `.dockerignore` | 排除 `node_modules`、`.runtime`、`.env`、`data/*.db`、日志 |

---

## 4. 推荐落地步骤

### Step 1：域名与服务器
1. 购买域名并实名认证；购买轻量云服务器（2核2–4G，大陆机房需ICP备案）。
2. 域名解析 A 记录 `@` 与 `www` 到服务器公网 IP。
3. 提交 ICP 备案（大陆机房），备案期间可先用临时域名或内网联调。

### Step 2：线上 MySQL 与数据迁移
1. 在同机 Docker 启动 MySQL 8.4（推荐）或开通云 RDS MySQL 8.4/8.0，创建 `dib_bio` 库与 `dib_app` 账号（仅授权该库，强密码）。
2. 在服务器拉取项目代码，配置 `.env`（见 3.2 ①）。
3. 执行 `npm run migrate` 建表；用 `mysqldump` 从本地导出并导入线上库：
   ```bash
   mysqldump -h 127.0.0.1 -P 3307 -u dib_app -p dib_bio > dib_bio.sql
   mysql -h <线上地址> -P 3306 -u dib_app -p dib_bio < dib_bio.sql
   ```
   > 若线上是全新库且不需要保留开发期数据，可直接 `npm run migrate && npm run seed` 写入初始内容。
4. 保存 `session.key` 到持久化路径（或改用 `SESSION_SECRET`）。

### Step 3：代码与配置改造
按第 3 节清单逐项完成 P0、P1 改造；尤其确认 Tailwind 生产 CSS、真实 IP 解析、Origin/HTTPS 与 CDN 本地化。

### Step 4：Nginx、HTTPS 与进程守护
1. 安装 Nginx 与 certbot，申请 Let's Encrypt 免费证书并配置自动续期。
2. Nginx 关键配置示例：
   ```nginx
   server {
       listen 80;
       server_name dib-bio.com www.dib-bio.com;
       return 301 https://$host$request_uri;
   }
   server {
       listen 443 ssl http2;
       server_name dib-bio.com www.dib-bio.com;
       ssl_certificate     /etc/letsencrypt/live/dib-bio.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/dib-bio.com/privkey.pem;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_set_header Host              $host;
           proxy_set_header X-Real-IP         $remote_addr;
           proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_read_timeout 30s;
       }
       location ~* \.(js|css|png|svg|woff2)$ {
           proxy_pass http://127.0.0.1:3000;
           expires 7d;
           add_header Cache-Control "public, max-age=604800";
       }
   }
   ```
3. Node 进程用 systemd 或 Docker `restart: unless-stopped` 守护；确保 `SIGTERM` 能触发 `backend/index.js` 的优雅停机。

### Step 5：后台初始化与真实内容
1. 访问 `https://www.dib-bio.com/admin`，初始化管理员账号（强密码，建议开启服务器防火墙只放行 80/443/SSH）。
2. 在站点设置中补全：品牌 Logo、咨询电话与 `tel:` 链接、业务/技术支持邮箱、地址、**ICP 备案号与备案查询链接**、版权文案。
3. 替换示例统计数字、产品详情、资质与新闻稿件。

### Step 6：验证与备份
1. 执行 `npm test`（如测试脚本指向线上库，注意它使用 `config.host/port`，应确保连的是目标环境或在隔离环境执行）。
2. 浏览器实测：HTTPS 跳转、首页动态渲染、轮播与导航交互、后台登录/保存/前台刷新生效、咨询表单提交与后台查收。
3. 配置每日 `mysqldump` 定时备份并异地保存；备份清单包含：数据库、`DATA_DIR/session.key`、`.env`、`deploy/nginx.conf` 与证书目录。
4. 配置 `/health` 监控与服务器基础告警（CPU、内存、磁盘、证书到期）。

---

## 5. 上线验收清单

- [ ] 域名解析生效、HTTP 自动跳转 HTTPS、证书有效且自动续期
- [ ] 页面无混合内容告警，所有外链资源（字体/JS/CSS）在国内网络稳定加载
- [ ] `/health`、`/ready` 返回 200；首页由线上 MySQL 动态渲染，无绑定标记残留
- [ ] 后台初始化完成，登录、保存、实时预览、咨询处理全链路正常
- [ ] 跨站写请求返回 403，未登录访问受保护接口返回 401
- [ ] 反代下不同 IP 的咨询提交限流互不影响（真实 IP 生效）
- [ ] 页脚展示真实 ICP 备案号并可跳转工信部查询页
- [ ] 每天自动备份数据库与密钥，且做过一次恢复演练
- [ ] 服务器仅开放 80/443/SSH，禁用数据库公网端口

---

## 6. 回滚与后续演进

**回滚**：发版前保留上一版镜像/代码目录与数据库快照；出现问题时切回旧容器或旧 git tag，并恢复对应数据库备份。注意 `session.key` 必须一并回滚，否则已登录管理员会掉线。

**演进路线**：
1. **日 PV < 1 万**：单机 + 同机 MySQL 容器，按本文档运行即可。
2. **需要更高可用性**：数据库迁至云 RDS（自动备份 + 主从），应用仍单机或双机 + 共享 `SESSION_SECRET`，限流迁至 Redis。
3. **流量增长 / 编辑频繁**：官网改为「后台保存时静态生成 + CDN」，把读流量从 Node/MySQL 剥离；后台保持独立动态服务。
4. **媒体文件增多**：Logo 与图片迁至对象存储（COS/OSS）+ CDN，数据库只存 URL。

---

## 7. 图片存储与性能容量评估

### 7.1 当前项目的图片能力（实测核查）

| 检查项 | 现状 |
| --- | --- |
| 图片上传接口 | **无**。只有后台「站点设置 → Logo」一个 `<input type="file">`，由 `FileReader.readAsDataURL()` 在浏览器转成 base64，随 `PUT /api/site/settings` 写入 MySQL 的 `site_settings.data` JSON |
| `mediaUrl()` 校验 | 已允许 `data:image/*;base64`、`https://` 链接、`/uploads/...` 站内路径（上限 200 万字符 ≈ 1.5 MB），但**后两者没有配套落盘与服务** |
| `/uploads` 静态服务 | **无**。`serveStatic()` 只读 `public/`，不存在上传目录 |
| 数据库图片字段 | 仅 `settings.logo`；`products` / `news` 表中没有图片 URL 字段 |
| 实测体积 | 首页 HTML **254,917 字节（约 249 KB）**；Logo base64 43,626 字符（约 32 KB），在导航、页脚、`window.__DIB_CONFIG__` 中重复出现 3 次，约占 96 KB；`site_settings` JSON 共 44,472 字符 |
| 内容量 | 4 统计 / 4 产品 / 4 优势 / 3 流程 / 3 进度环 / 6 资质 / 3 新闻 / 27 品控点；`getSite()` 每次执行 9 条轻量 SELECT |

**结论**：当前项目**不能直接承载"一大批图片"**。强行把多张图片以 base64 塞进 JSON 会导致：首页 HTML 迅速膨胀到数 MB、MySQL JSON 列与每次请求全量传输、浏览器缓存失效（图片无法独立缓存）、后台保存变慢。

### 7.2 图片存储方案对比

| 方案 | 做法 | 适配个人维护 | 建议 |
| --- | --- | --- | --- |
| **A. 阿里云 OSS + CDN（推荐）** | 开通 OSS 私有/公共读 Bucket + CDN，后台直传或服务端签名上传，数据库只存 URL | ★★★★★ 无需管磁盘、带宽、扩容，自带图片缩放/WebP，月成本通常很低 | **图片量大或长期维护首选** |
| **B. 服务器本地磁盘 + Nginx 直出** | 新增 `POST /api/media/upload`（需引入 `busboy` 解析 multipart），落盘到 `data/uploads`（挂载数据盘），Nginx 配 `location /uploads/` 直接服务并缓存，数据库存 `/uploads/xxx.webp` | ★★★☆☆ 要自己管磁盘容量、备份、防覆盖 | 图片几百张以内、想省一个对象存储时可用 |
| **C. 外链图床** | 后台直接填 `https://` 图片 URL | ★★★☆☆ 依赖第三方稳定性与合规，不可控 | 仅临时过渡 |

> 无论选哪种，都应遵守：**数据库只存 URL，不存图片二进制/base64**；Logo 也建议一并迁出，可立即把首页 HTML 从约 249 KB 降到约 155 KB。

### 7.3 已落地的媒体底座（方案 B：本地磁盘 + Node 直出）

v3.0 已完成并上线以下能力，**无需再引入 `busboy`**：

1. **数据库**：`002_catalog.sql` 新增 `media` 表与 `categories / documents / solutions / gallery`，`products` 扩展 `slug / price / unit / specs / views / l1/l2/l3`；图片仅存 `/uploads/MED-xxx.<ext>` URL。
2. **服务端**：`POST /api/media/upload` 接收 JSON base64（PNG/JPEG/WebP/GIF/SVG，≤5 MB，SVG 禁脚本），落盘 `data/uploads/` 并登记 `media` 表；`DELETE /api/media/:id` 同步删文件与记录；`GET /uploads/*` 提供静态访问（生产可由 Nginx `location /uploads/` 直出并缓存）。
3. **后台**：Vue 后台「媒体库」栏目支持多图上传、网格预览、复制 URL、删除；站点设置 Logo 也走此上传接口。
4. **后续可选升级**：图片量上百或需要缩略图/WebP 时，再切 OSS + CDN——只需替换上传接口实现与 URL 域名白名单，数据库结构与前台无需推倒重来；前端应补充 `<img loading="lazy" decoding="async" width height>` 与图库懒加载。

### 7.4 性能容量评估

| 资源 / 指标 | 评估 |
| --- | --- |
| 服务器配置 | **2 核 2 GB + 40–60 GB 系统盘 + 3–5 Mbps 带宽**即可起步；若图片存本地，另挂数据盘（按单图 200 KB 估算，1 万张约 2 GB） |
| 服务端 CPU / 内存 | 单次首页 = 9 条本地回环 SQL（合计 < 5 ms）+ 约 250 KB 模板字符串替换（数 ms）；Node 常驻约 60–100 MB，单进程轻松承载每秒数十次请求，企业官网远达不到瓶颈 |
| 数据库 | 18 张表、当前数据量约 1–2 MB；单机 MySQL 8.4 内存分配 128–256 MB 足够，个人维护只需关注每日备份（含 `data/uploads`）与磁盘余量 |
| 真正瓶颈 | **前端加载**：9 个国外 CDN + Google Fonts + Tailwind Play CDN 运行时编译，国内首屏可能需 2–5 秒；以及 base64 Logo 重复传输。这些问题与服务器性能无关，按第 3 节 P0/P1 本地化后即可明显改善 |
| 优化后预期 | Tailwind 构建 CSS + 资源本地化 + Logo 改静态 URL 后，首页 HTML 约 150 KB，配合 Nginx gzip 与缓存，国内首屏可稳定在 1 秒内 |
| 什么时候需要升配 | 日 PV > 5 万、并发编辑频繁、或图片全部本地直出且带宽打满时，再考虑 4 核 4 G、云 RDS 或官网静态化 + CDN |

**个人维护建议**：服务器与数据库都放阿里云单机是可行的，维护动作主要是「系统安全更新 + 每日 `mysqldump` 备份 + 证书自动续期 + 看磁盘余量」；把图片托管到 OSS 能免去最耗心的磁盘与带宽管理。

> 工程与设计约束（令牌、组件、模板标记边界、提交检查清单）见 [TECHNICAL.md](./TECHNICAL.md) 第 10 节与 [DESIGN.md](./DESIGN.md)，部署改造过程中不得破坏这些约束。
