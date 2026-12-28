<script setup>
/**
 * 联系我们：联系方式 + 区域服务网络 + 在线留言（提交到 /api/inquiries）。
 * 结构与 class 对齐原站 contact.html + assets/pages.js 的 contact 分支。
 */
const { data } = await useSiteData();
const config = useRuntimeConfig();
const site = computed(() => data.value || {});
const settings = computed(() => site.value.settings || {});

useSeoMeta({
  title: '联系我们 | DIB 帝博生物',
  description: '联系 DIB 帝博生物：区域服务网络、在线留言与联系方式。'
});
useHead({ link: [{ rel: 'canonical', href: '/contact' }] });

const phoneDisplay = computed(() => settings.value.phoneDisplay || '020-XXXX XXXX');
const phoneHref = computed(() => settings.value.phoneHref || 'tel:02000000000');
const email = computed(() => settings.value.email || 'contact@dib-bio.example');
const address = computed(() => settings.value.address || '广州市黄埔区科学城');

const REGIONS = [
  { area: '华南', provinces: '广东 · 广西 · 海南' },
  { area: '华东', provinces: '上海 · 江苏 · 浙江 · 安徽' },
  { area: '华北', provinces: '北京 · 天津 · 河北 · 山西' },
  { area: '华中与西南', provinces: '湖北 · 湖南 · 河南 · 四川 · 重庆' }
];

/* ---------- 验证计算 + 留言提交 ---------- */
const form = reactive({ name: '', unit: '', tel: '', email: '', content: '', captcha: '' });
const captcha = reactive({ a: 1, b: 1 });
const answer = computed(() => String(captcha.a + captcha.b));
const captchaText = computed(() => `${captcha.a} + ${captcha.b} = ?`);

function newCaptcha() {
  captcha.a = Math.floor(Math.random() * 9) + 1;
  captcha.b = Math.floor(Math.random() * 9) + 1;
  form.captcha = '';
}

// 仅客户端生成，避免 SSR 与 hydration 时题目不一致
onMounted(newCaptcha);

const error = ref('');
const status = ref('');
const submitting = ref(false);

function fail(msg) {
  error.value = msg;
  status.value = '';
}

async function onSubmit() {
  const name = form.name.trim();
  const unit = form.unit.trim();
  const tel = form.tel.trim();
  const mail = form.email.trim();
  const content = form.content.trim();

  if (!name || !unit || !tel || !content) return fail('请完整填写姓名、公司名称、联系电话与需求描述。');
  if (!/^[+0-9\s-]{6,20}$/.test(tel)) return fail('请填写有效的联系电话。');
  if (form.captcha.trim() !== answer.value) {
    newCaptcha();
    return fail('验证计算不正确，已更换一题。');
  }

  error.value = '';
  submitting.value = true;
  try {
    const res = await $fetch('/api/inquiries', {
      baseURL: config.public.apiBase || '',
      method: 'POST',
      body: {
        type: 'quote',
        name,
        contact: tel + (mail ? ' / ' + mail : ''),
        extraLabel: '公司名称',
        extra: unit,
        message: content
      }
    });
    status.value = '您的留言已登记（受理编号：' + res.id + '），我们将尽快安排对应区域的服务人员与您联系。';
    Object.assign(form, { name: '', unit: '', tel: '', email: '', content: '', captcha: '' });
    newCaptcha();
  } catch (e) {
    fail(e?.data?.error?.message || e?.message || '网络连接失败，请稍后重试或直接电话联系。');
  } finally {
    submitting.value = false;
  }
}

function onReset() {
  Object.assign(form, { name: '', unit: '', tel: '', email: '', content: '', captcha: '' });
  error.value = '';
  status.value = '';
  newCaptcha();
}
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">联系我们</span>
      </div>
    </div>

    <main>
      <section id="info" class="section bg-cream">
        <div class="container">
          <p class="eyebrow">Contact Us</p>
          <h1 class="section-title">联系我们</h1>
          <div class="tile-grid cols-3" style="margin-top: 28px">
            <div class="info-tile" v-spotlight>
              <h3 style="font-size: 15px">咨询电话</h3>
              <p class="mono" style="color: var(--teal-ink); font-size: 16px">
                <a id="contact-tel" :href="phoneHref">{{ phoneDisplay }}</a>
              </p>
            </div>
            <div class="info-tile" v-spotlight>
              <h3 style="font-size: 15px">业务邮箱</h3>
              <p>
                <a id="contact-email" :href="`mailto:${email}`" style="color: var(--teal-ink)">{{ email }}</a>
              </p>
            </div>
            <div class="info-tile" v-spotlight>
              <h3 style="font-size: 15px">公司地址</h3>
              <p id="contact-address">{{ address }}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="regions" class="section bg-stone">
        <div class="container">
          <p class="eyebrow">Service Network</p>
          <h2 class="section-title">区域服务网络</h2>
          <div class="card" style="overflow-x: auto; margin-top: 28px">
            <table class="spec-table region-table" style="min-width: 660px; margin: 0">
              <thead style="background: var(--cream); font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.1em; color: var(--muted)">
                <tr>
                  <th>服务区域</th>
                  <th>覆盖省份</th>
                  <th>对接方式</th>
                  <th>服务专线</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in REGIONS" :key="r.area">
                  <th>{{ r.area }}</th>
                  <td>{{ r.provinces }}</td>
                  <td>区域客户经理</td>
                  <td class="mono contact-tel-text" style="color: var(--teal-ink)">{{ phoneDisplay }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="message" class="section bg-cream">
        <div class="container tile-grid cols-2" style="align-items: start">
          <div>
            <p class="eyebrow">Leave a Message</p>
            <h2 class="section-title">在线留言</h2>
            <p class="section-desc">
              留下您的单位与需求信息，我们将安排对应区域的服务人员与您联系，提供产品选型与报价支持。
            </p>
          </div>

          <form id="message-form" class="card" style="padding: 28px" novalidate @submit.prevent="onSubmit">
            <div class="form-grid">
              <div class="field">
                <label for="m-name">姓名 <span class="req">*</span></label>
                <input id="m-name" v-model="form.name" type="text" autocomplete="name" />
              </div>
              <div class="field">
                <label for="m-unit">公司名称 <span class="req">*</span></label>
                <input id="m-unit" v-model="form.unit" type="text" autocomplete="organization" />
              </div>
              <div class="field">
                <label for="m-tel">联系电话 <span class="req">*</span></label>
                <input id="m-tel" v-model="form.tel" type="tel" autocomplete="tel" />
              </div>
              <div class="field">
                <label for="m-email">电子邮箱</label>
                <input id="m-email" v-model="form.email" type="email" autocomplete="email" />
              </div>
            </div>
            <div class="field" style="margin-top: 14px">
              <label for="m-content">需求描述 <span class="req">*</span></label>
              <textarea id="m-content" v-model="form.content" rows="4"></textarea>
            </div>
            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px">
              <span style="font-size: 12px; font-weight: 600; color: var(--navy)">
                验证计算 <span style="color: var(--copper)">*</span>
              </span>
              <span
                id="captcha-text"
                style="padding: 6px 10px; border: 1px solid var(--line); border-radius: var(--r-sm); font-family: var(--font-mono); color: var(--teal-ink)"
              >
                {{ captchaText }}
              </span>
              <input
                id="m-captcha"
                v-model="form.captcha"
                type="text"
                inputmode="numeric"
                style="width: 80px; padding: 8px 10px; border: 1px solid var(--line); border-radius: var(--r-sm)"
              />
              <button
                id="captcha-refresh"
                type="button"
                style="border: 0; background: none; color: var(--teal-ink); font-size: 12px; text-decoration: underline"
                @click="newCaptcha"
              >
                换一题
              </button>
            </div>

            <p v-if="error" id="m-error" class="status-msg err" role="alert">{{ error }}</p>
            <div style="display: flex; align-items: center; gap: 16px; margin-top: 20px">
              <button type="submit" class="btn btn-primary" :disabled="submitting">
                {{ submitting ? '提交中…' : '提交留言' }}
              </button>
              <button type="reset" class="btn btn-line" @click.prevent="onReset">重置</button>
            </div>
            <p v-if="status" id="m-status" class="status-msg ok" role="status">{{ status }}</p>
          </form>
        </div>
      </section>
    </main>
  </div>
</template>
