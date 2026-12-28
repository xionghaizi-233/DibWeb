<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">CATALOG · ATTACHMENTS</div>
        <h2>产品附件管理</h2>
        <p>维护说明书、证书、质检报告、MSDS 与产品图片，并绑定到具体产品</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-line btn-sm" @click="openType"><Icon name="plus" /> 新增附件类型</button>
        <button class="btn btn-primary btn-sm" @click="openAttachment"><Icon name="plus" /> 上传并绑定</button>
      </div>
    </div>

    <div class="card">
      <div class="tab-bar">
        <button class="tab" :class="{ active: tab === 'list' }" @click="tab = 'list'">
          产品附件<span class="tab-count">{{ attachments.length }}</span>
        </button>
        <button class="tab" :class="{ active: tab === 'types' }" @click="tab = 'types'">
          附件类型管理<span class="tab-count copper">{{ types.length }}</span>
        </button>
      </div>

      <!-- 附件类型管理（对应截图：说明书 / 证书 / 质检报告 / MSDS） -->
      <template v-if="tab === 'types'">
        <div class="filter-bar">
          <input v-model="tq.name" class="input" style="width:190px" placeholder="类型名称">
          <input v-model="tq.code" class="input" style="width:190px" placeholder="输入类型编码">
          <select v-model="tq.enabled" class="input" style="width:150px">
            <option value="">启用状态：全部</option><option value="1">启用</option><option value="0">停用</option>
          </select>
          <div class="filter-actions">
            <button class="btn btn-primary btn-sm" @click="tApplied = { ...tq }"><Icon name="search" /> 筛选</button>
            <button class="btn btn-line btn-sm" @click="Object.assign(tq, { name: '', code: '', enabled: '' }); Object.assign(tApplied, tq)">重置</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead><tr><th style="width:36px"><input type="checkbox"></th><th>ID</th><th>类型名称</th><th>类型编码</th><th>类型描述</th><th>排序</th><th>启用状态</th><th>创建时间</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="t in filteredTypes" :key="t.id">
                <td><input type="checkbox"></td>
                <td class="mono muted">{{ t.id }}</td>
                <td class="cell-main">{{ t.name }}</td>
                <td><span class="pill mono">{{ t.code }}</span></td>
                <td>{{ t.description || '—' }}</td>
                <td class="mono">{{ t.sort_order }}</td>
                <td><button class="switch" :class="{ on: t.enabled }" @click="toggleType(t)"></button></td>
                <td class="mono muted">{{ (t.createdAt || '').slice(0, 16).replace('T', ' ') }}</td>
                <td>
                  <div class="cell-actions">
                    <button class="link-btn" @click="viewType(t)">查看</button>
                    <button class="link-btn" @click="editType(t)">编辑</button>
                    <button class="link-btn solid" @click="removeType(t)">删除</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="!filteredTypes.length" class="empty">没有匹配的附件类型</p>
        </div>
      </template>

      <!-- 产品附件列表 -->
      <template v-else>
        <div class="filter-bar">
          <input v-model="aq.keyword" class="input grow" placeholder="产品名称 / 编号 / 附件名称">
          <select v-model="aq.typeCode" class="input" style="width:150px">
            <option value="">附件类型：全部</option>
            <option v-for="t in types" :key="t.code" :value="t.code">{{ t.name }}（{{ t.code }}）</option>
          </select>
          <div class="filter-actions">
            <button class="btn btn-primary btn-sm" @click="aApplied = { ...aq }"><Icon name="search" /> 筛选</button>
            <button class="btn btn-line btn-sm" @click="resetAttachmentFilter">重置</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead><tr><th>ID</th><th>关联产品</th><th>附件类型</th><th>附件名称</th><th>文件</th><th>大小</th><th>启用</th><th>创建时间</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="a in filteredAttachments" :key="a.id">
                <td class="mono muted">{{ a.id }}</td>
                <td>
                  <div class="cell-main">{{ productTitle(a.productId) }}</div>
                  <div class="cell-sub mono">{{ a.productId }}</div>
                </td>
                <td><span class="pill" :class="typeTone(a.typeCode)">{{ typeName(a.typeCode) }}</span></td>
                <td class="cell-main">{{ a.name }}</td>
                <td><a :href="a.url" target="_blank" rel="noopener" class="link-btn">打开 / 下载 ↗</a></td>
                <td class="mono">{{ formatSize(a.size) }}</td>
                <td><button class="switch" :class="{ on: a.enabled }" @click="toggleAttachment(a)"></button></td>
                <td class="mono muted">{{ (a.createdAt || '').slice(0, 10) }}</td>
                <td>
                  <div class="cell-actions">
                    <button class="link-btn" @click="editAttachment(a)">编辑</button>
                    <button class="link-btn solid" @click="removeAttachment(a)">删除</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="!filteredAttachments.length" class="empty">暂无产品附件，点击「上传并绑定」添加说明书、质检报告或 MSDS</p>
        </div>
      </template>
    </div>

    <!-- 类型抽屉 -->
    <div v-if="typeEdit" class="drawer-mask" @click.self="typeEdit = null">
      <div class="drawer">
        <div class="drawer-head">
          <div><h3>{{ typeEdit._new ? '新增附件类型' : (typeReadonly ? '附件类型详情' : '编辑附件类型') }}</h3><p>CATALOG · ATTACHMENT TYPE</p></div>
          <button class="btn btn-ghost btn-sm" @click="typeEdit = null"><Icon name="close" /></button>
        </div>
        <div class="drawer-body">
          <div class="drawer-section">
            <h4>类型定义</h4>
            <div class="grid-2">
              <div class="field"><label>ID</label><input v-model="typeEdit.id" class="mono" :disabled="!typeEdit._new || typeReadonly"></div>
              <div class="field"><label>类型编码（唯一）</label><input v-model="typeEdit.code" class="mono" placeholder="MANUAL / CERT / QC / MSDS" :disabled="typeReadonly"></div>
              <div class="field"><label>类型名称</label><input v-model="typeEdit.name" :disabled="typeReadonly"></div>
              <div class="field"><label>排序</label><input v-model.number="typeEdit.sort_order" type="number" :disabled="typeReadonly"></div>
              <div class="field" style="grid-column:1 / -1"><label>类型描述</label><textarea v-model="typeEdit.description" rows="3" :disabled="typeReadonly"></textarea></div>
              <div class="field"><label>启用状态</label><label class="checkbox-row"><input type="checkbox" v-model="typeEdit.enabled" :disabled="typeReadonly"> 启用</label></div>
            </div>
          </div>
        </div>
        <div class="drawer-foot">
          <button class="btn btn-line" @click="typeEdit = null">{{ typeReadonly ? '关闭' : '取消' }}</button>
          <button v-if="!typeReadonly" class="btn btn-primary" @click="applyType">确定</button>
        </div>
      </div>
    </div>

    <!-- 附件抽屉 -->
    <div v-if="attEdit" class="drawer-mask" @click.self="attEdit = null">
      <div class="drawer">
        <div class="drawer-head">
          <div><h3>{{ attEdit._new ? '上传并绑定产品附件' : '编辑产品附件' }}</h3><p>CATALOG · PRODUCT ATTACHMENT</p></div>
          <button class="btn btn-ghost btn-sm" @click="attEdit = null"><Icon name="close" /></button>
        </div>
        <div class="drawer-body">
          <div class="drawer-section">
            <h4>上传文件</h4>
            <label class="upload-box">
              <Icon name="upload" />
              <strong>{{ attEdit.filename || '选择 PDF / Word / Excel / 图片 / ZIP / CSV' }}</strong>
              <span class="muted">单文件 ≤ 20 MB，上传后自动填入可访问 URL</span>
              <input type="file" hidden @change="onAttachFile">
            </label>
            <div class="field" style="margin-top:12px"><label>文件 URL</label><input v-model="attEdit.url" class="mono" placeholder="/uploads/ATT-FILE-xxx.pdf"></div>
          </div>
          <div class="drawer-section">
            <h4>绑定信息</h4>
            <div class="grid-2">
              <div class="field"><label>关联产品</label>
                <select v-model="attEdit.productId"><option value="">请选择产品</option><option v-for="p in products" :key="p.id" :value="p.id">{{ p.catalogNo ? '[' + p.catalogNo + '] ' : '' }}{{ p.title }}</option></select>
              </div>
              <div class="field"><label>附件类型</label>
                <select v-model="attEdit.typeCode"><option v-for="t in types" :key="t.code" :value="t.code">{{ t.name }}（{{ t.code }}）</option></select>
              </div>
              <div class="field" style="grid-column:1 / -1"><label>附件显示名称</label><input v-model="attEdit.name" placeholder="如：YB115685-100 质检报告"></div>
              <div class="field"><label>排序</label><input v-model.number="attEdit.sort_order" type="number"></div>
              <div class="field"><label>启用</label><label class="checkbox-row"><input type="checkbox" v-model="attEdit.enabled"> 前台可见</label></div>
            </div>
          </div>
        </div>
        <div class="drawer-foot">
          <button class="btn btn-line" @click="attEdit = null">取消</button>
          <button class="btn btn-primary" @click="applyAttachment">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import {
  uploadAttachment, createCatalogRecord, updateCatalogRecord, deleteCatalogRecord
} from '../api.js';
import Icon from '../components/Icon.vue';

const tab = ref('list');
const types = ref([]);
const attachments = ref([]);
const saving = ref(false);
const typeEdit = ref(null), typeReadonly = ref(false);
const attEdit = ref(null);
const tq = reactive({ name: '', code: '', enabled: '' });
const tApplied = reactive({ name: '', code: '', enabled: '' });
const aq = reactive({ keyword: '', typeCode: '' });
const aApplied = reactive({ keyword: '', typeCode: '' });

watch(() => store.site, s => {
  types.value = (s?.attachmentTypes || []).map(t => ({ ...t }));
  attachments.value = (s?.productAttachments || []).map(a => ({ ...a }));
  if (store.filterProductId) {
    aq.keyword = ''; aApplied.keyword = ''; aApplied.typeCode = '';
    aq.typeCode = ''; tab.value = 'list';
    store.filterProductId = '';
  }
}, { immediate: true });

const products = computed(() => store.site?.products || []);
const productTitle = id => products.value.find(p => p.id === id)?.title || id;
const typeName = code => types.value.find(t => t.code === code)?.name || code;
const typeTone = code => ['MANUAL', 'QC', 'MSDS'].includes(code) ? 'copper' : '';
const formatSize = bytes => bytes > 1048576 ? (bytes / 1048576).toFixed(2) + ' MB' : (bytes / 1024).toFixed(0) + ' KB';

const filteredTypes = computed(() => types.value.filter(t => {
  if (tApplied.enabled !== '' && String(t.enabled ? 1 : 0) !== tApplied.enabled) return false;
  if (tApplied.name && !t.name.includes(tApplied.name)) return false;
  if (tApplied.code && !t.code.toLowerCase().includes(tApplied.code.toLowerCase())) return false;
  return true;
}));
const filteredAttachments = computed(() => attachments.value.filter(a => {
  if (aApplied.typeCode && a.typeCode !== aApplied.typeCode) return false;
  const k = aApplied.keyword.trim().toLowerCase();
  if (k && ![a.name, a.productId, productTitle(a.productId), a.filename].join(' ').toLowerCase().includes(k)) return false;
  return true;
}));

function resetAttachmentFilter() { Object.assign(aq, { keyword: '', typeCode: '' }); Object.assign(aApplied, aq); }
function openType() {
  typeReadonly.value = false;
  typeEdit.value = { id: 'ATT-' + Date.now().toString(36).toUpperCase().slice(-6), name: '', code: '', description: '', sort_order: types.value.length, enabled: true, createdAt: new Date().toISOString(), _new: true };
}
function viewType(t) { typeReadonly.value = true; typeEdit.value = { ...t, _new: false }; }
function editType(t) { typeReadonly.value = false; typeEdit.value = { ...t, _new: false }; }
async function sync() {
  const r = await reloadSite();
  types.value = (r.attachmentTypes || []).map(t => ({ ...t }));
  attachments.value = (r.productAttachments || []).map(a => ({ ...a }));
  store.dirty = false;
}
async function applyType() {
  if (!typeEdit.value.name.trim() || !typeEdit.value.code.trim()) return notify('请填写类型名称与类型编码', true);
  const clean = { ...typeEdit.value };
  const isNew = delete clean._new;
  saving.value = true;
  try {
    if (isNew) await createCatalogRecord('attachment-types', clean);
    else await updateCatalogRecord('attachment-types', clean.id, clean);
    await sync();
    typeEdit.value = null;
    notify(isNew ? '附件类型已创建' : '附件类型已保存');
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}
async function toggleType(t) {
  const old = t.enabled;
  t.enabled = !old;
  try { await updateCatalogRecord('attachment-types', t.id, { enabled: t.enabled }); await sync(); }
  catch (err) { t.enabled = old; notify(err.message, true); }
}
async function removeType(t) {
  if (!confirm(`删除附件类型「${t.name}」？`)) return;
  try { await deleteCatalogRecord('attachment-types', t.id); await sync(); notify('附件类型已删除'); }
  catch (err) { notify(err.message, true); }
}
function openAttachment() {
  attEdit.value = {
    id: 'ATTF-' + Date.now().toString(36).toUpperCase().slice(-6), productId: products.value[0]?.id || '',
    typeCode: types.value[0]?.code || 'MANUAL', name: '', filename: '', url: '', mime: '', size: 0,
    enabled: true, sort_order: attachments.value.length, createdAt: new Date().toISOString(), _new: true
  };
}
function editAttachment(a) { attEdit.value = { ...a, _new: false }; }
async function applyAttachment() {
  if (!attEdit.value.productId) return notify('请选择关联产品', true);
  if (!attEdit.value.url) return notify('请先上传文件或填写文件 URL', true);
  const clean = { ...attEdit.value };
  const isNew = delete clean._new;
  if (!clean.name) clean.name = clean.filename || clean.url.split('/').pop();
  saving.value = true;
  try {
    if (isNew) await createCatalogRecord('attachments', clean);
    else await updateCatalogRecord('attachments', clean.id, clean);
    await sync();
    attEdit.value = null;
    notify(isNew ? '附件已绑定' : '附件已保存');
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}
async function toggleAttachment(a) {
  const old = a.enabled;
  a.enabled = !old;
  try { await updateCatalogRecord('attachments', a.id, { enabled: a.enabled }); await sync(); }
  catch (err) { a.enabled = old; notify(err.message, true); }
}
async function removeAttachment(a) {
  if (!confirm(`删除附件「${a.name}」？仅解除绑定，不删除已上传文件。`)) return;
  try { await deleteCatalogRecord('attachments', a.id); await sync(); notify('附件已移除'); }
  catch (err) { notify(err.message, true); }
}
async function onAttachFile(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    const up = await uploadAttachment({ dataUrl, filename: f.name });
    Object.assign(attEdit.value, { filename: f.name, url: up.url, mime: up.mime, size: up.size });
    if (!attEdit.value.name) attEdit.value.name = f.name.replace(/\.[^.]+$/, '');
    notify('附件已上传');
  } catch (err) { notify(err.message, true); }
  e.target.value = '';
}
</script>

<style scoped>
.upload-box {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  min-height: 120px; border: 1px dashed var(--teal); border-radius: var(--r-md);
  background: var(--teal-wash); cursor: pointer; text-align: center; padding: 16px;
}
.upload-box svg { width: 24px; height: 24px; color: var(--teal-ink); }
.upload-box strong { font-size: 12px; color: var(--navy); }
.upload-box span { font-size: 11px; }
</style>
