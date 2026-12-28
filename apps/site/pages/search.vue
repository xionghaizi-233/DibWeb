<script setup>
/**
 * 搜索结果：由后端 /api/search 分页返回（前端不写死商品数据）。
 * 结构与 class 对齐原站 search.html + assets/pages.js 的 search 分支。
 */
const route = useRoute();
const router = useRouter();
const config = useRuntimeConfig();

useSeoMeta({
  title: '搜索结果 | DIB 帝博生物',
  description: 'DIB 帝博生物站内商品搜索结果。'
});
useHead({ meta: [{ name: 'robots', content: 'noindex, follow' }] });

const keyword = computed(() => String(route.query.q || '').trim());
const input = ref(keyword.value);
const items = ref([]);
const total = ref(0);
const pages = ref(1);
const page = ref(1);
const summary = ref('');

const escapeHtml = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

async function loadResults(cur = 1) {
  const q = keyword.value;
  if (!q) {
    summary.value = '请输入商品名称或货号进行搜索，或<a href="/products" style="color:var(--teal-ink);text-decoration:underline">浏览全部产品</a>。';
    items.value = [];
    return;
  }
  summary.value = '正在检索「<strong style="color:var(--navy)">' + escapeHtml(q) + '</strong>」…';
  try {
    const data = await $fetch('/api/search', {
      baseURL: config.public.apiBase || '',
      query: { q, page: cur, size: 12 }
    });
    items.value = data.items || [];
    total.value = data.total || 0;
    pages.value = data.pages || 1;
    page.value = data.page || cur;
    summary.value =
      '关键词「<strong style="color:var(--navy)">' +
      escapeHtml(q) +
      '</strong>」共匹配 <strong style="color:var(--teal-ink)">' +
      total.value +
      '</strong> 款商品，点击卡片进入详情页。';
  } catch (e) {
    summary.value = '检索失败：' + escapeHtml(e?.data?.error?.message || e.message);
    items.value = [];
  }
}

onMounted(() => loadResults(1));

watch(keyword, () => {
  input.value = keyword.value;
  loadResults(1);
});

function submit() {
  const v = input.value.trim();
  router.push({ path: '/search', query: v ? { q: v } : {} });
}

function goPage(n) {
  loadResults(n);
  window.scrollTo({ top: 220, behavior: 'smooth' });
}
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">搜索结果</span>
      </div>
    </div>

    <main class="section bg-cream">
      <div class="container">
        <p class="eyebrow">Search Results</p>
        <h1 class="section-title">搜索结果</h1>

        <form id="search-page-form" style="display: flex; gap: 10px; max-width: 640px; margin-top: 24px" @submit.prevent="submit">
          <input
            id="search-page-input"
            v-model="input"
            type="search"
            class="field-light"
            placeholder="输入商品名称或货号重新搜索"
          />
          <button type="submit" class="btn btn-primary btn-sm">搜索</button>
        </form>

        <p id="search-summary" style="margin: 20px 0 24px; font-size: 13px; color: var(--muted)" v-html="summary"></p>

        <div id="search-result-grid" class="product-grid">
          <ProductCard v-for="(p, i) in items" :key="p.id" :product="p" v-reveal="i" />
          <div v-if="keyword && !items.length" class="info-tile" style="grid-column: 1 / -1">
            未找到匹配商品，可尝试其他名称或货号，或
            <NuxtLink to="/products" style="color: var(--teal-ink); text-decoration: underline">浏览全部产品</NuxtLink>。
          </div>
        </div>

        <nav v-if="pages > 1" class="pagination" aria-label="搜索结果分页">
          <button v-for="n in pages" :key="n" type="button" :class="{ active: n === page }" @click="goPage(n)">
            {{ n }}
          </button>
        </nav>
      </div>
    </main>
  </div>
</template>
