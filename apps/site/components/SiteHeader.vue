<script setup>
/**
 * 全站头部：导航（含产品中心 Mega 面板）、站内搜索面板、移动端菜单。
 * DOM 结构与 class 名逐一对齐原站 assets/site.js 的 renderHeader / renderSearchPanel。
 */
const props = defineProps({
  settings: { type: Object, default: () => ({}) },
  categories: { type: Array, default: () => [] }
});

const route = useRoute();
const router = useRouter();
const mediaUrl = useMediaUrl();
const config = useRuntimeConfig();

const siteName = '帝博生物';

/* ---------------- 分类树（产品中心 Mega 面板） ---------------- */
const tree = computed(() => buildCategoryTree(props.categories));

const MEGA_ICONS = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-4.5 9A2 2 0 0 0 7.3 21h9.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6v4l3 5v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7l3-5z"/><path d="M6 14h12"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 6v12M11 6v12M15 6v12"/></svg>'
];

/* ---------------- 导航项（与原站 navItems 顺序、下拉项一致） ---------------- */
const navItems = computed(() => [
  { label: '网站首页', to: '/', key: 'index' },
  {
    label: '关于我们',
    to: '/about',
    key: 'about',
    subs: [
      { label: '公司简介', to: '/about#intro' },
      { label: '发展历程', to: '/about#history' },
      { label: '组织架构', to: '/about#org' },
      { label: '企业文化', to: '/about#culture' },
      { label: '资质认证', to: '/about#cert' }
    ]
  },
  { label: '产品中心', to: '/products', key: 'products', mega: true },
  { label: '解决方案', to: '/solutions', key: 'solutions' },
  {
    label: '新闻动态',
    to: '/news',
    key: 'news',
    subs: [
      { label: '公司动态', to: '/news?cat=company' },
      { label: '行业知识', to: '/news?cat=knowledge' },
      { label: '展会活动', to: '/news#events' }
    ]
  },
  {
    label: '联系我们',
    to: '/contact',
    key: 'contact',
    subs: [
      { label: '联系方式', to: '/contact#info' },
      { label: '区域服务网络', to: '/contact#regions' },
      { label: '在线留言', to: '/contact#message' }
    ]
  }
]);

const activeKey = computed(() => {
  const path = route.path;
  if (path === '/') return 'index';
  const hit = navItems.value.find(n => n.key !== 'index' && path.startsWith(n.to));
  return hit ? hit.key : '';
});

const brandName = computed(() => props.settings.brandName || siteName);
const logo = computed(() => mediaUrl(props.settings.logo));

/* ---------------- ① 导航单一下划线（跟随悬停/焦点滑动） ---------------- */
const navEl = ref(null);
const fluid = ref(null);
const currentLink = ref(null);

function moveFluid(target) {
  const nav = navEl.value;
  const bar = fluid.value;
  if (!nav || !bar) return;
  const activeLink = nav.querySelector('.nav-link.active');
  if (!target || target === activeLink) {
    bar.classList.remove('is-visible');
    currentLink.value = null;
    return;
  }
  currentLink.value = target;
  const nb = nav.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  bar.style.left = b.left - nb.left + 'px';
  bar.style.width = b.width + 'px';
  bar.classList.add('is-visible');
}

const resetFluid = () => {
  fluid.value?.classList.remove('is-visible');
  currentLink.value = null;
};

const refreshFluid = () => currentLink.value && moveFluid(currentLink.value);

onMounted(() => {
  window.addEventListener('resize', refreshFluid);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshFluid);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', refreshFluid);
  window.removeEventListener('scroll', onScroll);
});

/* ---------------- 玻璃停靠：滚动后头部变半透明 ---------------- */
const glass = ref(false);
function onScroll() {
  glass.value = window.scrollY > 12;
}

/* ---------------- 交互状态 ---------------- */
const menuOpen = ref(false);
const searchOpen = ref(false);
const openKey = ref(null);

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false;
    searchOpen.value = false;
    openKey.value = null;
    resetFluid();
  }
);

/** 一级项带下拉/Mega 时，首次点击展开、再次点击才跳转（与原站一致） */
function onNavClick(item, event) {
  if (!item.subs && !item.mega) return;
  const wasOpen = openKey.value === item.key;
  openKey.value = null;
  if (!wasOpen) {
    event.preventDefault();
    openKey.value = item.key;
  }
}

/* ---------------- 站内搜索面板 ---------------- */
const keyword = ref('');
const hotTags = ref([]);
const hits = ref([]);
const hint = ref('输入商品名称或货号，实时显示匹配提示；按回车查看全部搜索结果。');
const searchInput = ref(null);
let suggestTimer = null;
let seq = 0;

const apiBase = config.public.apiBase || '';

const escapeHtml = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

function highlight(value, q) {
  const safe = escapeHtml(value);
  if (!q) return safe;
  const pattern = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
  return safe.replace(pattern, '<mark class="search-hit">$1</mark>');
}

async function loadSuggest(q) {
  const my = ++seq;
  if (!q) {
    hint.value = '正在加载热门词…';
    hits.value = [];
    try {
      const data = await $fetch('/api/search/suggest', { baseURL: apiBase, query: { q: '' } });
      if (my !== seq) return;
      hotTags.value = data.hot || [];
      hint.value = '输入商品名称或货号，实时显示匹配提示；按回车查看全部搜索结果。';
    } catch {
      if (my !== seq) return;
      hint.value = '输入商品名称或货号，按回车查看全部搜索结果。';
    }
    return;
  }
  hint.value = '检索中…';
  hits.value = [];
  try {
    const data = await $fetch('/api/search/suggest', { baseURL: apiBase, query: { q } });
    if (my !== seq) return;
    if (!data.items || !data.items.length) {
      hint.value = '没有匹配的联想提示，按回车仍可跳转搜索结果页。';
      return;
    }
    hits.value = data.items;
    hint.value = '';
  } catch {
    if (my === seq) hint.value = '检索服务暂不可用，请按回车查看搜索结果。';
  }
}

function openSearch() {
  searchOpen.value = true;
  openKey.value = null;
  setTimeout(() => searchInput.value && searchInput.value.focus(), 60);
  loadSuggest('');
}

function closeSearch() {
  searchOpen.value = false;
}

function goSearch(q) {
  const v = String(q || '').trim();
  if (!v) return;
  closeSearch();
  router.push({ path: '/search', query: { q: v } });
}

function onInput() {
  clearTimeout(suggestTimer);
  suggestTimer = setTimeout(() => loadSuggest(keyword.value.trim()), 180);
}

function onEnter() {
  goSearch(keyword.value);
}

function onDocClick(e) {
  if (!e.target.closest('#search-panel') && !e.target.closest('.search-wrap')) closeSearch();
  if (!e.target.closest('.nav-item')) openKey.value = null;
}

function onDocKeydown(e) {
  if (e.key === 'Escape') {
    closeSearch();
    openKey.value = null;
  }
}

onMounted(() => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onDocKeydown);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onDocKeydown);
});
</script>

<template>
  <div>
    <header class="site-header" :class="{ 'is-glass': glass }">
      <div class="container nav-row">
        <NuxtLink class="brand" to="/" aria-label="返回首页" v-magnetic>
          <img v-if="logo" class="brand-logo" :src="logo" :alt="brandName" />
          <span>
            <span class="brand-name">{{ brandName }}</span>
            <span class="brand-sub">DATA INVENTION BIOTECH</span>
          </span>
        </NuxtLink>

        <nav ref="navEl" class="main-nav" aria-label="主导航" @pointerleave="resetFluid">
          <div v-for="item in navItems" :key="item.key" class="nav-item" :class="{ open: openKey === item.key }">
            <NuxtLink
              class="nav-link"
              :class="{ active: activeKey === item.key }"
              :to="item.to"
              @pointerenter="moveFluid($event.currentTarget)"
              @focus="moveFluid($event.currentTarget)"
              @click="onNavClick(item, $event)"
            >
              {{ item.label }}
              <svg
                v-if="item.subs || item.mega"
                class="nav-caret"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </NuxtLink>

            <div v-if="item.mega" class="nav-mega">
              <div class="container">
                <div class="mega-grid">
                  <div v-for="(l1, i) in tree" :key="l1.id" class="mega-col" :style="{ '--i': i }">
                    <NuxtLink class="mega-head" :to="{ path: '/products', query: { l1: l1.id } }">
                      <span class="mega-icon" v-html="MEGA_ICONS[i] || MEGA_ICONS[0]"></span>
                      <span>{{ l1.name }}</span>
                    </NuxtLink>
                    <div class="mega-links">
                      <NuxtLink
                        v-for="l2 in (l1.children || []).slice(0, 3)"
                        :key="l2.id"
                        :to="{ path: '/products', query: { l1: l1.id, l2: l2.id } }"
                      >
                        {{ l2.name }}
                      </NuxtLink>
                    </div>
                    <NuxtLink class="mega-more" :to="{ path: '/products', query: { l1: l1.id } }">查看更多 →</NuxtLink>
                  </div>
                </div>
                <div class="mega-foot">
                  <NuxtLink to="/products">查看全部产品 →</NuxtLink>
                  <NuxtLink to="/gallery">产品图库 →</NuxtLink>
                </div>
              </div>
            </div>

            <div v-else-if="item.subs" class="nav-dropdown">
              <NuxtLink v-for="sub in item.subs" :key="sub.to" :to="sub.to">{{ sub.label }}</NuxtLink>
            </div>
          </div>

          <span id="nav-fluid" ref="fluid" class="nav-fluid" aria-hidden="true"></span>
        </nav>

        <div class="nav-tools">
          <span class="search-wrap">
            <button
              id="search-open"
              type="button"
              class="icon-btn"
              aria-label="打开站内搜索"
              :aria-expanded="String(searchOpen)"
              aria-controls="search-panel"
              v-magnetic
              @click="searchOpen ? closeSearch() : openSearch()"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </svg>
            </button>
          </span>
          <NuxtLink to="/contact#message" class="btn btn-primary btn-sm nav-quote">获取报价</NuxtLink>
          <button
            id="menu-btn"
            type="button"
            class="icon-btn menu-btn"
            aria-label="打开导航菜单"
            :aria-expanded="String(menuOpen)"
            @click="menuOpen = !menuOpen"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      <div id="mobile-nav" class="mobile-nav" :class="{ hidden: !menuOpen }">
        <div v-for="item in navItems" :key="item.key">
          <NuxtLink :to="item.to">{{ item.label }}</NuxtLink>
          <NuxtLink v-for="sub in item.subs || []" :key="sub.to" class="sub" :to="sub.to">{{ sub.label }}</NuxtLink>
        </div>
      </div>
    </header>

    <div id="search-root">
      <div
        id="search-panel"
        class="search-panel"
        :class="{ open: searchOpen }"
        role="dialog"
        aria-label="站内搜索"
        :aria-hidden="String(!searchOpen)"
      >
        <div class="container search-inner">
          <div class="search-bar">
            <input
              id="site-search"
              ref="searchInput"
              v-model="keyword"
              type="search"
              class="search-input"
              autocomplete="off"
              placeholder="输入产品名称或货号，例如：胎牛血清、CM-101"
              @input="onInput"
              @keydown.enter.prevent="onEnter"
            />
            <button type="button" class="btn btn-primary btn-sm" @click="goSearch(keyword)">搜索</button>
            <button type="button" class="btn btn-line btn-sm" @click="closeSearch">关闭</button>
          </div>

          <div id="search-hot" class="search-hot">
            <span class="search-hot-label mono">热门搜索</span>
            <button v-for="tag in hotTags" :key="tag" type="button" class="hot-tag" @click="goSearch(tag)">
              {{ tag }}
            </button>
          </div>

          <div id="search-suggest" class="search-suggest" aria-live="polite" role="listbox" aria-label="搜索联想提示">
            <p v-if="hint" class="search-hint">{{ hint }}</p>
            <button
              v-for="hit in hits"
              :key="hit.id"
              type="button"
              class="suggest-item"
              @click="router.push(`/products/${hit.slug}`)"
            >
              <span>
                <span v-html="highlight(hit.title, keyword.trim())"></span>
                <span class="mono suggest-code" v-html="highlight(hit.catalogNo, keyword.trim())"></span>
              </span>
              <span class="suggest-kind">{{ hit.kind }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
