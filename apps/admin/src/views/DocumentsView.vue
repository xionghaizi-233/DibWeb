<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">CONTENT · DOCUMENTS</div><h2>资料下载</h2><p>资料按一级分类匹配，展示在对应产品详情页的「资料下载」标签中</p></div>
      <div class="btn-row"><button class="btn btn-line btn-sm" @click="add">+ 新增资料</button><button class="btn btn-primary btn-sm" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存资料' }}</button></div>
    </div>
    <div class="card">
    <div class="card-head">
      <div><h3>资料清单</h3><p>通用合规与说明书文件</p></div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>资料名称</th><th>编号</th><th>类型</th><th>日期</th><th>适用一级分类</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="(d, i) in rows" :key="d._key">
            <td><input v-model="d.name" class="input" style="min-width:180px"></td>
            <td><input v-model="d.code" class="input mono" style="width:120px"></td>
            <td><select v-model="d.type" class="input" style="width:120px"><option value="manual">产品说明书</option><option value="guide">技术手册</option><option value="compliance">合规文件</option></select></td>
            <td><input v-model="d.date" class="input mono" style="width:105px" placeholder="2026.10.12"></td>
            <td>
              <div class="btn-row" style="gap:6px">
                <label v-for="c in l1s" :key="c.id" class="checkbox-row" style="font-size:11px">
                  <input type="checkbox" :checked="(d.cats || []).includes(c.id)" @change="toggleCat(d, c.id, $event.target.checked)">{{ c.name }}
                </label>
                <span v-if="!(d.cats || []).length" class="pill muted">全站通用</span>
              </div>
            </td>
            <td><button class="btn btn-danger btn-sm" @click="rows.splice(i,1)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { putSection } from '../api.js';

const rows = ref([]);
const saving = ref(false);
let seq = 0;
watch(() => store.site, () => {
  rows.value = (store.site?.documents || []).map(d => ({ ...d, cats: [...(d.cats || [])], _key: 'd' + (++seq) }));
}, { immediate: true });
const l1s = computed(() => (store.site?.categories || []).filter(c => c.level === 1));
function toggleCat(d, id, on) {
  d.cats = on ? [...new Set([...(d.cats || []), id])] : (d.cats || []).filter(x => x !== id);
}
function add() { rows.value.push({ id: 'DOC-' + Date.now().toString(36).slice(-5).toUpperCase(), name: '新资料', code: '', type: 'manual', date: '', cats: [], _key: 'n' + (++seq) }); }
async function save() {
  saving.value = true;
  try {
    await putSection('documents', rows.value.map(({ _key, ...d }) => d));
    await reloadSite(); store.dirty = false; notify('资料已保存');
  } catch (e) { notify(e.message, true); }
  finally { saving.value = false; }
}
</script>
