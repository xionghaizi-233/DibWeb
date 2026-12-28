<script setup>
/**
 * 产品详情：大图切换 + 缩略图 + 规格参数 + 同系列 + 资料下载（标签页）。
 * 结构与 class 对齐原站 product-detail.html + assets/pages.js 的 product-detail 分支。
 */
const route = useRoute();
const { data } = await useSiteData();
const site = computed(() => data.value || {});

const products = computed(() => (site.value.products || []).filter(p => p.active !== false));
const idx = computed(() => products.value.findIndex(p => p.slug === route.params.slug));
const product = computed(() => products.value[idx.value]);

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: '产品不存在', fatal: true });
}

const path = computed(() => product.value.path || []);
const brandName = computed(() => {
  const b = (site.value.brands || []).find(x => x.id === product.value.brandId);
  return b ? b.name : '';
});
const unit = computed(() => product.value.unit || product.value.salesUnit || '');

useSeoMeta({
  title: `${product.value.title} | DIB 帝博生物`,
  description: product.value.summary,
  ogTitle: product.value.title,
  ogDescription: product.value.summary
});
useHead({ link: [{ rel: 'canonical', href: `/products/${product.value.slug}` }] });

/** 面包屑 + 编码行 + 标签 + 参数表 */
const codeLine = computed(() =>
  [
    '货号：' + productCode(product.value),
    product.value.skuCode ? '规格编码：' + product.value.skuCode : '',
    brandName.value ? '品牌：' + brandName.value : '',
    product.value.casNo ? 'CAS：' + product.value.casNo : ''
  ]
    .filter(Boolean)
    .join(' · ')
);

const basicSpecs = computed(() =>
  [
    ['货号/目录号', productCode(product.value)],
    ['规格编码', product.value.skuCode],
    ['品牌', brandName.value],
    ['产品规格', product.value.spec || product.value.unit],
    ['销售单位', product.value.salesUnit],
    ['CAS 号', product.value.casNo],
    ['货期', product.value.leadTime],
    ['库存', product.value.stock],
    ['运费设置', product.value.shippingRule]
  ].filter(([, v]) => v !== undefined && v !== null && v !== '')
);

const allSpecs = computed(() => {
  const own = product.value.specs || [];
  return [...own, ...basicSpecs.value.filter(([k]) => !own.some(r => r[0] === k))];
});

const priceText = computed(() => (product.value.priceText ? '询价状态' : '参考价格') + (unit.value ? ' / ' + unit.value : ''));
const summaryText = computed(() =>
  product.value.englishName ? product.value.summary + '（' + product.value.englishName + '）' : product.value.summary
);

const prev = computed(() => products.value[(idx.value - 1 + products.value.length) % products.value.length]);
const next = computed(() => products.value[(idx.value + 1) % products.value.length]);
const related = computed(() =>
  products.value.filter(x => x.l1 === product.value.l1 && x.slug !== product.value.slug).slice(0, 3)
);

/* ---------- 图集：主图（如已上传） + 艺术示意图 ---------- */
const views = computed(() => {
  const arts = (product.value.views || []).map(v => ({ art: v }));
  return product.value.imageUrl ? [{ img: product.value.imageUrl }, ...arts] : arts;
});
const view = ref(0);
const currentView = computed(() => views.value[view.value] || views.value[0]);

function renderView(i) {
  view.value = (i + views.value.length) % views.value.length;
}

/* ---------- 商品介绍扩展内容 ---------- */
const extra = computed(() => product.value.extra || {});
const lines = v => String(v || '').split(/\r?\n/).filter(Boolean);

const extraBlocks = computed(() =>
  [
    ['注意事项', extra.value.attention],
    ['文献引用', extra.value.references],
    ['扩展信息', extra.value.extInfo]
  ].filter(([, v]) => v && String(v).trim())
);
const kvBlocks = computed(() =>
  [
    ['常见问答', extra.value.faqItems],
    ['扩展属性', extra.value.extAttrs]
  ].filter(([, v]) => Array.isArray(v) && v.length)
);

/** 介绍首段的补充说明（原站拼在概述里的一句话） */
const introLead = computed(() => {
  const p = product.value;
  return (
    p.summary +
    '本产品隶属于「' +
    path.value.join(' / ') +
    '」，货号 ' +
    productCode(p) +
    (brandName.value ? '，品牌 ' + brandName.value : '') +
    '，适用于高校、医院及生物医药研发机构的常规实验与工艺开发。'
  );
});

/* ---------- 资料下载 ---------- */
const DOC_LABELS = { manual: '产品说明书', guide: '技术手册', compliance: '合规文件' };
const attachmentTypeName = code => {
  const hit = (site.value.attachmentTypes || []).find(t => t.code === code);
  return hit ? hit.name : code || '产品资料';
};

const ownAttachments = computed(() =>
  (site.value.productAttachments || []).filter(a => a.productId === product.value.id && a.enabled !== false)
);
const docs = computed(() =>
  (site.value.documents || []).filter(d => !d.cats || !d.cats.length || d.cats.includes(product.value.l1))
);

/* ---------- 标签页 ---------- */
const tab = ref('intro');
const tabsEl = ref(null);
const lineEl = ref(null);

const toastItem = name => toast('已记录「' + name + '」，请前往在线留言填写联系方式获取。');

/* ---------- 主图放大镜：hover 出现镜头，右侧显示放大预览 ---------- */
const ZOOM_SCALE = 2.2;
const zoom = reactive({ active: false, x: 0, y: 0, bgX: 0, bgY: 0, w: 0, h: 0 });
const canZoom = ref(false);
onMounted(() => {
  canZoom.value = window.matchMedia('(pointer: fine)').matches && window.innerWidth > 1100;
});

function onZoomMove(e) {
  if (!canZoom.value || !currentView.value?.img) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const lens = 140;
  let lx = e.clientX - rect.left - lens / 2;
  let ly = e.clientY - rect.top - lens / 2;
  lx = Math.max(0, Math.min(rect.width - lens, lx));
  ly = Math.max(0, Math.min(rect.height - lens, ly));
  zoom.w = rect.width;
  zoom.h = rect.height;
  zoom.x = lx;
  zoom.y = ly;
  zoom.bgX = -lx * ZOOM_SCALE;
  zoom.bgY = -ly * ZOOM_SCALE;
  zoom.active = true;
}

function onZoomLeave() {
  zoom.active = false;
}

const paneStyle = computed(() => ({
  backgroundImage: `url("${currentView.value?.img}")`,
  backgroundSize: `${zoom.w * ZOOM_SCALE}px ${zoom.h * ZOOM_SCALE}px`,
  backgroundPosition: `${zoom.bgX}px ${zoom.bgY}px`
}));

function moveLine() {
  const active = tabsEl.value && tabsEl.value.querySelector('.detail-tab.active');
  const line = lineEl.value;
  if (!active || !line) return;
  line.style.left = active.offsetLeft + 'px';
  line.style.width = active.offsetWidth + 'px';
}

function activate(key) {
  tab.value = key;
  nextTick(moveLine);
}

function jumpDownloads() {
  activate('downloads');
  const sec = document.getElementById('detail-tabs-section');
  if (sec) window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' });
}

onMounted(() => {
  moveLine();
  window.addEventListener('resize', moveLine);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveLine);
});
onBeforeUnmount(() => window.removeEventListener('resize', moveLine));

/* ---------- 结构化数据（SEO） ---------- */
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.value.title,
        sku: productCode(product.value),
        description: product.value.summary,
        category: path.value.join(' / '),
        brand: brandName.value ? { '@type': 'Brand', name: brandName.value } : undefined,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'CNY',
          price: Number(product.value.price || 0),
          availability: Number(product.value.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
        }
      })
    }
  ]
});
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><NuxtLink to="/products">产品中心</NuxtLink
        ><template v-for="seg in path" :key="seg"><span class="sep">→</span><span>{{ seg }}</span></template
        ><span class="sep">→</span><span id="crumb-path" class="current">{{ product.title }}</span>
      </div>
    </div>

    <main class="section" style="padding-top: 36px">
      <div class="container">
        <div class="detail-layout">
          <div class="detail-media">
            <div class="stage-wrap">
              <div id="gallery-stage" class="gallery-stage zoom-stage" @pointermove="onZoomMove" @pointerleave="onZoomLeave">
                <img
                  v-if="currentView && currentView.img"
                  :src="currentView.img"
                  :alt="product.title"
                  style="max-width: 100%; max-height: 100%; object-fit: contain"
                />
                <span v-else v-html="art(currentView && currentView.art, 240)"></span>
                <div v-if="zoom.active" class="zoom-lens" :style="{ left: zoom.x + 'px', top: zoom.y + 'px' }"></div>
              </div>
              <button id="gallery-prev" type="button" class="gallery-arrow prev" aria-label="上一张产品图" @click="renderView(view - 1)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button id="gallery-next" type="button" class="gallery-arrow next" aria-label="下一张产品图" @click="renderView(view + 1)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <!-- 放大镜预览面板：hover 主图时显示右侧放大图 -->
            <div v-if="zoom.active && currentView && currentView.img" class="zoom-pane" :style="paneStyle"></div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 12px">
              <div id="thumb-list" class="thumbs">                <button
                  v-for="(v, i) in views"
                  :key="i"
                  type="button"
                  class="thumb"
                  :class="{ active: i === view }"
                  :aria-label="`查看第 ${i + 1} 张图`"
                  @click="renderView(i)"
                >
                  <img v-if="v.img" :src="v.img" :alt="product.title" style="max-width: 100%; max-height: 100%; object-fit: contain" />
                  <span v-else v-html="art(v.art, 54)"></span>
                </button>
              </div>
              <span id="gallery-counter" class="mono" style="font-size: 12px; color: var(--muted)">
                {{ view + 1 }} / {{ views.length }}
              </span>
            </div>
          </div>

          <div class="detail-info">
            <span id="detail-category" class="eyebrow">{{ path.join(' / ') }}</span>
            <h1 id="detail-title" style="font-size: 30px; margin-top: 10px; line-height: 1.25">{{ product.title }}</h1>
            <div id="detail-code" class="mono" style="font-size: 12px; color: var(--muted); margin-top: 8px">{{ codeLine }}</div>
            <div id="detail-tags" class="tag-row">
              <span v-for="seg in path" :key="seg" class="detail-tag">{{ seg }}</span>
              <span v-if="product.promo" class="detail-tag" style="background: var(--copper-wash); color: var(--copper-ink)">促销</span>
            </div>
            <p id="detail-summary" style="line-height: 1.9; margin: 0">{{ summaryText }}</p>

            <div class="price-bar">
              <div>
                <small id="detail-unit">{{ priceText }}</small>
                <strong id="detail-price" style="color: var(--teal-ink); font-size: 22px">{{ productPrice(product) }}</strong>
              </div>
              <NuxtLink to="/contact#message" class="btn btn-primary btn-sm">批量询价</NuxtLink>
            </div>

            <h2 style="font-size: 16px; font-weight: 600">规格与质控参数</h2>
            <table class="spec-table">
              <tbody id="detail-specs">
                <tr v-for="row in allSpecs" :key="row[0]">
                  <th>{{ row[0] }}</th>
                  <td>{{ row[1] }}</td>
                </tr>
              </tbody>
            </table>
            <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px">
              <NuxtLink to="/contact#message" class="btn btn-primary" v-magnetic>咨询选型与报价</NuxtLink>
              <button id="jump-downloads" type="button" class="btn btn-line" @click="jumpDownloads">查看相关资料</button>
            </div>
          </div>
        </div>

        <div id="detail-pager" class="detail-pager">
          <span>上一个：<NuxtLink :to="`/products/${prev.slug}`">{{ prev.title }}</NuxtLink></span>
          <span>下一个：<NuxtLink :to="`/products/${next.slug}`">{{ next.title }}</NuxtLink></span>
        </div>

        <section id="detail-tabs-section" class="detail-tabs-section" style="margin-top: 48px">
          <div ref="tabsEl" class="detail-tabs" role="tablist" aria-label="产品详情栏目">
            <button
              v-for="t in [
                { key: 'intro', label: '商品介绍' },
                { key: 'related', label: '相关产品' },
                { key: 'downloads', label: '资料下载' }
              ]"
              :key="t.key"
              type="button"
              class="detail-tab"
              :class="{ active: tab === t.key }"
              role="tab"
              :aria-selected="String(tab === t.key)"
              @click="activate(t.key)"
            >
              {{ t.label }}
            </button>
            <span ref="lineEl" class="detail-tab-line" aria-hidden="true"></span>
          </div>

          <div class="detail-panel" :class="{ active: tab === 'intro' }" role="tabpanel">
            <div id="detail-intro">
              <div class="detail-intro-block">
                <h3>产品概述</h3>
                <p>{{ introLead }}</p>
                <div v-if="product.description && product.description !== product.summary" class="detail-prose">
                  <p v-for="(line, i) in lines(product.description)" :key="i">{{ line }}</p>
                </div>

                <h3>规格与质控</h3>
                <p>按批次执行来料检验、过程复核与放行审核，随货提供质检文件；关键参数如下：</p>
                <table class="spec-table" style="margin-top: 0">
                  <tbody>
                    <tr v-for="row in allSpecs" :key="row[0]">
                      <th>{{ row[0] }}</th>
                      <td>{{ row[1] }}</td>
                    </tr>
                  </tbody>
                </table>

                <template v-for="block in extraBlocks" :key="block[0]">
                  <h3 style="margin-top: 26px">{{ block[0] }}</h3>
                  <div class="detail-prose">
                    <p v-for="(line, i) in lines(block[1])" :key="i">{{ line }}</p>
                  </div>
                </template>

                <template v-for="block in kvBlocks" :key="block[0]">
                  <h3 style="margin-top: 26px">{{ block[0] }}</h3>
                  <table class="spec-table" style="margin-top: 0">
                    <tbody>
                      <tr v-for="row in block[1]" :key="row[0]">
                        <th>{{ row[0] }}</th>
                        <td>{{ row[1] }}</td>
                      </tr>
                    </tbody>
                  </table>
                </template>

                <h3 style="margin-top: 26px">储存与配送</h3>
                <p>请按产品标签标注条件储存，温敏产品采用规范冷链配送；开封后建议尽快使用并遵循实验室无菌操作规范。</p>
                <div class="detail-intro-tags">
                  <span v-for="seg in path" :key="seg">{{ seg }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="detail-panel" :class="{ active: tab === 'related' }" role="tabpanel">
            <div style="display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 20px">
              <h2 style="font-size: 20px; font-weight: 600">同系列产品</h2>
              <NuxtLink to="/products" style="font-size: 13px; font-weight: 600; color: var(--teal-ink)">返回产品中心 →</NuxtLink>
            </div>
            <div id="related-grid" class="product-grid">
              <ProductCard v-for="r in related" :key="r.id" :product="r" compact v-reveal="0" />
            </div>
          </div>

          <div class="detail-panel" :class="{ active: tab === 'downloads' }" role="tabpanel">
            <div style="display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 20px">
              <div>
                <h2 style="font-size: 20px; font-weight: 600">资料下载</h2>
                <p style="margin: 6px 0 0; font-size: 13px; color: var(--muted)">该产品对应的说明书、技术手册与质量管理文件</p>
              </div>
              <NuxtLink to="/contact#message" style="font-size: 13px; font-weight: 600; color: var(--teal-ink)">索取全套资料 →</NuxtLink>
            </div>
            <div id="detail-downloads" class="detail-doc-list">
              <div v-for="a in ownAttachments" :key="a.id" class="detail-doc-row">
                <div>
                  <h3>{{ a.name }}</h3>
                  <div class="mono">{{ attachmentTypeName(a.typeCode) }}</div>
                </div>
                <a :href="a.url" target="_blank" rel="noopener" class="btn btn-primary btn-sm">打开 / 下载</a>
              </div>
              <div v-for="d in docs" :key="d.id" class="detail-doc-row">
                <div>
                  <h3>{{ d.name }}</h3>
                  <div class="mono">{{ d.code }} · {{ DOC_LABELS[d.type] }} · {{ d.date }}</div>
                </div>
                <button type="button" class="btn btn-line btn-sm" @click="toastItem(d.name)">获取资料</button>
              </div>
              <p v-if="docs.length" style="margin: 6px 0 0; font-size: 12px; color: var(--muted)">
                资料文件需索取，请点击「获取资料」并通过在线留言留下联系方式。
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
