<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">OPERATIONS · INQUIRIES</div><h2>咨询留言</h2><p>来自官网 CTA 表单与在线留言的真实提交</p></div>
      <div class="btn-row">
        <select v-model="filter" class="input" style="width:130px"><option value="all">全部状态</option><option value="new">待处理</option><option value="processing">跟进中</option><option value="done">已完成</option><option value="archived">已归档</option></select>
        <button class="btn btn-line btn-sm" @click="load">刷新</button>
      </div>
    </div>
    <div class="card">
    <div class="card-head">
      <div><h3>留言列表</h3><p>按提交时间展示</p></div>
    </div>
    <div v-if="!filtered.length" class="empty">暂无咨询留言</div>
    <div v-for="item in filtered" :key="item.id" class="card" style="box-shadow:none;padding:16px;margin-bottom:10px">
      <div class="card-head" style="margin-bottom:8px">
        <div><strong style="color:var(--navy)">{{ item.name }}</strong> <span class="pill">{{ item.type }}</span> <span class="mono" style="font-size:11px;color:var(--muted);margin-left:8px">{{ item.contact }}</span></div>
        <span class="mono" style="font-size:11px;color:var(--muted)">{{ item.created_at }} · {{ item.id }}</span>
      </div>
      <p style="margin:0 0 12px;white-space:pre-wrap">{{ item.message }}</p>
      <div class="grid-2" style="align-items:end">
        <div class="field"><label>处理状态</label><select v-model="item.status" @change="patch(item, { status: item.status })"><option value="new">待处理</option><option value="processing">跟进中</option><option value="done">已完成</option><option value="archived">已归档</option></select></div>
        <div class="field"><label>内部备注</label><input v-model="item.note" @keyup.enter="patch(item, { note: item.note })"></div>
      </div>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn btn-line btn-sm" @click="patch(item, { note: item.note })">保存备注</button>
        <button class="btn btn-danger btn-sm" @click="remove(item)">删除</button>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { notify } from '../store.js';
import { getInquiries, patchInquiry, deleteInquiry } from '../api.js';

const items = ref([]), filter = ref('all');
const filtered = computed(() => filter.value === 'all' ? items.value : items.value.filter(i => i.status === filter.value));
async function load() {
  try { const r = await getInquiries(); items.value = Array.isArray(r) ? r : (r.items || []); }
  catch (e) { notify(e.message, true); }
}
async function patch(item, body) {
  try { const res = await patchInquiry(item.id, body); Object.assign(item, res); notify('已更新'); }
  catch (e) { notify(e.message, true); }
}
async function remove(item) {
  if (!confirm('删除该留言？')) return;
  try { await deleteInquiry(item.id); items.value = items.value.filter(i => i !== item); notify('已删除'); }
  catch (e) { notify(e.message, true); }
}
onMounted(load);
</script>
