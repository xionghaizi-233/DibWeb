/**
 * ESLint 扁平配置（仅覆盖 Node 侧 JS/ESM 代码）。
 *
 * Vue 单文件组件由 Vite / Nuxt 构建期校验，这里不引入 vue 插件，
 * 避免与 ESLint 9 的 peer 依赖互相牵制；后续若团队统一到 TS，再换 typescript-eslint。
 */
const nuxtGlobals = {
  defineNuxtConfig: 'readonly',
  defineNuxtPlugin: 'readonly',
  defineEventHandler: 'readonly',
  defineProps: 'readonly',
  defineEmits: 'readonly',
  useRuntimeConfig: 'readonly',
  useAsyncData: 'readonly',
  useHead: 'readonly',
  useSeoMeta: 'readonly',
  useRoute: 'readonly',
  useRouter: 'readonly',
  navigateTo: 'readonly',
  createError: 'readonly',
  getRequestHost: 'readonly',
  getRequestProtocol: 'readonly',
  setHeader: 'readonly',
  $fetch: 'readonly',
  ref: 'readonly',
  computed: 'readonly',
  reactive: 'readonly',
  watch: 'readonly',
  watchEffect: 'readonly',
  onMounted: 'readonly',
  onBeforeUnmount: 'readonly',
  document: 'readonly',
  window: 'readonly',
  IntersectionObserver: 'readonly',
  matchMedia: 'readonly',
  requestAnimationFrame: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly'
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.nuxt/**',
      '**/.output/**',
      '**/.runtime/**',
      '**/data/**'
    ]
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        fetch: 'readonly',
        AbortSignal: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        structuredClone: 'readonly',
        document: 'readonly',
        window: 'readonly',
        localStorage: 'readonly',
        performance: 'readonly',
        globalThis: 'readonly'
      }
    },
    linterOptions: { reportUnusedDisableDirectives: true },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-console': 'off',
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'warn',
      'no-var': 'error',
      'no-throw-literal': 'error'
    }
  },
  {
    files: ['apps/site/**/*.js'],
    languageOptions: { globals: nuxtGlobals }
  }
];
