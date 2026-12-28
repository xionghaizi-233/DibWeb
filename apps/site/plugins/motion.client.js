/**
 * 页面级动效编排：原站 motion.js 的「⑦ 产品轮播 / ⑩ typed.js / 首页光晕 / ④ 图库原位展开」。
 *
 * 原站是多页面（每次点击都整页重载，脚本只跑一次），Nuxt 是单页应用，
 * 因此这里在每次 page:finish 时先销毁上一页的实例（Swiper / Typed / 浮层），再按当前 DOM 重新初始化。
 */
import Typed from 'typed.js';
import Swiper from 'swiper';
import anime from 'animejs';
import { Navigation, Pagination, EffectCoverflow, Autoplay, Keyboard } from 'swiper/modules';

const DEFAULT_TYPED = [
  '高品质动物血清 · 稳定批次供应',
  '细胞培养基 · 配方成熟可靠',
  '缓冲液试剂 · 严格品控放行',
  '科研耗材 · 现货快速配送'
];

export default defineNuxtPlugin(nuxtApp => {
  if (import.meta.server) return;

  let disposers = [];
  const onDispose = fn => disposers.push(fn);

  function dispose() {
    disposers.forEach(fn => {
      try {
        fn();
      } catch {
        /* 单个实例销毁失败不影响后续清理 */
      }
    });
    disposers = [];
  }

  function init() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(pointer: fine)').matches;

    /* ---------- ⑩ typed.js：首屏打字机 ---------- */
    const typedTarget = document.getElementById('hero-typed');
    if (!reduced && typedTarget && typeof Typed === 'function') {
      let strings = DEFAULT_TYPED;
      try {
        const raw = JSON.parse(typedTarget.dataset.strings || '[]');
        if (Array.isArray(raw) && raw.length) strings = raw;
      } catch {
        /* 保持默认文案 */
      }
      const typed = new Typed(typedTarget, {
        strings,
        typeSpeed: 52,
        backSpeed: 30,
        backDelay: 1600,
        startDelay: 700,
        smartBackspace: true,
        loop: true,
        showCursor: true,
        cursorChar: '▍'
      });
      onDispose(() => typed.destroy());
    }

    /* ---------- ⑦ 产品轮播：Swiper 3D coverflow ---------- */
    const carouselView = document.getElementById('carousel-view');
    const carouselShell = document.getElementById('carousel-shell');
    const slides = carouselView ? [...carouselView.querySelectorAll('.carousel-slide')] : [];
    if (carouselView && slides.length && typeof Swiper === 'function') {
      let contentAnim = null;
      const syncCarousel = (swiper, initial) => {
        if (initial || reduced) return;
        const active = swiper.slides[swiper.activeIndex];
        const items = active ? [...active.querySelectorAll('.carousel-anim')] : [];
        if (items.length) {
          if (contentAnim) contentAnim.pause();
          contentAnim = anime({
            targets: items,
            opacity: [0, 1],
            translateY: [20, 0],
            delay: anime.stagger(90, { start: 70 }),
            duration: 820,
            easing: 'easeOutExpo'
          });
        }
        const icon = active && active.querySelector('svg.carousel-anim');
        if (icon) {
          anime({ targets: icon, scale: [0.6, 1], rotate: [-14, 0], duration: 900, easing: 'easeOutElastic(1, .7)' });
        }
      };
      const sw = new Swiper(carouselView, {
        modules: [Navigation, Pagination, EffectCoverflow, Autoplay, Keyboard],
        effect: 'coverflow',
        grabCursor: true,
        centeredSlides: true,
        slidesPerView: 'auto',
        spaceBetween: 12,
        loop: false,
        rewind: true,
        speed: reduced ? 0 : 900,
        coverflowEffect: { rotate: 32, stretch: -10, depth: 220, modifier: 1.15, slideShadows: false },
        autoplay: reduced ? false : { delay: 4800, disableOnInteraction: false, pauseOnMouseEnter: true },
        keyboard: { enabled: true, onlyInViewport: true },
        navigation: { nextEl: '#carousel-next', prevEl: '#carousel-prev' },
        pagination: {
          el: '#carousel-pagination',
          clickable: true,
          renderBullet: (i, cls) =>
            '<button type="button" class="' + cls + '" aria-label="切换到第 ' + (i + 1) + ' 张产品"></button>'
        },
        on: {
          init: s => syncCarousel(s, true),
          slideChangeTransitionStart: s => syncCarousel(s, false)
        }
      });
      slides.forEach((slide, i) => {
        slide.setAttribute('role', 'button');
        slide.setAttribute('tabindex', '0');
        slide.setAttribute('aria-label', '切换到第 ' + (i + 1) + ' 张产品');
        const go = () => {
          if (sw.activeIndex !== i) sw.slideTo(i);
        };
        const onKey = e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go();
          }
        };
        slide.addEventListener('click', go);
        slide.addEventListener('keydown', onKey);
        onDispose(() => {
          slide.removeEventListener('click', go);
          slide.removeEventListener('keydown', onKey);
        });
      });
      onDispose(() => {
        contentAnim?.pause();
        sw.destroy(true, true);
      });
    } else if (carouselShell) {
      carouselShell.classList.add('no-swiper');
      onDispose(() => carouselShell.classList.remove('no-swiper'));
    }

    /* ---------- 首屏光晕：跟随鼠标 ---------- */
    const heroGlow = document.getElementById('hero-glow');
    if (heroGlow && !reduced && fine) {
      const onMove = e => {
        const r = heroGlow.getBoundingClientRect();
        heroGlow.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        heroGlow.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      };
      heroGlow.addEventListener('pointermove', onMove);
      onDispose(() => heroGlow.removeEventListener('pointermove', onMove));
    }

    /* ---------- ④ 原位展开：图库卡片放大至全屏后缩回原位 ---------- */
    const galleryGrid = document.getElementById('gallery-grid');
    let activeExpand = null;

    function closeExpand() {
      if (!activeExpand) return;
      const { overlay, clone, source } = activeExpand;
      const from = source.getBoundingClientRect();
      const to = clone.getBoundingClientRect();
      clone.style.transform =
        'translate(' +
        (from.left + from.width / 2 - to.left - to.width / 2) +
        'px,' +
        (from.top + from.height / 2 - to.top - to.height / 2) +
        'px) scale(' +
        from.width / to.width +
        ',' +
        from.height / to.height +
        ')';
      clone.style.opacity = '0.35';
      overlay.classList.remove('is-open');
      activeExpand = null;
      setTimeout(
        () => {
          overlay.remove();
          document.body.style.overflow = '';
        },
        reduced ? 0 : 430
      );
    }

    function openExpand(source) {
      const rect = source.getBoundingClientRect();
      const overlay = document.createElement('div');
      overlay.className = 'expand-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', (source.dataset.title || '产品图片') + ' 预览');
      const clone = source.cloneNode(true);
      clone.classList.remove('spotlight', 'reveal-item');
      clone.querySelectorAll('.card-sheen').forEach(el => el.remove());
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'expand-close';
      close.setAttribute('aria-label', '关闭预览');
      close.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
      overlay.appendChild(close);
      overlay.appendChild(clone);
      document.body.appendChild(overlay);
      document.body.style.overflow = 'hidden';
      const to = clone.getBoundingClientRect();
      clone.style.transition = 'none';
      clone.style.transform =
        'translate(' +
        (rect.left + rect.width / 2 - to.left - to.width / 2) +
        'px,' +
        (rect.top + rect.height / 2 - to.top - to.height / 2) +
        'px) scale(' +
        rect.width / to.width +
        ',' +
        rect.height / to.height +
        ')';
      clone.style.opacity = '.4';
      clone.getBoundingClientRect();
      clone.style.transition = '';
      requestAnimationFrame(() => {
        overlay.classList.add('is-open');
        clone.style.transform = 'none';
        clone.style.opacity = '1';
      });
      close.addEventListener('click', closeExpand);
      overlay.addEventListener('click', e => {
        if (e.target === overlay) closeExpand();
      });
      close.focus();
      activeExpand = { overlay, clone, source };
    }

    if (galleryGrid) {
      galleryGrid.querySelectorAll('.masonry-item').forEach(el => {
        el.style.cursor = 'pointer';
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        const onClick = () => {
          if (!activeExpand) openExpand(el);
        };
        const onKey = e => {
          if ((e.key === 'Enter' || e.key === ' ') && !activeExpand) {
            e.preventDefault();
            openExpand(el);
          }
        };
        el.addEventListener('click', onClick);
        el.addEventListener('keydown', onKey);
        onDispose(() => {
          el.removeEventListener('click', onClick);
          el.removeEventListener('keydown', onKey);
        });
      });
    }

    const onEsc = e => {
      if (e.key === 'Escape' && activeExpand) closeExpand();
    };
    document.addEventListener('keydown', onEsc);
    onDispose(() => {
      document.removeEventListener('keydown', onEsc);
      if (activeExpand) {
        activeExpand.overlay.remove();
        document.body.style.overflow = '';
        activeExpand = null;
      }
    });
  }

  nuxtApp.hook('page:finish', () => {
    dispose();
    init();
  });
});
