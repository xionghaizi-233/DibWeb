<script setup>
/**
 * 右下角玻璃停靠栏 + 页面总览浮层。
 * DOM/class 与原站 motion.js「⑥ 一键总览 / ⑧ 玻璃停靠栏」一致，仅把 .html 链接换成 Nuxt 路由。
 */
import gsap from 'gsap';

const route = useRoute();
const router = useRouter();

const PAGES = [
  { to: '/', code: 'INDEX', label: '网站首页', desc: '首屏与核心入口' },
  { to: '/products', code: 'PRODUCTS', label: '产品中心', desc: '多级分类与产品网格' },
  { to: '/gallery', code: 'GALLERY', label: '产品图库', desc: '瀑布流图片墙' },
  { to: '/solutions', code: 'SOLUTIONS', label: '解决方案', desc: '实验指南与要点' },
  { to: '/downloads', code: 'DOWNLOADS', label: '资料下载', desc: '说明书与技术手册' },
  { to: '/about', code: 'ABOUT', label: '关于我们', desc: '发展历程与资质' },
  { to: '/news', code: 'NEWS', label: '新闻动态', desc: '公司动态与展会' },
  { to: '/contact', code: 'CONTACT', label: '联系我们', desc: '区域网络与在线留言' }
];

const dockOpen = ref(false);
const dormant = ref(false);
const overviewOpen = ref(false);
const localSections = ref([]);
const dockActions = ref(null);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setDockOpen(next) {
  dockOpen.value = next;
  dormant.value = false;
  if (reduced() || !gsap) return;
  const btns = dockActions.value ? [...dockActions.value.querySelectorAll('.dock-btn')] : [];
  if (!btns.length) return;
  gsap.killTweensOf(btns);
  if (next) {
    gsap.fromTo(
      btns,
      { y: 14, autoAlpha: 0, scale: 0.86 },
      { y: 0, autoAlpha: 1, scale: 1, duration: 0.42, stagger: 0.08, ease: 'back.out(2)', clearProps: 'transform,opacity,visibility' }
    );
  } else {
    gsap.set(btns, { clearProps: 'transform,opacity,visibility' });
  }
}

function openOverview() {
  const sections = [...document.querySelectorAll('main section[id]')]
    .slice(0, 6)
    .map(s => ({
      to: `#${s.id}`,
      code: s.id.toUpperCase(),
      label: s.dataset.title || s.getAttribute('aria-labelledby') || s.id,
      desc: '当前页面区块'
    }));
  localSections.value = sections;
  overviewOpen.value = true;
  document.body.classList.add('overview-mode');
  document.getElementById('overview-close')?.focus();
}

function closeOverview() {
  overviewOpen.value = false;
  document.body.classList.remove('overview-mode');
}

function goTarget(item) {
  closeOverview();
  if (item.to.startsWith('#')) {
    const el = document.querySelector(item.to);
    if (!el) return;
    setTimeout(
      () => window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 68), behavior: reduced() ? 'auto' : 'smooth' }),
      620
    );
    return;
  }
  router.push(item.to);
}

function scrollTop() {
  setDockOpen(false);
  window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
}

function onScroll() {
  const y = window.scrollY;
  if (!dockOpen.value) {
    if (y - lastY > 4 && y > 240) dormant.value = true;
    else if (y - lastY < -4 || y <= 240) dormant.value = false;
  }
  lastY = y;
}
let lastY = 0;

function onDocClick(e) {
  if (dockOpen.value && !e.target.closest('#glass-dock')) setDockOpen(false);
  if (overviewOpen.value && e.target === document.querySelector('.overview-panel')) closeOverview();
}

function onKeydown(e) {
  if (e.key !== 'Escape') return;
  if (dockOpen.value) setDockOpen(false);
  if (overviewOpen.value) closeOverview();
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKeydown);
  document.body.classList.remove('overview-mode');
});

watch(() => route.fullPath, closeOverview);
</script>

<template>
  <div>
    <nav id="glass-dock" class="glass-dock" :class="{ 'is-open': dockOpen, 'is-dormant': dormant }" aria-label="快捷导航">
      <div id="dock-actions" ref="dockActions" class="dock-actions">
        <button type="button" class="dock-btn" data-dock="top" aria-label="回到顶部" @click="scrollTop()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 19V5m-7 7 7-7 7 7" />
          </svg>
          <span class="dock-label">顶部</span>
        </button>
        <button type="button" class="dock-btn" data-dock="overview" aria-label="页面总览" @click="setDockOpen(false); overviewOpen ? closeOverview() : openOverview()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
          </svg>
          <span class="dock-label">总览</span>
        </button>
      </div>
      <button
        id="dock-toggle"
        type="button"
        class="dock-toggle"
        :aria-expanded="String(dockOpen)"
        aria-label="展开快捷导航"
        @click.stop="setDockOpen(!dockOpen)"
      >
        <svg class="dock-icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
        </svg>
        <svg class="dock-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </nav>

    <div
      class="overview-panel"
      :class="{ 'is-open': overviewOpen }"
      role="dialog"
      aria-modal="true"
      aria-label="页面总览导航"
    >
      <div class="overview-grid">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px">
          <h2 style="font-size: 22px; font-weight: 600; color: #fff">页面总览</h2>
          <button id="overview-close" type="button" class="btn btn-outline btn-sm" @click="closeOverview">退出总览</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px">
          <button
            v-for="item in [...PAGES, ...localSections]"
            :key="item.to"
            type="button"
            class="overview-card"
            :class="{ 'is-current': route.path === item.to }"
            :data-target="item.to"
            @click="goTarget(item)"
          >
            <span class="mono" style="font-size: 10px; color: #00b3a6">{{ item.code }}</span>
            <h3 style="color: #fff; font-size: 15px; margin: 6px 0 3px">{{ item.label }}</h3>
            <p style="font-size: 11px; color: rgba(236, 234, 228, 0.7); margin: 0">{{ item.desc }}</p>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
