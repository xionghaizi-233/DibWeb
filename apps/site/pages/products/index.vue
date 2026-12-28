<script setup>
/**
 * 产品中心：三级分类树 + 系列筛选 + 产品网格 + 分页。
 * 结构与 class 对齐原站 products.html + assets/pages.js 的 products 分支。
 */
const { data } = await useSiteData();
const route = useRoute();
const site = computed(() => data.value || {});
const tree = computed(() => buildCategoryTree(site.value.categories || []));
const categories = computed(() => site.value.categories || []);

useSeoMeta({
  title: '产品中心 | DIB 帝博生物',
  description: 'DIB 帝博生物产品中心，按细胞培养、动物血清、常用试剂与科研耗材分类浏览全部产品。'
});

const PER_PAGE = 6;

const q = route.query;
const l1 = ref(String(q.l1 || q.cat || ''));
const l2 = ref(String(q.l2 || ''));
const l3 = ref(String(q.l3 || ''));
const curPage = ref(Math.max(1, Number(q.page) || 1));
const openL2 = ref(new Set(l2.value ? [l2.value] : []));

/** 与原站一致：筛选条件写回地址栏（replace，不产生历史记录） */
function setQuery() {
  if (import.meta.server) return;
  const p = new URLSearchParams();
  if (l1.value) p.set('l1', l1.value);
  if (l2.value) p.set('l2', l2.value);
  if (l3.value) p.set('l3', l3.value);
  if (curPage.value > 1) p.set('page', String(curPage.value));
  const url = p.toString() ? '?' + p.toString() : location.pathname;
  try {
    history.replaceState(null, '', url);
  } catch {
    /* 忽略 */
  }
}

const catName = key => {
  const hit = categories.value.find(c => c.id === key);
  return hit ? hit.name : '';
};

const hotline = computed(() => site.value.settings?.phoneDisplay || '020-XXXX XXXX');

const crumb = computed(() => [l1.value, l2.value, l3.value].map(catName).filter(Boolean).join(' → ') || '全部产品');

const list = computed(() =>
  (site.value.products || []).filter(
    p => p.active !== false && (!l1.value || p.l1 === l1.value) && (!l2.value || p.l2 === l2.value) && (!l3.value || p.l3 === l3.value)
  )
);
const pages = computed(() => Math.max(1, Math.ceil(list.value.length / PER_PAGE)));
const slice = computed(() => list.value.slice((curPage.value - 1) * PER_PAGE, curPage.value * PER_PAGE));

watch(pages, n => {
  if (curPage.value > n) curPage.value = n;
});

function reset() {
  curPage.value = 1;
}

function selectL1(key) {
  l1.value = key;
  l2.value = '';
  l3.value = '';
  openL2.value = new Set();
  reset();
  setQuery();
}

function isOpen(parent, key) {
  return openL2.value.has(key) || l2.value === key || (l1.value === parent && !l2.value);
}

function toggleL2(parent, key) {
  const set = new Set(openL2.value);
  if (l2.value === key && !l3.value) {
    set.has(key) ? set.delete(key) : set.add(key);
    openL2.value = set;
    return;
  }
  l1.value = parent;
  l2.value = key;
  l3.value = '';
  set.add(key);
  openL2.value = set;
  reset();
  setQuery();
}

function selectL3(parent, mid, key) {
  l1.value = parent;
  l2.value = mid;
  l3.value = key;
  openL2.value = new Set([...openL2.value, mid]);
  reset();
  setQuery();
}

function goPage(n) {
  curPage.value = n;
  setQuery();
  window.scrollTo({ top: 220, behavior: 'smooth' });
}
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><NuxtLink to="/products">产品中心</NuxtLink
        ><span class="sep">→</span><span id="crumb-path" class="current">{{ crumb }}</span>
      </div>
    </div>

    <main class="section" style="padding-top: 36px">
      <div class="container catalog-layout">
        <aside>
          <div class="category-panel">
            <div class="category-head">
              <h2>产品分类</h2>
              <p>PRODUCT CATEGORY</p>
            </div>

            <div id="category-tree">
              <div v-for="(n, i) in tree" :key="n.id" class="category-group" v-reveal="i">
                <button type="button" class="category-title" :class="{ active: l1 === n.id }" @click="selectL1(n.id)">
                  <span>{{ n.name }}</span>
                  <span class="dot"></span>
                </button>
                <div class="tree-l2">
                  <template v-for="m in n.children || []" :key="m.id">
                    <button
                      type="button"
                      class="tree-l2-btn"
                      :class="{ open: isOpen(n.id, m.id), active: l2 === m.id }"
                      @click="toggleL2(n.id, m.id)"
                    >
                      <span>{{ m.name }}</span>
                      <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                    <div class="tree-l3" :class="{ hidden: !isOpen(n.id, m.id) }">
                      <a
                        v-for="k in m.children || []"
                        :key="k.id"
                        href="#"
                        :class="{ active: l3 === k.id }"
                        @click.prevent="selectL3(n.id, m.id, k.id)"
                      >
                        {{ k.name }}
                      </a>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <div class="category-hotline">
              <small>选型与报价服务热线</small>
              <strong>{{ hotline }}</strong>
            </div>
          </div>
        </aside>

        <section aria-label="产品列表">
          <div class="catalog-bar">
            <div id="product-filter" class="filter-bar" role="group" aria-label="按系列筛选">
              <button type="button" class="filter-chip" :class="{ active: !l1 }" @click="selectL1('')">全部产品</button>
              <button
                v-for="n in tree"
                :key="n.id"
                type="button"
                class="filter-chip"
                :class="{ active: l1 === n.id }"
                @click="selectL1(n.id)"
              >
                {{ n.name }}
              </button>
            </div>
            <span id="catalog-count" class="catalog-count">
              共 {{ list.length }} 款产品 · 第 {{ curPage }} / {{ pages }} 页
            </span>
          </div>

          <div id="product-grid" class="product-grid">
            <ProductCard v-for="(p, i) in slice" :key="p.id" :product="p" v-reveal="i" />
            <p v-if="!slice.length" style="color: var(--muted)">该分类下暂无产品，请切换其他分类。</p>
          </div>

          <nav id="catalog-pagination" class="pagination" aria-label="产品分页">
            <button type="button" :disabled="curPage === 1" @click="goPage(curPage - 1)">上一页</button>
            <button
              v-for="n in pages"
              :key="n"
              type="button"
              :class="{ active: n === curPage }"
              @click="goPage(n)"
            >
              {{ n }}
            </button>
            <button type="button" :disabled="curPage === pages" @click="goPage(curPage + 1)">下一页</button>
          </nav>
        </section>
      </div>
    </main>
  </div>
</template>
