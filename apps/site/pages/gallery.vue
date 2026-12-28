<script setup>
/**
 * 产品图库：瀑布流 + 分类筛选 + 点击原位展开（展开交互由 motion.client.js 统一接管）。
 * 结构与 class 对齐原站 gallery.html + assets/pages.js 的 gallery 分支。
 */
const { data } = await useSiteData();
const site = computed(() => data.value || {});
const categories = computed(() => site.value.categories || []);

useSeoMeta({
  title: '产品图库 | DIB 帝博生物',
  description: 'DIB 帝博生物产品图库：按系列浏览产品实拍与应用图示。'
});
useHead({ link: [{ rel: 'canonical', href: '/gallery' }] });

const CAT_LABELS = { culture: '细胞培养', serum: '动物血清', consumable: '科研耗材', reagent: '常用试剂' };
const catLabel = key => CAT_LABELS[key] || categoryName(categories.value, key) || key;

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'culture', label: '细胞培养' },
  { key: 'serum', label: '动物血清' },
  { key: 'consumable', label: '科研耗材' }
];

const filter = ref('all');
const items = computed(() => (site.value.gallery || []).filter(g => filter.value === 'all' || g.cat === filter.value));

const onClick = item => toast(item.title + '：' + item.description);
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><NuxtLink to="/products">产品中心</NuxtLink
        ><span class="sep">→</span><span class="current">产品图库</span>
      </div>
    </div>

    <main class="section bg-stone">
      <div class="container">
        <p class="eyebrow">Product Gallery</p>
        <h1 class="section-title">产品图库</h1>
        <p class="section-desc">按系列浏览产品实拍与应用图示，点击图片查看说明。</p>

        <div id="gallery-filter" class="filter-bar" style="margin: 28px 0 24px">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            type="button"
            class="filter-chip"
            :class="{ active: filter === f.key }"
            @click="filter = f.key"
          >
            {{ f.label }}
          </button>
        </div>

        <div id="gallery-grid" class="masonry">
          <figure
            v-for="(g, i) in items"
            :key="g.title + i"
            class="masonry-item"
            :data-title="g.title"
            :data-desc="g.description"
            style="cursor: pointer"
            v-spotlight
            v-reveal="i"
            @click="onClick(g)"
          >
            <div
              :style="{
                aspectRatio: g.ratio,
                background: 'var(--stone)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--navy)',
                padding: '18px'
              }"
              v-html="art(g.art, 130)"
            ></div>
            <figcaption style="padding: 14px 16px; display: flex; justify-content: space-between; align-items: center">
              <span style="font-family: var(--font-display); font-weight: 600; color: var(--navy); font-size: 14px">
                {{ g.title }}
              </span>
              <span class="detail-tag">{{ catLabel(g.cat) }}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </main>
  </div>
</template>
