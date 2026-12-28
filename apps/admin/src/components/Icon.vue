<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-for="(d, i) in paths" :key="i" :d="d" />
  </svg>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({ name: { type: String, required: true } });
const ICONS = {
  dashboard: ['M3 3h8v8H3z', 'M13 3h8v5h-8z', 'M13 10h8v11h-8z', 'M3 13h8v8H3z'],
  brands: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 21v-6h6v6', 'M9 10h.01M15 10h.01'],
  categories: ['M3 5h7v5H3z', 'M14 5h7v5h-7z', 'M8 15h8v5H8z', 'M6.5 10v2.5h11V10', 'M10 12.5V15'],
  products: ['M9 3h6v4l3 5v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8l3-5z', 'M6 14h12'],
  imports: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 17v3h16v-3'],
  attachments: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h6'],
  documents: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'],
  content: ['M4 5h16v14H4z', 'M8 9h8', 'M8 13h8', 'M8 16h5'],
  settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z'],
  media: ['M3 5h18v14H3z', 'M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M21 15l-5-5L5 19'],
  inquiries: ['M4 4h16v12H7l-3 3z', 'M8 9h8', 'M8 12h5'],
  account: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 17v3h16v-3'],
  upload: ['M12 21V9', 'M7 14l5-5 5 5', 'M4 4h16'],
  plus: ['M12 5v14', 'M5 12h14'],
  close: ['M5 5l14 14', 'M19 5L5 19'],
  external: ['M14 4h6v6', 'M20 4L10 14', 'M18 14v6H4V6h6']
};
const paths = computed(() => ICONS[props.name] || ICONS.products);
</script>
