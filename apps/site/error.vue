<script setup>
const props = defineProps({
  error: { type: Object, default: () => ({}) }
});
const message = computed(() => {
  if (props.error?.statusCode === 404) return '页面不存在或内容已下线';
  return props.error?.statusMessage || '页面暂时无法访问';
});
useSeoMeta({ title: '页面不存在 | DIB 帝博生物' });
</script>

<template>
  <div>
    <section class="section bg-navy on-dark" style="min-height: 60vh; display: flex; align-items: center">
      <div class="container" style="text-align: center">
        <p class="mono" style="color: var(--teal); letter-spacing: 0.2em">{{ error.statusCode || 500 }}</p>
        <h1 class="section-title" style="color: var(--white); margin-top: 12px">{{ message }}</h1>
        <div style="display: flex; gap: 12px; justify-content: center; margin-top: 28px; flex-wrap: wrap">
          <NuxtLink to="/" class="btn btn-primary">返回首页</NuxtLink>
          <NuxtLink to="/products" class="btn btn-outline">产品中心</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
