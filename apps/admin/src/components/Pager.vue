<template>
  <div class="pager">
    <span>共 {{ total }} 条 · 第 {{ page }} / {{ pages }} 页</span>
    <div class="pager-pages">
      <button :disabled="page <= 1" @click="$emit('change', page - 1)">‹</button>
      <button v-for="n in windowPages" :key="n" :class="{ active: n === page }" @click="$emit('change', n)">{{ n }}</button>
      <button :disabled="page >= pages" @click="$emit('change', page + 1)">›</button>
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({ total: { type: Number, default: 0 }, page: { type: Number, default: 1 }, size: { type: Number, default: 20 } });
defineEmits(['change']);
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.size)));
const windowPages = computed(() => {
  const p = props.page, t = pages.value;
  const start = Math.max(1, Math.min(p - 2, t - 4));
  return Array.from({ length: Math.min(5, t - start + 1) }, (_, i) => start + i);
});
</script>
