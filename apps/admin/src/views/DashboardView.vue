<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">DASHBOARD · OVERVIEW</div>
        <h2>总览</h2>
        <p>站点内容、产品目录与咨询动态一览，所有修改保存后前台即时生效</p>
      </div>
      <div class="btn-row">
        <a href="/" target="_blank" rel="noopener" class="btn btn-line btn-sm">访问官网 ↗</a>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="num">{{ site?.products?.length || 0 }}</div><div class="label">产品 SKU</div></div>
      <div class="stat-card"><div class="num">{{ site?.brands?.length || 0 }}</div><div class="label">合作品牌</div></div>
      <div class="stat-card"><div class="num">{{ site?.categories?.length || 0 }}</div><div class="label">分类节点</div></div>
      <div class="stat-card"><div class="num">{{ site?.productAttachments?.length || 0 }}</div><div class="label">产品附件</div></div>
      <div class="stat-card copper"><div class="num">{{ inquiries.filter(i => i.status === 'new').length }}</div><div class="label">待处理咨询</div></div>
      <div class="stat-card"><div class="num">{{ site?.media?.length || 0 }}</div><div class="label">媒体文件</div></div>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h3>产品管理快捷入口</h3><p>品牌 → 分类 → 产品信息 → 批量导入 → 附件管理</p></div>
      </div>
      <div class="quick-grid">
        <button v-for="q in catalogQuick" :key="q.key" class="quick-card" @click="store.section = q.key">
          <h3>{{ q.title }}</h3><p>{{ q.desc }}</p>
        </button>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><div><h3>站点信息</h3><p>当前生效的品牌与联系方式</p></div><button class="btn btn-line btn-sm" @click="store.section='settings'">去修改</button></div>
        <div class="grid-2" style="gap:12px">
          <div><span class="pill">品牌</span><div style="margin-top:8px">{{ site?.settings?.brandName }} / {{ site?.settings?.companyName }}</div></div>
          <div><span class="pill">咨询电话</span><div style="margin-top:8px" class="mono">{{ site?.settings?.phoneDisplay }}</div></div>
          <div><span class="pill">业务邮箱</span><div style="margin-top:8px" class="mono">{{ site?.settings?.email }}</div></div>
          <div><span class="pill">备案号</span><div style="margin-top:8px" class="mono">{{ site?.settings?.icp }}</div></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3>内容与运营</h3><p>常用内容维护入口</p></div></div>
        <div class="quick-grid">
          <button v-for="q in siteQuick" :key="q.key" class="quick-card" @click="store.section = q.key">
            <h3>{{ q.title }}</h3><p>{{ q.desc }}</p>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { store } from '../store.js';
import { getInquiries } from '../api.js';

const site = computed(() => store.site);
const inquiries = ref([]);
const catalogQuick = [
  { key: 'brands', title: '品牌列表', desc: 'DIB 自有品牌与启用状态' },
  { key: 'categories', title: '产品分类', desc: '多级分类树与 Excel 字典' },
  { key: 'products', title: '产品信息管理', desc: '货号、规格、价格与上下架' },
  { key: 'imports', title: '产品导入', desc: 'Excel 模板下载与批量导入' },
  { key: 'attachments', title: '产品附件管理', desc: '说明书 / 证书 / 质检报告 / MSDS' }
];
const siteQuick = [
  { key: 'documents', title: '资料下载', desc: '详情页通用资料' },
  { key: 'content', title: '内容模块', desc: '核心数据与新闻' },
  { key: 'media', title: '媒体库', desc: '图片上传管理' },
  { key: 'inquiries', title: '咨询留言', desc: '报价与选型需求' }
];
onMounted(async () => { try { const r = await getInquiries(); inquiries.value = Array.isArray(r) ? r : (r.items || []); } catch { /* ignore */ } });
</script>
