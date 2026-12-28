<script setup>
/**
 * 新闻详情：沿用原站正文排版语言（eyebrow + section-title + detail-prose）。
 */
const route = useRoute();
const { data } = await useSiteData();
const site = computed(() => data.value || {});
const article = computed(() => (site.value.news || []).find(n => n.id === route.params.id && n.published !== false));

if (!article.value) {
  throw createError({ statusCode: 404, statusMessage: '资讯不存在', fatal: true });
}

const LABELS = { company: '公司动态', knowledge: '行业知识', product: '产品上新' };
const label = computed(() => LABELS[article.value.category] || article.value.category);
const showDate = computed(() => String(article.value.date || '').replace(/-/g, '.'));
const paragraphs = computed(() =>
  String(article.value.detail || article.value.summary || '')
    .split(/\r?\n/)
    .filter(Boolean)
);

useSeoMeta({
  title: `${article.value.title} | DIB 帝博生物`,
  description: article.value.summary,
  ogTitle: article.value.title,
  ogDescription: article.value.summary,
  ogType: 'article'
});
useHead({
  link: [{ rel: 'canonical', href: `/news/${article.value.id}` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.value.title,
        datePublished: article.value.date,
        description: article.value.summary,
        articleSection: label.value
      })
    }
  ]
});

const more = computed(() => (site.value.news || []).filter(n => n.id !== article.value.id && n.published !== false).slice(0, 3));
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><NuxtLink to="/news">新闻动态</NuxtLink
        ><span class="sep">→</span><span class="current">{{ article.title }}</span>
      </div>
    </div>

    <main class="section bg-cream">
      <div class="container" style="max-width: 900px">
        <p class="eyebrow">{{ label }} · {{ showDate }}</p>
        <h1 class="section-title">{{ article.title }}</h1>
        <p class="section-desc">{{ article.summary }}</p>

        <article class="detail-prose" style="margin-top: 28px; font-size: 15px">
          <p v-for="(line, i) in paragraphs" :key="i">{{ line }}</p>
        </article>

        <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px">
          <NuxtLink to="/news" class="btn btn-line">返回新闻列表</NuxtLink>
          <NuxtLink to="/contact#message" class="btn btn-primary">咨询相关产品 →</NuxtLink>
        </div>

        <section v-if="more.length" style="margin-top: 56px">
          <p class="eyebrow">More News</p>
          <h2 class="section-title" style="font-size: 26px">更多资讯</h2>
          <div class="tile-grid cols-3" style="margin-top: 20px">
            <NuxtLink v-for="(n, i) in more" :key="n.id" class="info-tile" :to="`/news/${n.id}`" v-spotlight v-reveal="i">
              <span class="detail-tag">{{ LABELS[n.category] || n.category }}</span>
              <h3 style="margin-top: 12px; font-size: 15px">{{ n.title }}</h3>
              <p>{{ n.summary }}</p>
            </NuxtLink>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
