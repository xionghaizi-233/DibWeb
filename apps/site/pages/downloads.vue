<script setup>
/**
 * 资料下载：类别筛选 + 资料行（索取提示）。
 * 结构与 class 对齐原站 downloads.html + assets/pages.js 的 downloads 分支。
 */
const { data } = await useSiteData();
const site = computed(() => data.value || {});

useSeoMeta({
  title: '资料下载 | DIB 帝博生物',
  description: 'DIB 帝博生物资料下载：产品说明书、技术手册与质量管理文件。'
});
useHead({ link: [{ rel: 'canonical', href: '/downloads' }] });

const LABELS = { manual: '产品说明书', guide: '技术手册', compliance: '合规文件' };
const FILTERS = [
  { key: 'all', label: '全部资料' },
  { key: 'manual', label: '产品说明书' },
  { key: 'guide', label: '技术手册' },
  { key: 'compliance', label: '合规文件' }
];

const filter = ref('all');
const docs = computed(() =>
  (site.value.documents || []).filter(d => filter.value === 'all' || d.type === filter.value)
);

const onGet = name => toast('已记录「' + name + '」，请前往在线留言填写联系方式获取。');
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">资料下载</span>
      </div>
    </div>

    <main class="section bg-cream">
      <div class="container">
        <p class="eyebrow">Documentation</p>
        <h1 class="section-title">资料下载</h1>
        <p class="section-desc">产品说明书、技术手册与合规文件集中查阅，可按类别筛选并索取最新版文件。</p>

        <div id="download-filter" class="filter-bar" style="margin: 28px 0 20px">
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

        <div id="download-list" class="card" style="padding: 8px 24px">
          <div v-for="(d, i) in docs" :key="d.id || i" class="doc-row" v-reveal="i">
            <div>
              <h3 style="font-size: 15px">{{ d.name }}</h3>
              <p class="mono" style="font-size: 11px; color: var(--muted); margin: 4px 0 0">
                {{ d.code }} · {{ LABELS[d.type] }} · {{ d.date }}
              </p>
            </div>
            <button type="button" class="btn btn-line btn-sm" @click="onGet(d.name)">获取资料</button>
          </div>
          <p v-if="!docs.length" style="padding: 24px 0; color: var(--muted)">该类别下暂无资料。</p>
        </div>
      </div>
    </main>
  </div>
</template>
