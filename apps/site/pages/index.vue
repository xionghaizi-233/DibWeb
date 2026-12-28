<script setup>
/**
 * 首页：首屏（typed.js + 鼠标光晕）、核心数据、产品板块轮播（Swiper 3D coverflow）、新闻与 CTA。
 * DOM 与 class 名逐一对齐原站 index.html + assets/pages.js 的首页分支。
 */
const { data } = await useSiteData();
const site = computed(() => data.value || {});
const settings = computed(() => site.value.settings || {});
const tree = computed(() => buildCategoryTree(site.value.categories || []));

const siteName = '广州帝博生物科技有限公司 | DIB 帝博生物';
const title = computed(() => settings.value.heroTitle || siteName);
const description = computed(
  () => settings.value.heroSubtitle || '专注细胞培养试剂、高品质动物血清与实验室耗材，为生命科学研究提供品质保障。'
);

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: 'website' });
useHead({ link: [{ rel: 'canonical', href: '/' }] });

const escapeHtml = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

/** 原站：标题里的「·」后换行强调副标题 */
const heroTitleHtml = computed(() => escapeHtml(title.value).replace('·', '·<br>'));

const typedList = computed(() => {
  const list = settings.value.typedStrings?.length
    ? settings.value.typedStrings
    : [settings.value.heroTypedDefault || '高品质动物血清 · 稳定批次供应'];
  return list.filter(Boolean);
});

const artTypes = ['flask', 'bottle', 'tube', 'dish', 'plate', 'vial'];
const childrenText = (node, n) =>
  (node.children || [])
    .slice(0, n)
    .map(x => x.name)
    .join(' · ');

const stats = computed(() => site.value.stats || []);
const latestNews = computed(() => (site.value.news || []).filter(n => n.published !== false).slice(0, 3));

/** 新闻分类标签与原站一致 */
const NEWS_LABELS = { company: '公司动态', knowledge: '行业知识', product: '产品上新' };
const newsLabel = cat => NEWS_LABELS[cat] || cat;

const pad = n => String(n).padStart(2, '0');
const statText = s => Number(s.value).toFixed(Number(s.decimals || 0)) + (s.suffix || '');

/** 品控 / 供应 / 支持 三栏（原站写死在 index.html，这里优先用后台 advantages 的前三条） */
const FALLBACK_ADVANTAGES = [
  { label: '品控', title: '批次可追溯', description: '来料检验、批次留样与放行审核形成闭环，随货提供质检文件。' },
  { label: '供应', title: '冷链与库存保障', description: '血清与温敏试剂按规范冷链储运，常规耗材现货快速配送。' },
  { label: '支持', title: '专业选型响应', description: '技术团队协助产品选型与实验方案建议，快速响应售后需求。' }
];
const advantages = computed(() => {
  const list = (site.value.advantages || []).slice(0, 3);
  if (!list.length) return FALLBACK_ADVANTAGES;
  return list.map((a, i) => ({ label: FALLBACK_ADVANTAGES[i]?.label || '', title: a.title, description: a.description }));
});
</script>

<template>
  <main>
    <section class="hero bg-navy on-dark">
      <div id="hero-glow" class="hero-glow"></div>
      <div class="hero-deco">
        <svg width="520" height="520" viewBox="0 0 520 520" fill="none" stroke="#00B3A6" stroke-width="1.2" aria-hidden="true">
          <circle cx="260" cy="260" r="210" />
          <circle cx="260" cy="260" r="150" />
          <circle cx="260" cy="260" r="90" />
          <path d="M120 400 400 120" />
        </svg>
      </div>
      <div class="container" style="position: relative">
        <p id="hero-eyebrow" class="eyebrow" v-ac="'fadeInDown'">
          {{ settings.heroEyebrow || 'Life Science · Research Reagents' }}
        </p>
        <h1 id="hero-title" v-html="heroTitleHtml"></h1>
        <p id="hero-desc" class="section-desc" style="color: var(--stone)">{{ description }}</p>
        <p class="typed-line">
          <span id="hero-typed" :data-strings="JSON.stringify(typedList)">{{ typedList[0] }}</span>
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 14px; margin-top: 32px">
          <NuxtLink to="/products" class="btn btn-primary" v-magnetic>浏览产品中心 →</NuxtLink>
          <NuxtLink to="/contact#message" class="btn btn-outline">获取选型与报价</NuxtLink>
        </div>
      </div>
    </section>

    <section class="bg-stone section">
      <div class="container stat-grid" id="home-stats">
        <div v-for="(s, i) in stats" :key="s.label" class="stat-item" v-reveal="i">
          <span class="mono" style="font-size: 11px; color: var(--teal-ink)">{{ s.eyebrow || pad(i + 1) }}</span>
          <div
            class="stat-num"
            v-count="{ value: s.value, decimals: s.decimals || 0, suffix: s.suffix || '' }"
          >
            {{ statText(s) }}
          </div>
          <p style="margin: 6px 0 0; font-size: 13px">{{ s.label }}</p>
        </div>
      </div>
    </section>

    <section class="section bg-cream">
      <div class="container">
        <p class="eyebrow">Product Portfolio</p>
        <h2 id="portfolio-title" class="section-title">{{ tree.length }} 大产品板块</h2>
        <p id="portfolio-desc" class="section-desc">围绕科研实验需求，构建从试剂到耗材的一站式供应体系。</p>

        <div
          id="perspective-carousel"
          class="mb-12 rounded-lg border border-stone bg-stone/60 p-6 sm:p-8"
          style="margin-top: 32px"
        >
          <div id="carousel-shell" class="carousel-shell">
            <div
              id="carousel-view"
              class="swiper carousel-view"
              role="region"
              aria-roledescription="carousel"
              aria-label="产品精选轮播"
            >
              <div id="carousel-track" class="swiper-wrapper">
                <article v-for="(node, i) in tree" :key="node.id" class="swiper-slide carousel-slide">
                  <div class="carousel-anim" v-html="art(artTypes[i % artTypes.length], 64)"></div>
                  <h4 class="carousel-anim" style="margin-top: 14px; font-size: 17px; font-weight: 600">
                    {{ node.name }}
                  </h4>
                  <p class="carousel-anim" style="margin-top: 8px; font-size: 12px; color: var(--slate)">
                    {{ childrenText(node, 4) || '查看系列产品' }}
                  </p>
                </article>
              </div>
              <button id="carousel-prev" type="button" class="carousel-arrow carousel-prev" aria-label="上一张">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button id="carousel-next" type="button" class="carousel-arrow carousel-next" aria-label="下一张">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <div id="carousel-pagination" class="carousel-pagination" aria-label="轮播分页"></div>
          </div>
        </div>

        <div id="entry-grid" class="tile-grid cols-2" style="margin-top: 36px">
          <NuxtLink
            v-for="(node, i) in tree"
            :key="node.id"
            class="entry-card"
            :to="{ path: '/products', query: { l1: node.id } }"
            v-spotlight
            v-reveal="i"
          >
            <h3>{{ node.name }}</h3>
            <p>{{ childrenText(node, 3) || '查看产品' }}</p>
            <span style="font-size: 12px; font-weight: 600; color: var(--teal-ink)">查看产品 →</span>
          </NuxtLink>
        </div>

        <div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 12px">
          <NuxtLink to="/products" class="btn btn-line">进入完整产品中心</NuxtLink>
          <NuxtLink to="/gallery" class="btn btn-line">浏览产品图库</NuxtLink>
          <NuxtLink to="/downloads" class="btn btn-line">资料下载</NuxtLink>
        </div>
      </div>
    </section>

    <section class="section bg-navy on-dark">
      <div class="container tile-grid cols-3">
        <div v-for="(item, i) in advantages" :key="item.title">
          <span class="mono" style="font-size: 11px; color: var(--teal)">{{ pad(i + 1) }} / {{ item.label }}</span>
          <h3 style="color: var(--white); font-size: 20px; margin-top: 10px">{{ item.title }}</h3>
          <p style="color: var(--stone); margin-top: 10px">{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="section bg-cream">
      <div class="container">
        <p class="eyebrow">Latest News</p>
        <h2 class="section-title">新闻动态</h2>
        <div id="home-news" class="tile-grid cols-3" style="margin-top: 32px">
          <NuxtLink
            v-for="(n, i) in latestNews"
            :key="n.id"
            class="info-tile"
            :to="`/news/${n.id}`"
            v-spotlight
            v-reveal="i"
          >
            <span class="detail-tag">{{ newsLabel(n.category) }}</span>
            <h3 style="margin-top: 12px; font-size: 16px">{{ n.title }}</h3>
            <p>{{ n.summary }}</p>
          </NuxtLink>
          <p v-if="!latestNews.length" class="muted">暂无资讯</p>
        </div>
        <div style="margin-top: 28px"><NuxtLink to="/news" class="btn btn-line">查看全部资讯</NuxtLink></div>
      </div>
    </section>

    <section class="section bg-navy on-dark">
      <div class="container" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 28px">
        <div>
          <p class="eyebrow">Let's Talk</p>
          <h2 id="cta-title" class="section-title">{{ settings.ctaTitle || '科研试剂选型与报价咨询' }}</h2>
          <p id="cta-subtitle" class="section-desc">{{ settings.ctaSubtitle || '专业技术团队 1 对 1 响应，提供完整选型方案' }}</p>
        </div>
        <NuxtLink to="/contact#message" class="btn btn-primary" v-magnetic>在线留言咨询 →</NuxtLink>
      </div>
    </section>
  </main>
</template>
