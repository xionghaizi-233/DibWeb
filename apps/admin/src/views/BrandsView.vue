<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">CATALOG · BRANDS</div>
        <h2>品牌列表</h2>
        <p>共 {{ rows.length }} 个自有品牌；官网与产品信息均以此处启用的品牌为准</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" @click="add"><Icon name="plus" /> 新增品牌</button>
      </div>
    </div>

    <div class="card">
      <div class="tab-bar">
        <button v-for="t in tabs" :key="t.key" class="tab" :class="{ active: tab === t.key }" @click="tab = t.key">
          {{ t.label }}<span class="tab-count" :class="t.tone">{{ countOf(t.key) }}</span>
        </button>
      </div>

      <div class="filter-bar">
        <input v-model="q.name" class="input grow" placeholder="品牌名称 / 英文名称 / 编码">
        <select v-model="q.enabled" class="input" style="width:130px">
          <option value="">启用状态：全部</option><option value="1">已启用</option><option value="0">已停用</option>
        </select>
        <div class="filter-actions">
          <button class="btn btn-primary btn-sm" @click="applied = { ...q }"><Icon name="search" /> 筛选</button>
          <button class="btn btn-line btn-sm" @click="reset">重置</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table-compact">
          <thead>
            <tr>
              <th style="width:36px"><input type="checkbox" :checked="allChecked" @change="toggleAll($event.target.checked)"></th>
              <th>ID</th><th>品牌名称</th><th>英文名称</th><th>类型编码</th>
              <th>启用状态</th><th>认证</th><th>运费规则</th><th>排序</th><th>创建时间</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in paged" :key="b.id">
              <td><input type="checkbox" v-model="selected" :value="b.id"></td>
              <td class="mono muted">{{ b.id }}</td>
              <td class="cell-main">{{ b.name }}</td>
              <td>{{ b.enName || '—' }}</td>
              <td class="mono">{{ b.code || '—' }}</td>
              <td><button class="switch" :class="{ on: b.enabled }" @click="toggleEnabled(b)"></button></td>
              <td><span class="pill" :class="b.certified ? '' : 'muted'">{{ b.certified ? '认证' : '普通' }}</span></td>
              <td>{{ b.shippingRule || '全国包邮' }}</td>
              <td class="mono">{{ b.sort_order }}</td>
              <td class="mono muted">{{ (b.createdAt || '').slice(0, 10) }}</td>
              <td>
                <div class="cell-actions">
                  <button class="link-btn" @click="view(b)">查看</button>
                  <button class="link-btn" @click="edit(b)">编辑</button>
                  <button class="link-btn danger" @click="remove(b)">删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!paged.length" class="empty">没有匹配的品牌</p>
      </div>
      <Pager :total="filtered.length" :page="page" :size="20" @change="page = $event" />
    </div>

    <div v-if="editing" class="drawer-mask" @click.self="editing = null">
      <div class="drawer">
        <div class="drawer-head">
          <div><h3>{{ readonly ? '品牌详情' : (editing._new ? '新增品牌' : '编辑品牌') }}</h3><p>CATALOG · BRAND RECORD</p></div>
          <button class="btn btn-ghost btn-sm" @click="editing = null"><Icon name="close" /></button>
        </div>
        <div class="drawer-body">
          <div class="drawer-section">
            <h4>品牌标识</h4>
            <div class="grid-2">
              <div class="field"><label>品牌 ID（唯一）</label><input v-model="editing.id" class="mono" :disabled="!editing._new || readonly"></div>
              <div class="field"><label>类型编码</label><input v-model="editing.code" class="mono" :disabled="readonly"></div>
              <div class="field"><label>品牌名称</label><input v-model="editing.name" :disabled="readonly"></div>
              <div class="field"><label>英文名称</label><input v-model="editing.enName" :disabled="readonly"></div>
              <div class="field" style="grid-column:1 / -1">
                <label>品牌 Logo（可选）</label>
                <div class="btn-row">
                  <input v-model="editing.logo" class="input" style="flex:1;min-width:200px" placeholder="/uploads/xxx.png" :disabled="readonly">
                  <label v-if="!readonly" class="btn btn-line btn-sm">上传<input type="file" accept="image/*" hidden @change="onLogo"></label>
                </div>
              </div>
            </div>
          </div>
          <div class="drawer-section">
            <h4>业务属性</h4>
            <div class="grid-2">
              <div class="field"><label>运费规则</label>
                <select v-model="editing.shippingRule" :disabled="readonly"><option value="全国包邮">全国包邮</option><option value="运费">运费</option><option value="">未设置</option></select>
              </div>
              <div class="field"><label>排序</label><input v-model.number="editing.sort_order" type="number" :disabled="readonly"></div>
              <div class="field"><label>启用状态</label><label class="checkbox-row"><input type="checkbox" v-model="editing.enabled" :disabled="readonly"> 启用</label></div>
              <div class="field"><label>认证品牌</label><label class="checkbox-row"><input type="checkbox" v-model="editing.certified" :disabled="readonly"> 认证</label></div>
              <div class="field" style="grid-column:1 / -1"><label>品牌说明</label><textarea v-model="editing.description" rows="3" :disabled="readonly"></textarea></div>
            </div>
          </div>
        </div>
        <div class="drawer-foot">
          <button class="btn btn-line" @click="editing = null">{{ readonly ? '关闭' : '取消' }}</button>
          <button v-if="!readonly" class="btn btn-primary" @click="applyEdit">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { uploadMedia, createCatalogRecord, updateCatalogRecord, deleteCatalogRecord } from '../api.js';
import Icon from '../components/Icon.vue';
import Pager from '../components/Pager.vue';

const rows = ref([]);
const selected = ref([]);
const tab = ref('all');
const q = reactive({ name: '', enabled: '' });
const applied = reactive({ name: '', enabled: '' });
const page = ref(1);
const saving = ref(false);
const editing = ref(null);
const readonly = ref(false);
const tabs = [
  { key: 'all', label: '全部品牌' }, { key: 'enabled', label: '已启用' },
  { key: 'certified', label: '认证品牌', tone: 'copper' }, { key: 'disabled', label: '已停用', tone: 'muted' }
];
watch(() => store.site, () => { rows.value = (store.site?.brands || []).map(b => ({ ...b })); }, { immediate: true });

const countOf = key => key === 'all' ? rows.value.length
  : key === 'enabled' ? rows.value.filter(b => b.enabled).length
  : key === 'certified' ? rows.value.filter(b => b.certified).length
  : rows.value.filter(b => !b.enabled).length;
const filtered = computed(() => rows.value.filter(b => {
  if (tab.value === 'enabled' && !b.enabled) return false;
  if (tab.value === 'disabled' && b.enabled) return false;
  if (tab.value === 'certified' && !b.certified) return false;
  if (applied.enabled !== '' && String(b.enabled ? 1 : 0) !== applied.enabled) return false;
  const k = applied.name.trim().toLowerCase();
  if (k && ![b.name, b.enName, b.code, b.id].join(' ').toLowerCase().includes(k)) return false;
  return true;
}));
const allChecked = computed(() => filtered.value.length > 0 && filtered.value.every(b => selected.value.includes(b.id)));
const paged = computed(() => filtered.value.slice((page.value - 1) * 20, page.value * 20));
function toggleAll(on) { selected.value = on ? filtered.value.map(b => b.id) : []; }
function reset() { Object.assign(q, { name: '', enabled: '' }); Object.assign(applied, { name: '', enabled: '' }); page.value = 1; }
function view(b) { readonly.value = true; editing.value = { ...b, _new: false }; }
function edit(b) { readonly.value = false; editing.value = { ...b, _new: false }; }
function add() {
  readonly.value = false;
  editing.value = {
    id: 'BR-' + Date.now().toString(36).toUpperCase().slice(-6), name: '', enName: '', code: '',
    logo: '', sort_order: rows.value.length, enabled: true, certified: false,
    shippingRule: '全国包邮', description: '', createdAt: new Date().toISOString(), _new: true
  };
}
async function applyEdit() {
  if (!editing.value.name.trim()) return notify('请填写品牌名称', true);
  const clean = { ...editing.value };
  const isNew = delete clean._new;
  saving.value = true;
  try {
    if (isNew) await createCatalogRecord('brands', clean);
    else await updateCatalogRecord('brands', clean.id, clean);
    await sync();
    editing.value = null;
    notify(isNew ? '品牌已创建' : '品牌已保存');
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}
async function toggleEnabled(b) {
  const old = b.enabled;
  b.enabled = !old;
  try { await updateCatalogRecord('brands', b.id, { enabled: b.enabled }); await sync(); }
  catch (err) { b.enabled = old; notify(err.message, true); }
}
async function remove(b) {
  if (!confirm(`确定删除品牌「${b.name}」？`)) return;
  try { await deleteCatalogRecord('brands', b.id); await sync(); notify('品牌已删除'); }
  catch (err) { notify(err.message, true); }
}
async function sync() {
  const r = await reloadSite();
  rows.value = (r.brands || []).map(b => ({ ...b }));
  store.dirty = false;
}
async function onLogo(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    const up = await uploadMedia({ dataUrl, filename: f.name, alt: editing.value.name, group_name: 'brand' });
    editing.value.logo = up.url;
    notify('Logo 已上传');
  } catch (err) { notify(err.message, true); }
  e.target.value = '';
}
</script>
