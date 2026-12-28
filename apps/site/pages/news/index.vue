<script setup>
/**
 * 新闻动态：分类筛选 + 资讯卡片 + 展会活动。
 * 结构与 class 对齐原站 news.html + assets/pages.js 的 news 分支。
 */
const { data } = await useSiteData();
const route = useRoute();
const router = useRouter();
const site = computed(() => data.value || {});

useSeoMeta({
  title: '新闻动态 | DIB 帝博生物',
  description: 'DIB 帝博生物新闻动态、行业知识与展会活动。'
});
useHead({ link: [{ rel: 'canonical', href: '/news' }] });

const LABELS = { company: '公司动态', knowledge: '行业知识', product: '产品上新' };
const filter = ref(String(route.query.cat || 'all'));
watch(
  () => route.query.cat,
  v => {
    filter.value = String(v || 'all');
  }
);

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'company', label: '公司动态' },
  { key: 'knowledge', label: '行业知识' }
];

function selectCat(key) {
  filter.value = key;
  router.replace({ path: '/news', query: key === 'all' ? {} : { cat: key } });
}

const news = computed(() =>
  (site.value.news || []).filter(n => n.published !== false && (filter.value === 'all' || n.category === filter.value))
);
const label = cat => LABELS[cat] || cat;
const showDate = d => String(d || '').replace(/-/g, '.');

const EVENTS = [
  { tag: '展会', title: '生命科学实验室技术展 · 华南站', when: '2026.11.12—11.14 · 广州' },
  { tag: '展会', title: '分析生化与试剂产业博览会', when: '2027.03.18—03.20 · 上海' },
  { tag: '交流活动', title: '细胞培养批次稳定性线上研讨', when: '2026.12.10 · 线上' }
];
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">新闻动态</span>
      </div>
    </div>

    <main class="section bg-cream">
      <div class="container">
        <p class="eyebrow">News &amp; Insights</p>
        <h1 class="section-title">新闻动态</h1>

        <div id="news-filter" class="filter-bar" style="margin: 28px 0 24px">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            type="button"
            class="filter-chip"
            :class="{ active: filter === f.key }"
            @click="selectCat(f.key)"
          >
            {{ f.label }}
          </button>
        </div>

        <div id="news-grid" class="tile-grid cols-3">
          <NuxtLink
            v-for="(n, i) in news"
            :key="n.id"
            class="info-tile"
            :to="`/news/${n.id}`"
            v-spotlight
            v-reveal="i"
          >
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span class="detail-tag">{{ label(n.category) }}</span>
              <time class="mono" style="font-size: 11px; color: var(--muted)">{{ showDate(n.date) }}</time>
            </div>
            <h3 style="margin-top: 14px; font-size: 17px">{{ n.title }}</h3>
            <p>{{ n.summary }}</p>
          </NuxtLink>
        </div>

        <section id="events" style="margin-top: 56px">
          <p class="eyebrow">Exhibitions</p>
          <h2 class="section-title" style="font-size: 26px">展会活动</h2>
          <div class="tile-grid cols-3" style="margin-top: 20px">
            <div v-for="(e, i) in EVENTS" :key="e.title" class="info-tile" v-spotlight v-reveal="i">
              <span class="detail-tag">{{ e.tag }}</span>
              <h3 style="margin-top: 12px; font-size: 15px">{{ e.title }}</h3>
              <p class="mono" style="font-size: 11px; color: var(--muted); margin-top: 8px">{{ e.when }}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
