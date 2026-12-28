<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">CONTENT · MODULES</div><h2>内容模块</h2><p>维护官网核心数据、服务品控、资质、解决方案、图库与新闻</p></div>
      <button class="btn btn-primary btn-sm" :disabled="saving" @click="save">保存「{{ configs[active].label }}」</button>
    </div>
    <div class="card">
    <div class="card-head">
      <div><h3>{{ configs[active].label }}</h3><p>按标签切换并保存，前台刷新即生效</p></div>
    </div>
    <div class="tab-bar">
      <button v-for="(cfg, key) in configs" :key="key" class="tab" :class="{ active: active === key }" @click="switchTo(key)">{{ cfg.label }}</button>
    </div>

    <!-- qcSeries 特殊：三个区间 -->
    <div v-if="active === 'qcSeries'">
      <div v-for="range in ['7','30','90']" :key="range" class="card" style="box-shadow:none">
        <div class="card-head"><h3>近 {{ range }} 天批次检测记录</h3><button class="btn btn-line btn-sm" @click="addPoint(range)">+ 数据点</button></div>
        <div class="grid-3">
          <div v-for="(pt, i) in draft[range]" :key="i" class="grid-2" style="gap:8px;padding:10px;border:1px solid var(--line);border-radius:4px">
            <div class="field"><label>标签</label><input v-model="pt.label"></div>
            <div class="field"><label>合格率</label><input v-model.number="pt.v" type="number" step="0.01"></div>
            <button class="btn btn-danger btn-sm" style="grid-column:1 / -1" @click="draft[range].splice(i,1)">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 通用数组模块 -->
    <div v-else>
      <div class="btn-row" style="margin-bottom:14px"><button class="btn btn-line btn-sm" @click="addRow">+ 新增{{ configs[active].label }}</button></div>
      <div v-for="(row, i) in draft" :key="i" class="card" style="box-shadow:none;padding:14px;margin-bottom:10px">
        <div class="card-head" style="margin-bottom:10px"><h3>#{{ i + 1 }}</h3><button class="btn btn-danger btn-sm" @click="draft.splice(i,1)">删除</button></div>
        <div class="grid-3">
          <div v-for="f in configs[active].fields" :key="f.key" class="field" :style="f.wide ? 'grid-column:1 / -1' : ''">
            <label>{{ f.label }}</label>
            <textarea v-if="f.type === 'textarea'" v-model="row[f.key]" :rows="f.rows || 3"></textarea>
            <select v-else-if="f.type === 'select'" v-model="row[f.key]">
              <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
            </select>
            <input v-else-if="f.type === 'number'" v-model.number="row[f.key]" type="number" :step="f.step || 1">
            <input v-else-if="f.type === 'checkbox'" v-model="row[f.key]" type="checkbox" style="width:auto">
            <input v-else v-model="row[f.key]">
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { putSection } from '../api.js';

const ICONS = ['i-flask', 'i-serum', 'i-reagent', 'i-consumable', 'i-shield', 'i-check', 'i-consult', 'i-truck', 'i-support', 'i-phone', 'i-arrow'];
const configs = {
  stats: { label: '核心数据', fields: [
    { key: 'eyebrow', label: '编号' }, { key: 'value', label: '数值', type: 'number', step: '0.1' },
    { key: 'decimals', label: '小数位', type: 'number' }, { key: 'suffix', label: '后缀' }, { key: 'label', label: '名称' }
  ] },
  advantages: { label: '服务优势', fields: [{ key: 'title', label: '标题' }, { key: 'description', label: '说明', type: 'textarea', wide: true }] },
  processSteps: { label: '服务流程', fields: [
    { key: 'icon', label: '图标', type: 'select', options: ICONS }, { key: 'stepLabel', label: '步骤编号' },
    { key: 'title', label: '标题' }, { key: 'description', label: '说明', type: 'textarea', wide: true }
  ] },
  ringMetrics: { label: '质控进度环', fields: [{ key: 'percent', label: '百分比', type: 'number', step: '0.1' }, { key: 'title', label: '标题' }, { key: 'description', label: '说明', type: 'textarea', wide: true }] },
  certifications: { label: '资质认证', fields: [{ key: 'icon', label: '图标', type: 'select', options: ICONS }, { key: 'title', label: '标题' }, { key: 'description', label: '说明', type: 'textarea', wide: true }] },
  solutions: { label: '解决方案', fields: [
    { key: 'cat', label: '分类' }, { key: 'date', label: '日期' }, { key: 'title', label: '标题', wide: true },
    { key: 'brief', label: '摘要', type: 'textarea', wide: true }, { key: 'detail', label: '正文', type: 'textarea', rows: 5, wide: true }
  ] },
  gallery: { label: '产品图库', fields: [
    { key: 'title', label: '标题' }, { key: 'cat', label: '分类 key' }, { key: 'art', label: '示意图类型' },
    { key: 'ratio', label: '宽高比' }, { key: 'description', label: '描述', type: 'textarea', wide: true }
  ] },
  news: { label: '新闻动态', fields: [
    { key: 'id', label: 'ID' }, { key: 'category', label: '分类', type: 'select', options: ['company', 'knowledge', 'product'] },
    { key: 'date', label: '日期' }, { key: 'published', label: '发布', type: 'checkbox' },
    { key: 'title', label: '标题', wide: true }, { key: 'summary', label: '摘要', type: 'textarea', wide: true },
    { key: 'detail', label: '正文', type: 'textarea', rows: 5, wide: true }
  ] },
  qcSeries: { label: '品控曲线' }
};

const active = ref('stats');
const draft = ref([]);
const saving = ref(false);
function load() {
  const s = store.site || {};
  draft.value = active.value === 'qcSeries'
    ? JSON.parse(JSON.stringify(s.qcSeries || { '7': [], '30': [], '90': [] }))
    : JSON.parse(JSON.stringify(s[active.value] || []));
}
watch(() => store.site, load, { immediate: true });
function switchTo(key) { active.value = key; load(); }
function addRow() {
  const cfg = configs[active.value];
  const row = {};
  cfg.fields.forEach(f => {
    row[f.key] = f.type === 'number' ? 0 : f.type === 'checkbox' ? true : f.type === 'select' ? f.options[0] : '';
  });
  if (active.value === 'news') row.id = 'NEWS-' + Date.now().toString(36).toUpperCase().slice(-6);
  draft.value.push(row);
}
function addPoint(range) { draft.value[range].push({ label: '', v: 99.8 }); }
async function save() {
  saving.value = true;
  try {
    await putSection(active.value, draft.value);
    await reloadSite(); store.dirty = false;
    notify('「' + configs[active.value].label + '」已保存');
  } catch (e) { notify(e.message, true); }
  finally { saving.value = false; }
}
</script>
