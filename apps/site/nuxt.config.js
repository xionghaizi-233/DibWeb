// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-12-01',
  ssr: true,
  devtools: { enabled: false },
  telemetry: false,

  css: [
    // 自托管字体（替代原站的 Google Fonts CDN，国内可用且不产生外链请求）
    '@fontsource/inter/400.css',
    '@fontsource/inter/500.css',
    '@fontsource/inter/600.css',
    '@fontsource/space-grotesk/500.css',
    '@fontsource/space-grotesk/600.css',
    '@fontsource/space-grotesk/700.css',
    '@fontsource/jetbrains-mono/400.css',
    '@fontsource/jetbrains-mono/500.css',
    // 原站样式与动效样式，逐字节沿用（顺序与原站 <link> 顺序一致）
    '~/assets/css/site.css',
    'swiper/css/bundle',
    'animate.css/animate.min.css',
    '~/assets/css/motion.css',
    // Nuxt 适配层：只放必要的增量样式
    '~/assets/css/overrides.css'
  ],

  runtimeConfig: {
    // 服务端渲染时直接走内网回环地址访问 API（不经过 Nginx，也不额外消耗公网带宽）
    apiInternal: 'http://127.0.0.1:3000',
    public: {
      // 浏览器端访问 API 的前缀：同域部署留空即可
      apiBase: '',
      // 站点对外域名：用于 sitemap / canonical 的绝对地址
      siteUrl: process.env.PUBLIC_ORIGIN || '',
      siteName: '广州帝博生物科技有限公司 | DIB 帝博生物'
    }
  },

  nitro: {
    preset: 'node-server',
    compressPublicAssets: true,
    // 本地开发：把 /api 与 /uploads 代理到 API（同域语义，Cookie 行为与生产一致）
    devProxy: {
      '/api': { target: `${process.env.API_PROXY_TARGET || 'http://127.0.0.1:3000'}/api`, changeOrigin: true },
      '/uploads': { target: `${process.env.API_PROXY_TARGET || 'http://127.0.0.1:3000'}/uploads`, changeOrigin: true }
    }
  },

  // 内容页不做页面级缓存：后台保存后，下一次请求立即是新内容。
  // 数据库压力由 API 的进程内缓存（SITE_CACHE_TTL_MS + 写操作失效）承担，SSR 渲染成本仍在毫秒级。
  routeRules: {
    '/search': { ssr: false }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0A1A3A' }
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]
    }
  },

  vite: {
    build: { chunkSizeWarningLimit: 1200 }
  }
});
