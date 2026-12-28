<template>
  <LoginView v-if="!store.authenticated" />

  <div v-else class="app-shell">
    <aside class="sidebar" :class="{ open: mobileNav }">
      <div class="sidebar-brand">
        <img v-if="logoUrl" :src="logoUrl" alt="DIB 帝博生物">
        <span><strong>帝博生物</strong><small>DIB CMS · 内容管理</small></span>
      </div>
      <nav class="sidebar-nav">
        <div v-for="g in navGroups" :key="g.label" class="nav-group">
          <div class="nav-group-label">{{ g.label }}</div>
          <button
            v-for="item in g.items" :key="item.key"
            class="nav-item" :class="{ active: store.section === item.key }"
            @click="go(item.key)"
          >
            <Icon :name="item.icon" />
            <span>{{ item.label }}</span>
            <span v-if="item.key === 'inquiries' && newInquiries" class="badge">{{ newInquiries }}</span>
          </button>
        </div>
      </nav>
      <div class="sidebar-foot">DIB BIO · V3.1 / MYSQL</div>
    </aside>

    <div class="main-col">
      <header class="topbar">
        <div style="display:flex;align-items:center;gap:12px">
          <button class="icon-btn menu-btn" @click="mobileNav = !mobileNav">☰</button>
          <div>
            <h1>{{ title }}</h1>
            <div class="topbar-sub">{{ eyebrow }}</div>
          </div>
        </div>
        <div class="topbar-actions">
          <span v-if="store.dirty" class="dirty-hint">● 有未保存修改</span>
          <a href="/" target="_blank" rel="noopener" class="btn btn-line btn-sm">
            <Icon name="external" /> 查看官网
          </a>
          <button class="btn btn-navy btn-sm" @click="logout">退出</button>
        </div>
      </header>

      <main class="workspace">
        <DashboardView v-if="store.section === 'dashboard'" />
        <BrandsView v-else-if="store.section === 'brands'" />
        <CategoriesView v-else-if="store.section === 'categories'" />
        <ProductsView v-else-if="store.section === 'products'" />
        <ImportsView v-else-if="store.section === 'imports'" />
        <AttachmentsView v-else-if="store.section === 'attachments'" />
        <DocumentsView v-else-if="store.section === 'documents'" />
        <ContentView v-else-if="store.section === 'content'" />
        <SettingsView v-else-if="store.section === 'settings'" />
        <MediaView v-else-if="store.section === 'media'" />
        <InquiriesView v-else-if="store.section === 'inquiries'" />
        <AccountView v-else-if="store.section === 'account'" />
      </main>
    </div>

    <div v-if="store.toast" class="toast" :class="{ err: store.toastError }">{{ store.toast }}</div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { store, reloadSite, refreshAuth, notify } from './store.js';
import { logoutAdmin, getInquiries } from './api.js';
import Icon from './components/Icon.vue';
import LoginView from './views/LoginView.vue';
import DashboardView from './views/DashboardView.vue';
import BrandsView from './views/BrandsView.vue';
import CategoriesView from './views/CategoriesView.vue';
import ProductsView from './views/ProductsView.vue';
import ImportsView from './views/ImportsView.vue';
import AttachmentsView from './views/AttachmentsView.vue';
import DocumentsView from './views/DocumentsView.vue';
import ContentView from './views/ContentView.vue';
import SettingsView from './views/SettingsView.vue';
import MediaView from './views/MediaView.vue';
import InquiriesView from './views/InquiriesView.vue';
import AccountView from './views/AccountView.vue';

const mobileNav = ref(false);
const navGroups = [
  { label: '概览', items: [{ key: 'dashboard', label: '总览', icon: 'dashboard' }] },
  {
    label: '产品管理',
    items: [
      { key: 'brands', label: '品牌列表', icon: 'brands' },
      { key: 'categories', label: '产品分类', icon: 'categories' },
      { key: 'products', label: '产品信息管理', icon: 'products' },
      { key: 'imports', label: '产品导入', icon: 'imports' },
      { key: 'attachments', label: '产品附件管理', icon: 'attachments' }
    ]
  },
  {
    label: '站点内容',
    items: [
      { key: 'documents', label: '资料下载', icon: 'documents' },
      { key: 'content', label: '内容模块', icon: 'content' },
      { key: 'settings', label: '站点设置', icon: 'settings' }
    ]
  },
  {
    label: '媒体与运营',
    items: [
      { key: 'media', label: '媒体库', icon: 'media' },
      { key: 'inquiries', label: '咨询留言', icon: 'inquiries' },
      { key: 'account', label: '账号安全', icon: 'account' }
    ]
  }
];
const meta = {
  dashboard: ['总览', 'DASHBOARD · 站点运行概览'],
  brands: ['品牌列表', 'CATALOG · BRANDS'],
  categories: ['产品分类', 'CATALOG · CATEGORIES'],
  products: ['产品信息管理', 'CATALOG · PRODUCT INFORMATION'],
  imports: ['产品导入', 'CATALOG · BULK IMPORT'],
  attachments: ['产品附件管理', 'CATALOG · ATTACHMENTS'],
  documents: ['资料下载', 'CONTENT · DOCUMENTS'],
  content: ['内容模块', 'CONTENT · MODULES'],
  settings: ['站点设置', 'CONTENT · SITE SETTINGS'],
  media: ['媒体库', 'OPERATIONS · MEDIA LIBRARY'],
  inquiries: ['咨询留言', 'OPERATIONS · INQUIRIES'],
  account: ['账号安全', 'OPERATIONS · ACCOUNT']
};
const logoUrl = computed(() => (store.site?.settings?.logo || '').trim());
const title = computed(() => meta[store.section]?.[0] || '内容管理');
const eyebrow = computed(() => meta[store.section]?.[1] || 'DIB BIO · CONTENT MANAGEMENT');
const newInquiries = computed(() => (store.inquiries || []).filter(i => i.status === 'new').length);

function go(section) {
  store.section = section;
  store.dirty = false;
  mobileNav.value = false;
}
async function logout() {
  await logoutAdmin();
  store.authenticated = false;
  store.site = null;
  notify('已安全退出');
}
onMounted(async () => {
  try {
    await refreshAuth();
    if (store.authenticated) {
      await Promise.all([reloadSite(), getInquiries().then(r => { store.inquiries = Array.isArray(r) ? r : (r.items || []); }).catch(() => {})]);
    }
  } catch (e) { notify(e.message, true); }
});
</script>
