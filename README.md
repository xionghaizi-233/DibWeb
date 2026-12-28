# DIB 帝博生物 · 官网 + 内容后台 + API

单仓多包（npm workspaces），三端职责与部署完全分离：官网只做展示、后台只管内容、API 只输出 JSON。

```
apps/
  api/      Node.js 内容 API（mysql2 + 自建轻量 HTTP 层）——只提供 /api/** 与 /uploads/**
  site/     Nuxt 3 官网（SSR，SEO 友好）——页面、sitemap.xml、robots.txt
  admin/    内容管理后台（Vue 3 + Vite SPA）——构建产物为纯静态文件
packages/
  shared/   三端共用的枚举、字段映射与接口路径（@dib/shared）
deploy/     Nginx 同域分流配置、Dockerfile、docker-compose
docs/       接口、设计、技术说明
```

## 环境准备

```bash
node -v            # 需要 >= 22.5
npm install        # 一次性安装全部 workspace 依赖
cp .env.example .env   # 填 DB 密码；生产环境再填 PUBLIC_ORIGIN / TRUST_PROXY
```

## 本地开发（一条命令）

```bash
npm run dev          # 同时拉起接口 + 官网 + 后台，日志带 [api]/[site]/[admin] 前缀
```

| 服务 | 地址 | 说明 |
| --- | --- | --- |
| 接口 | http://127.0.0.1:3000 | JSON API + `/uploads`，保存代码自动重启 |
| 官网 | http://localhost:3001 | Nuxt SSR，`/api` 与 `/uploads` 由 Nitro 代理到 3000 |
| 后台 | http://localhost:5173/admin/ | Vue SPA，Vite 代理 `/api`、`/uploads` |

`Ctrl+C` 一次停止全部。需要单独调试某个服务时仍可用 `npm run dev:api` / `dev:site` / `dev:admin`。

开发态用代理而不是跨域请求，所以后台的 `HttpOnly + SameSite=Strict` 会话 Cookie 与生产一致。
后台保存后官网即时生效：接口任何写操作成功都会清掉站点数据缓存，官网页面不做页面级整页缓存。

## 构建与运行

```bash
npm run build                 # 官网 + 后台
npm run start:api             # API（生产建议 NODE_ENV=production）
npm run start:site            # Nuxt 产物（apps/site/.output）
# 后台为静态文件：apps/admin/dist → 由 Nginx 挂到 /admin/
```

## 数据库

```bash
npm run migrate               # 执行 apps/api/src/db/migrations
npm run db:start              # 仅 Windows 开发：拉起项目内置便携版 MySQL
npm run seed:dictionary       # 初始化目录字典/品牌等基础数据（幂等）
```

生产环境请显式执行迁移，并设置 `AUTO_LOCAL_MYSQL=0`、`SEED_DEMO_ON_BOOT=0`，
避免启动时自动拉起本地 MySQL 或灌入演示数据。

## 质量保障

```bash
npm test          # 纯函数单测（node:test），不依赖数据库
npm run test:e2e  # 接口冒烟（需 API 已启动；生产环境会拒绝运行）
npm run lint      # ESLint 扁平配置
npm run format    # Prettier
```

CI 见 `.github/workflows/ci.yml`：安装 → lint → 单测 → 构建官网与后台。

## 部署

- 同域分流（推荐）：`/` → 官网(3001)，`/admin/` → 后台静态，`/api`、`/uploads` → API(3000)，
  配置见 `deploy/nginx.conf`。
- 容器化：`cp .env.example .env` 后执行 `docker compose -f deploy/docker-compose.yml up -d --build`。
- 上线前检查：HTTPS 证书、`PUBLIC_ORIGIN`、`TRUST_PROXY=1`（真实 IP 与限流依赖它）、
  `data/` 目录持久化与备份（上传文件 + `session.key`）。

## 与 v3 的主要差异

| 项 | v3（单体） | v4（当前） |
| --- | --- | --- |
| 页面渲染 | API 进程读 HTML 模板注入 JSON | Nuxt 3 SSR，产品/新闻各有独立 URL |
| 前端依赖 | Google Fonts + 3 个海外 CDN | 全部本地打包，无外链 |
| 后台产物 | 写进 `backend/public/admin-dist` | 输出到 `apps/admin/dist`，独立部署 |
| 数据读取 | 每次请求串行查 ~20 张表 | 进程内缓存（写操作即时失效）+ 页面不整页缓存，保存即见 |
| 安全 | 畸形 URL 可打崩进程；限流取到的是代理 IP | 400 兜底 + 进程级兜底；支持可信代理解析真实 IP |
