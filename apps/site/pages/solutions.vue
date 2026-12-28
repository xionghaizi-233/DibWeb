<script setup>
/**
 * 解决方案与实验指南：卡片 + 原位展开全文。
 * 结构与 class 对齐原站 solutions.html + assets/pages.js 的 solutions 分支。
 */
const { data } = await useSiteData();
const site = computed(() => data.value || {});
const solutions = computed(() => site.value.solutions || []);
const opened = ref({});

useSeoMeta({
  title: '解决方案与实验指南 | DIB 帝博生物',
  description: 'DIB 帝博生物解决方案与实验指南：血清使用、细胞培养、缓冲液配制与核酸提取要点。'
});
useHead({ link: [{ rel: 'canonical', href: '/solutions' }] });

const toggle = i => {
  opened.value = { ...opened.value, [i]: !opened.value[i] };
};
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">解决方案</span>
      </div>
    </div>

    <main class="section bg-cream">
      <div class="container">
        <p class="eyebrow">Solutions &amp; Guides</p>
        <h1 class="section-title">解决方案与实验指南</h1>
        <p class="section-desc">围绕细胞培养、核酸提取与血清使用中的常见问题，提供可落地的操作建议与选型思路。</p>

        <div id="solution-grid" class="tile-grid cols-2" style="margin-top: 36px">
          <article v-for="(s, i) in solutions" :key="s.title" class="info-tile" v-spotlight v-reveal="i">
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span class="detail-tag">{{ s.cat }}</span>
              <span class="mono" style="font-size: 11px; color: var(--muted)">{{ s.date }}</span>
            </div>
            <h3 style="margin-top: 14px">{{ s.title }}</h3>
            <p>{{ s.brief }}</p>
            <div
              class="info-extra"
              :class="{ hidden: !opened[i] }"
              style="margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--line)"
            >
              <p>{{ s.detail }}</p>
            </div>
            <button
              type="button"
              class="sol-toggle"
              style="margin-top: 14px; font-size: 12px; font-weight: 600; color: var(--teal-ink); border: 0; background: none; padding: 0"
              @click="toggle(i)"
            >
              {{ opened[i] ? '收起内容' : '展开阅读全文' }}
            </button>
          </article>
        </div>
      </div>
    </main>
  </div>
</template>
