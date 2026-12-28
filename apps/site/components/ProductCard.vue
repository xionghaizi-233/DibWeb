<script setup>
/**
 * 产品卡片：结构/class 对齐原站 pages.js 的产品网格卡片，compact 用于「同系列产品」小卡。
 */
const props = defineProps({
  product: { type: Object, required: true },
  compact: { type: Boolean, default: false }
});

const size = computed(() => (props.compact ? 110 : 140));
const pathText = computed(() => (props.product.path || []).join(' / '));
const corner = computed(() => (props.product.path || [])[2] || props.product.sub || '');
const unit = computed(() => props.product.unit || props.product.salesUnit || '');
</script>

<template>
  <NuxtLink v-if="compact" :to="`/products/${product.slug}`" class="product-card" v-spotlight>
    <div class="product-thumb" style="height: 150px">
      <img
        v-if="product.imageUrl"
        :src="product.imageUrl"
        :alt="product.title"
        style="width: 100%; height: 100%; object-fit: contain; background: var(--white); padding: 10px"
      />
      <span v-else v-html="art(product.art, size)"></span>
    </div>
    <div class="product-card-body">
      <h3 style="font-size: 14px">{{ product.title }}</h3>
      <div class="product-code">{{ productCode(product) }}</div>
    </div>
  </NuxtLink>

  <article v-else class="product-card" v-spotlight>
    <NuxtLink :to="`/products/${product.slug}`" class="product-thumb">
      <span class="corner">{{ corner }}</span>
      <img
        v-if="product.imageUrl"
        :src="product.imageUrl"
        :alt="product.title"
        style="width: 100%; height: 100%; object-fit: contain; background: var(--white); padding: 10px"
      />
      <span v-else v-html="art(product.art, size)"></span>
    </NuxtLink>
    <div class="product-card-body">
      <h3><NuxtLink :to="`/products/${product.slug}`">{{ product.title }}</NuxtLink></h3>
      <div class="product-code">{{ productCode(product) }} · {{ pathText }}</div>
      <p>{{ product.summary }}</p>
      <div class="product-card-foot">
        <span>
          <strong style="font-family: var(--font-mono); font-size: 15px; color: var(--navy)">{{ productPrice(product) }}</strong>
          <span v-if="unit" style="font-size: 11px; color: var(--muted); margin-left: 4px">/{{ unit }}</span>
        </span>
        <NuxtLink class="link" :to="`/products/${product.slug}`">查看详情 →</NuxtLink>
      </div>
    </div>
  </article>
</template>
