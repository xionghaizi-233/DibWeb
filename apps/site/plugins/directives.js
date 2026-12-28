/**
 * 动效指令：把原站 motion.js 里的「② 卡片追光 / ③ 错落浮现 / ⑤ 磁吸按钮 / 数字计数 / animate.css 入场」
 * 改写成 Vue 指令，元素由 Vue 重新渲染时动效也会自动重新绑定。
 *
 * 视觉与参数（阈值、缓动、时长、错落步长）与原站 motion.js 保持一致；
 * 服务端只输出占位属性，不产生任何运行时逻辑。
 */
import gsap from 'gsap';
import anime from 'animejs';

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointerFine = () => window.matchMedia('(pointer: fine)').matches;

export default defineNuxtPlugin(nuxtApp => {
  /* ---------- ③ 错落浮现：进入视口播放一次入场动画（默认可见，绝不白屏） ---------- */
  nuxtApp.vueApp.directive('reveal', {
    getSSRProps: () => ({}),
    mounted(el, binding) {
      if (prefersReduced() || !('IntersectionObserver' in window)) return;
      const i = Number(binding.value) || 0;
      el.style.setProperty('--reveal-i', String(i % 6));
      el.classList.add('reveal-item');
      const play = () => setTimeout(() => el.classList.add('is-revealed'), (i % 6) * 70);
      const obs = new IntersectionObserver(
        (entries, o) => {
          entries.forEach(en => {
            if (en.isIntersecting) {
              play();
              o.unobserve(en.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }
      );
      obs.observe(el);
      el.__dibReveal = obs;
    },
    unmounted(el) {
      el.__dibReveal?.disconnect();
    }
  });

  /* ---------- ② 卡片追光：GSAP 弹性光晕 + 边框流光 + anime.js 扫光 ---------- */
  nuxtApp.vueApp.directive('spotlight', {
    getSSRProps: () => ({}),
    mounted(el) {
      if (prefersReduced() || !pointerFine()) return;
      el.classList.add('spotlight');
      const glow = { x: 50, y: 50 };
      const beam = { a: 0 };
      let sheen = null;
      if (anime) {
        sheen = document.createElement('span');
        sheen.className = 'card-sheen';
        sheen.setAttribute('aria-hidden', 'true');
        el.appendChild(sheen);
      }
      const applyGlow = () => {
        el.style.setProperty('--sx', glow.x.toFixed(2) + '%');
        el.style.setProperty('--sy', glow.y.toFixed(2) + '%');
      };
      let moveX = null;
      let moveY = null;
      let moveBeam = null;
      if (gsap && gsap.quickTo) {
        moveX = gsap.quickTo(glow, 'x', { duration: 0.55, ease: 'power3.out', onUpdate: applyGlow });
        moveY = gsap.quickTo(glow, 'y', { duration: 0.55, ease: 'power3.out', onUpdate: applyGlow });
        moveBeam = gsap.quickTo(beam, 'a', {
          duration: 0.6,
          ease: 'power3.out',
          onUpdate: () => el.style.setProperty('--beam-angle', beam.a.toFixed(1) + 'deg')
        });
      }
      const onMove = e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        if (moveX) {
          moveX(px * 100);
          moveY(py * 100);
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const target = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
          const delta = ((target - beam.a + 540) % 360) - 180;
          moveBeam(beam.a + delta);
        } else {
          el.style.setProperty('--sx', (px * 100).toFixed(2) + '%');
          el.style.setProperty('--sy', (py * 100).toFixed(2) + '%');
        }
      };
      const onEnter = () => {
        if (!sheen || !anime) return;
        anime.remove(sheen);
        anime({
          targets: sheen,
          translateX: ['-120%', '120%'],
          opacity: [0, 1, 0],
          duration: 900,
          easing: 'easeInOutQuad'
        });
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerenter', onEnter);
      el.__dibSpot = { onMove, onEnter, sheen };
    },
    unmounted(el) {
      const s = el.__dibSpot;
      if (!s) return;
      el.removeEventListener('pointermove', s.onMove);
      el.removeEventListener('pointerenter', s.onEnter);
      s.sheen?.remove();
      el.classList.remove('spotlight');
      delete el.__dibSpot;
    }
  });

  /* ---------- ⑤ 磁吸按钮 ---------- */
  nuxtApp.vueApp.directive('magnetic', {
    getSSRProps: () => ({}),
    mounted(el) {
      if (prefersReduced() || !pointerFine()) return;
      el.classList.add('magnetic');
      const onMove = e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        el.style.setProperty('--tx', Math.max(-10, Math.min(10, dx * 8)).toFixed(1) + 'px');
        el.style.setProperty('--ty', Math.max(-8, Math.min(8, dy * 6)).toFixed(1) + 'px');
        el.classList.add('is-magnetic');
      };
      const onLeave = () => {
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
        el.classList.remove('is-magnetic');
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.__dibMagnetic = { onMove, onLeave };
    },
    unmounted(el) {
      const m = el.__dibMagnetic;
      if (!m) return;
      el.removeEventListener('pointermove', m.onMove);
      el.removeEventListener('pointerleave', m.onLeave);
      el.classList.remove('magnetic', 'is-magnetic');
      delete el.__dibMagnetic;
    }
  });

  /* ---------- 数字滚动计数（首屏核心数据） ---------- */
  nuxtApp.vueApp.directive('count', {
    getSSRProps: () => ({}),
    mounted(el, binding) {
      const { value = 0, decimals = 0, suffix = '' } = binding.value || {};
      if (prefersReduced() || !('IntersectionObserver' in window)) return;
      const obs = new IntersectionObserver(
        (entries, o) => {
          entries.forEach(en => {
            if (!en.isIntersecting) return;
            const target = Number(value);
            const dec = Number(decimals || 0);
            const start = performance.now();
            const dur = 1100;
            const tick = now => {
              const p = Math.min(1, (now - start) / dur);
              const ease = 1 - Math.pow(1 - p, 3);
              el.textContent = (target * ease).toFixed(dec) + suffix;
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
            o.unobserve(el);
          });
        },
        { threshold: 0.4 }
      );
      obs.observe(el);
      el.__dibCount = obs;
    },
    unmounted(el) {
      el.__dibCount?.disconnect();
    }
  });

  /* ---------- ⑨ animate.css：预制入场素材（滚动触发，默认可见） ---------- */
  nuxtApp.vueApp.directive('ac', {
    getSSRProps: () => ({}),
    mounted(el, binding) {
      if (prefersReduced()) return;
      const run = () => {
        el.style.setProperty('--animate-delay', el.dataset.acDelay || '0s');
        el.classList.add('animate__animated', 'animate__' + (binding.value || 'fadeInUp'));
      };
      if (!('IntersectionObserver' in window)) {
        run();
        return;
      }
      const obs = new IntersectionObserver(
        (entries, o) => {
          entries.forEach(en => {
            if (en.isIntersecting) {
              run();
              o.unobserve(en.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      obs.observe(el);
      el.__dibAc = obs;
    },
    unmounted(el) {
      el.__dibAc?.disconnect();
    }
  });
});
