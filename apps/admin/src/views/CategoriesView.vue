<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">CATALOG · CATEGORIES</div>
        <h2>产品分类</h2>
        <p>维护官网启用的多级分类树；Excel 标准分类字典可用于扩展与导入映射</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-line btn-sm" @click="add(1)"><Icon name="plus" /> 新增一级分类</button>
        <button class="btn btn-primary btn-sm" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存分类树' }}</button>
      </div>
    </div>

    <div class="card">
      <div class="tab-bar">
        <button class="tab" :class="{ active: tab === 'site' }" @click="tab = 'site'">
          站点分类树<span class="tab-count">{{ rows.length }}</span>
        </button>
        <button class="tab" :class="{ active: tab === 'dict' }" @click="tab = 'dict'">
          Excel 标准分类字典<span class="tab-count copper">{{ dict.length }}</span>
        </button>
      </div>

      <!-- 站点分类树 -->
      <template v-if="tab === 'site'">
        <div class="filter-bar">
          <input v-model="keyword" class="input grow" placeholder="搜索分类名称 / 编码 / 标识">
          <div class="filter-actions">
            <button class="btn btn-line btn-sm" @click="keyword = ''">重置</button>
            <span class="muted mono" style="font-size:11px">按层级与排序展示</span>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead><tr><th>层级</th><th>分类名称</th><th>类型编码</th><th>标识 slug</th><th>父级</th><th>启用状态</th><th>排序</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="r in ordered" :key="r.id">
                <td><span class="pill" :class="['', 'copper', 'muted'][r.level - 1] || 'muted'">{{ ['一级', '二级', '三级', '四级'][r.level - 1] }}</span></td>
                <td :style="{ paddingLeft: 12 + (r.level - 1) * 22 + 'px' }" class="cell-main">{{ r.name }}</td>
                <td class="mono">{{ r.code || '—' }}</td>
                <td class="mono muted">{{ r.id }}</td>
                <td>{{ parentName(r) }}</td>
                <td><button class="switch" :class="{ on: r.enabled }" @click="r.enabled = !r.enabled"></button></td>
                <td class="mono">{{ r.sort_order }}</td>
                <td>
                  <div class="cell-actions">
                    <button v-if="r.level < 4" class="link-btn" @click="add(r.level + 1, r.id)">+ 子类</button>
                    <button class="link-btn" @click="edit(r)">编辑</button>
                    <button class="link-btn danger" @click="remove(r)">删除</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="!ordered.length" class="empty">没有匹配的分类</p>
        </div>
      </template>

      <!-- Excel 标准分类字典 -->
      <template v-else>
        <div class="notice">
          字典来自「一科生物科技有限公司-通用模板(1).xlsx」隐藏表（一级 3 项 / 二级 21 项 / 三级 131 项）。
          可直接作为产品导入字段的标准值；点击「合并到站点分类树」可批量追加尚未存在的节点。
        </div>
        <div class="filter-bar">
          <input v-model="dictKeyword" class="input grow" placeholder="搜索标准分类名称 / 编码">
          <div class="filter-actions">
            <button class="btn btn-line btn-sm" @click="mergeDictionary">合并到站点分类树</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table-compact">
            <thead><tr><th>层级</th><th>分类名称</th><th>类型编码</th><th>父级 ID</th><th>字典 ID</th></tr></thead>
            <tbody>
              <tr v-for="c in filteredDict" :key="c.id">
                <td><span class="pill muted">{{ ['一级', '二级', '三级'][c.level - 1] }}</span></td>
                <td :style="{ paddingLeft: 12 + (c.level - 1) * 22 + 'px' }" class="cell-main">{{ c.name }}</td>
                <td class="mono">{{ c.code }}</td>
                <td class="mono muted">{{ c.parent_id || '—' }}</td>
                <td class="mono muted">{{ c.id }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <div v-if="editing" class="drawer-mask" @click.self="editing = null">
      <div class="drawer">
        <div class="drawer-head">
          <div><h3>{{ editing._new ? '新增分类' : '编辑分类' }}</h3><p>CATALOG · CATEGORY</p></div>
          <button class="btn btn-ghost btn-sm" @click="editing = null"><Icon name="close" /></button>
        </div>
        <div class="drawer-body">
          <div class="drawer-section">
            <h4>分类属性</h4>
            <div class="grid-2">
              <div class="field"><label>层级</label>
                <select v-model.number="editing.level" @change="onLevel"><option :value="1">一级</option><option :value="2">二级</option><option :value="3">三级</option><option :value="4">四级</option></select>
              </div>
              <div class="field"><label>分类名称</label><input v-model="editing.name"></div>
              <div class="field"><label>类型编码</label><input v-model="editing.code" class="mono" placeholder="如 L2-01"></div>
              <div class="field"><label>标识 slug / ID</label><input v-model="editing.id" class="mono" :disabled="!editing._new"></div>
              <div class="field" v-if="editing.level > 1"><label>父级分类</label>
                <select v-model="editing.parent_id"><option value="">请选择</option><option v-for="p in parents" :key="p.id" :value="p.id">{{ '　'.repeat(p.level - 1) + p.name }}</option></select>
              </div>
              <div class="field"><label>排序</label><input v-model.number="editing.sort_order" type="number"></div>
              <div class="field"><label>状态</label><label class="checkbox-row"><input type="checkbox" v-model="editing.enabled"> 启用展示</label></div>
              <div class="field" style="grid-column:1 / -1"><label>分类描述</label><textarea v-model="editing.description" rows="3"></textarea></div>
            </div>
          </div>
        </div>
        <div class="drawer-foot">
          <button class="btn btn-line" @click="editing = null">取消</button>
          <button class="btn btn-primary" @click="applyEdit">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { putSection } from '../api.js';
import Icon from '../components/Icon.vue';

const rows = ref([]);
const dict = ref([]);
const tab = ref('site');
const keyword = ref('');
const dictKeyword = ref('');
const saving = ref(false);
const editing = ref(null);
watch(() => store.site, s => {
  rows.value = (s?.categories || []).map(c => ({ ...c, enabled: c.enabled !== false }));
  dict.value = (s?.categoryDictionary || []).map(c => ({ ...c }));
}, { immediate: true });

const ordered = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  const list = k ? rows.value.filter(r => [r.name, r.id, r.code].join(' ').toLowerCase().includes(k)) : rows.value;
  return [...list].sort((a, b) => a.level - b.level || (a.sort_order ?? 0) - (b.sort_order ?? 0));
});
const filteredDict = computed(() => {
  const k = dictKeyword.value.trim().toLowerCase();
  const list = k ? dict.value.filter(c => [c.name, c.code, c.id].join(' ').toLowerCase().includes(k)) : dict.value;
  return [...list].sort((a, b) => a.level - b.level || (a.sort_order ?? 0) - (b.sort_order ?? 0));
});
const parentName = r => rows.value.find(x => x.id === r.parent_id)?.name || '顶级';
const parents = computed(() => editing.value ? rows.value.filter(x => x.level === editing.value.level - 1 && x.id !== editing.value.id) : []);

function add(level = 1, parentId = '') {
  editing.value = {
    id: 'CAT-' + Date.now().toString(36).toUpperCase().slice(-6), parent_id: level > 1 ? parentId : null,
    name: level === 1 ? '新一级分类' : '新分类', level, code: '', description: '',
    slug: '', sort_order: rows.value.length, enabled: true, _new: true
  };
  editing.value.slug = editing.value.id;
}
function edit(r) { editing.value = { ...r, _new: false }; }
function onLevel() {
  if (editing.value.level === 1) editing.value.parent_id = null;
  else if (!editing.value.parent_id || !parents.value.some(p => p.id === editing.value.parent_id)) {
    editing.value.parent_id = parents.value[0]?.id || '';
  }
}
function applyEdit() {
  if (!editing.value.name.trim()) return notify('请填写分类名称', true);
  const clean = { ...editing.value };
  delete clean._new;
  clean.slug = clean.slug || clean.id;
  const idx = rows.value.findIndex(r => r.id === clean.id);
  if (idx >= 0) rows.value[idx] = clean; else rows.value.push(clean);
  editing.value = null;
  store.dirty = true;
}
function remove(r) {
  const ids = new Set([r.id]);
  let grew = true;
  while (grew) { grew = false; for (const x of rows.value) if (x.parent_id && ids.has(x.parent_id) && !ids.has(x.id)) { ids.add(x.id); grew = true; } }
  if (ids.size > 1 && !confirm(`删除「${r.name}」及其 ${ids.size - 1} 个子分类？`)) return;
  if (ids.size === 1 && !confirm(`删除分类「${r.name}」？`)) return;
  rows.value = rows.value.filter(x => !ids.has(x.id));
  store.dirty = true;
}
function mergeDictionary() {
  const byName = new Set(rows.value.map(r => `${r.level}:${r.parent_id || ''}:${r.name}`));
  let added = 0;
  dict.value.forEach(d => {
    const key = `${d.level}:${d.parent_id || ''}:${d.name}`;
    if (byName.has(key)) return;
    // 字典父级若已合并，按同名父级重新定位
    const parent = d.parent_id ? dict.value.find(x => x.id === d.parent_id) : null;
    const parentRow = parent ? rows.value.find(x => x.level === parent.level && x.name === parent.name) : null;
    const finalKey = `${d.level}:${parentRow?.id || ''}:${d.name}`;
    if (byName.has(finalKey)) return;
    rows.value.push({ id: d.id, parent_id: parentRow?.id || null, name: d.name, level: d.level,
      slug: d.id, code: d.code, description: d.description, enabled: true, sort_order: rows.value.length });
    byName.add(finalKey);
    added++;
  });
  store.dirty = true;
  tab.value = 'site';
  notify(added ? `已合并 ${added} 个标准分类节点，请点击「保存分类树」生效` : '站点分类已包含全部标准字典节点');
}
async function save() {
  saving.value = true;
  try {
    await putSection('categories', rows.value.map((r, i) => ({
      id: r.id.trim(), parent_id: r.level > 1 ? (r.parent_id || null) : null,
      name: r.name.trim(), level: Number(r.level), slug: r.slug.trim() || r.id.trim(),
      code: r.code || '', description: r.description || '', enabled: r.enabled !== false,
      sort_order: Number(r.sort_order ?? i)
    })));
    await reloadSite(); store.dirty = false;
    notify('分类树已保存');
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}
</script>
