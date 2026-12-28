<script setup>
/**
 * 关于我们：公司简介 / 发展历程 / 组织架构 / 企业文化 / 资质认证。
 * 结构与 class 对齐原站 about.html。
 */
useSeoMeta({
  title: '关于我们 | DIB 帝博生物',
  description: '了解广州帝博生物科技有限公司的发展历程、组织架构、企业文化与资质认证。'
});
useHead({ link: [{ rel: 'canonical', href: '/about' }] });

const MILESTONES = [
  { year: '2016', text: '公司成立，聚焦生命科学科研试剂与耗材供应。' },
  { year: '2019', text: '建立批次质检与冷链配送流程，完善血清与细胞培养产品线。' },
  { year: '2022', text: '升级仓储与库存管理，扩充常用试剂与实验耗材规格。' },
  { year: '2026', text: '形成覆盖选型、质控、配送与技术响应的一站式服务网络。' }
];

const ORG = [
  { title: '产品与供应链', desc: '产品选型、批次采购、库存与冷链仓储管理。' },
  { title: '质量与品控', desc: '来料检验、批次留样、放行审核与文件追溯。' },
  { title: '技术与选型支持', desc: '实验方案建议、产品应用答疑与售后跟进。' },
  { title: '客户与订单服务', desc: '报价、订单履约、配送协调与资料提供。' }
];

const VALUES = [
  { no: 'VALUE 01', title: '批次稳定', desc: '以可追溯的质检记录与批号管理，保障实验结果的重复性。' },
  { no: 'VALUE 02', title: '响应及时', desc: '技术团队快速响应选型与售后需求，减少实验等待时间。' },
  { no: 'VALUE 03', title: '长期合作', desc: '以透明的文件与稳定的供应，陪伴科研机构长期开展实验。' }
];

const CERTS = [
  { title: 'ISO 9001 质量管理体系', desc: '覆盖采购、检验与放行流程' },
  { title: 'ISO 13485 质量体系', desc: '面向医疗器械相关质量管理' },
  { title: '批次质检放行报告', desc: '随货提供并支持批号追溯' }
];
</script>

<template>
  <div>
    <div class="breadcrumb">
      <div class="container">
        <NuxtLink to="/">首页</NuxtLink><span class="sep">→</span><span class="current">关于我们</span>
      </div>
    </div>

    <main>
      <section id="intro" class="section bg-cream">
        <div class="container" style="max-width: 900px">
          <p class="eyebrow">About DIB</p>
          <h1 class="section-title">关于帝博生物</h1>
          <p class="section-desc">
            广州帝博生物科技有限公司专注生命科学领域的科研试剂与耗材供应，服务高校、医院与生物医药研发机构，以严谨品控与专业支持助力科研。
          </p>
          <p class="section-desc">
            从产品选型、批次质检到冷链配送与技术响应，我们建立可追溯的质量管理流程，让每一批试剂都能稳定服务于实验结果的重复性。
          </p>
        </div>
      </section>

      <section id="history" class="section bg-stone">
        <div class="container tile-grid cols-2">
          <div>
            <p class="eyebrow">Milestones</p>
            <h2 class="section-title">发展历程</h2>
            <div class="timeline" style="margin-top: 28px; background: var(--navy); color: var(--stone); padding: 28px 28px 28px 44px; border-radius: var(--r-md)">
              <div v-for="(m, i) in MILESTONES" :key="m.year" class="timeline-item" v-reveal="i">
                <span class="mono" style="font-size: 12px; color: var(--teal)">{{ m.year }}</span>
                <p style="margin: 4px 0 0; font-size: 13px">{{ m.text }}</p>
              </div>
            </div>
          </div>

          <div id="org">
            <p class="eyebrow">Organization</p>
            <h2 class="section-title">组织架构</h2>
            <div class="tile-grid" style="margin-top: 28px">
              <div v-for="(o, i) in ORG" :key="o.title" class="info-tile" v-spotlight v-reveal="i">
                <h3 style="font-size: 15px">{{ o.title }}</h3>
                <p>{{ o.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="culture" class="section bg-cream">
        <div class="container">
          <p class="eyebrow">Our Values</p>
          <h2 class="section-title">企业文化</h2>
          <div class="tile-grid cols-3" style="margin-top: 28px">
            <div v-for="(v, i) in VALUES" :key="v.no" class="info-tile" v-spotlight v-reveal="i">
              <span class="mono" style="font-size: 11px; color: var(--copper)">{{ v.no }}</span>
              <h3 style="margin-top: 8px; font-size: 17px">{{ v.title }}</h3>
              <p>{{ v.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="cert" class="section bg-navy on-dark">
        <div class="container">
          <p class="eyebrow">Certifications</p>
          <h2 class="section-title">资质与认证文件</h2>
          <p class="section-desc">完整证照与批次质检文件可按产品范围核验，如需查阅请联系我们。</p>
          <div class="tile-grid cols-3" style="margin-top: 28px">
            <div
              v-for="(c, i) in CERTS"
              :key="c.title"
              class="info-tile"
              style="background: rgba(255, 255, 255, 0.06); border-color: rgba(255, 255, 255, 0.14)"
              v-reveal="i"
            >
              <h3 style="color: var(--white); font-size: 15px">{{ c.title }}</h3>
              <p style="color: var(--stone)">{{ c.desc }}</p>
            </div>
          </div>
          <div style="margin-top: 28px">
            <NuxtLink to="/contact#message" class="btn btn-primary" v-magnetic>索取资质文件</NuxtLink>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
