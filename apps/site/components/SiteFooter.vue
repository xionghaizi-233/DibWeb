<script setup>
/**
 * 全站页脚：结构与 class 名对齐原站 site.js 的 renderFooter。
 */
const props = defineProps({
  settings: { type: Object, default: () => ({}) }
});

const mediaUrl = useMediaUrl();
const brandName = computed(() => props.settings.brandName || '帝博生物');
const logo = computed(() => mediaUrl(props.settings.logo));
const address = computed(() => props.settings.address || '广州市黄埔区科学城');
const phoneDisplay = computed(() => props.settings.phoneDisplay || '020-XXXX XXXX');
const phoneHref = computed(() => props.settings.phoneHref || 'tel:02000000000');
const email = computed(() => props.settings.email || 'contact@dib-bio.example');
const copyright = computed(() => props.settings.copyright || '© 2026 广州帝博生物科技有限公司 版权所有');
const icp = computed(() => props.settings.icp || '粤ICP备XXXXXXXX号');
const icpUrl = computed(() => props.settings.icpUrl || 'https://beian.miit.gov.cn/');
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="brand">
            <img v-if="logo" class="brand-logo" :src="logo" :alt="brandName" />
            <span>
              <span class="brand-name">{{ brandName }}</span>
              <span class="brand-sub">DATA INVENTION BIOTECH</span>
            </span>
          </div>
          <p style="margin-top: 16px; font-size: 13px; line-height: 1.8; color: rgba(236, 234, 228, 0.72)">
            专注生命科学领域的科研试剂与耗材供应商，服务高校、医院与生物医药研发机构，以严谨品控与专业支持助力科研。
          </p>
        </div>

        <div>
          <h3>产品与方案</h3>
          <ul>
            <li><NuxtLink to="/products">产品中心</NuxtLink></li>
            <li><NuxtLink to="/gallery">产品图库</NuxtLink></li>
            <li><NuxtLink to="/solutions">解决方案与指南</NuxtLink></li>
            <li><NuxtLink to="/downloads">资料下载</NuxtLink></li>
          </ul>
        </div>

        <div>
          <h3>关于与服务</h3>
          <ul>
            <li><NuxtLink to="/about">关于我们</NuxtLink></li>
            <li><NuxtLink to="/about#cert">资质认证</NuxtLink></li>
            <li><NuxtLink to="/news">新闻动态</NuxtLink></li>
            <li><NuxtLink to="/contact#message">在线留言</NuxtLink></li>
          </ul>
        </div>

        <div>
          <h3>联系信息</h3>
          <ul>
            <li>地址：{{ address }}</li>
            <li>电话：<a :href="phoneHref" class="mono">{{ phoneDisplay }}</a></li>
            <li>邮箱：<a :href="`mailto:${email}`">{{ email }}</a></li>
            <li><NuxtLink to="/contact#message">在线留言 →</NuxtLink></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>{{ copyright }}</span>
        <a :href="icpUrl" target="_blank" rel="noopener noreferrer">{{ icp }}</a>
      </div>
    </div>
  </footer>
</template>
