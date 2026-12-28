<script setup>
const { data } = await useSiteData();
const site = computed(() => data.value || {});
</script>

<template>
  <div>
    <a class="skip-link" href="#main">跳到主要内容</a>
    <SiteHeader :settings="site.settings || {}" :categories="site.categories || []" />
    <div id="main">
      <slot />
    </div>
    <SiteFooter :settings="site.settings || {}" />
    <SiteDock />
  </div>
</template>
