<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">OPERATIONS · MEDIA LIBRARY</div><h2>媒体库</h2><p>图片上传至服务器 /uploads 目录，数据库仅保存 URL</p></div>
      <label class="btn btn-primary btn-sm">{{ uploading ? '上传中…' : '+ 上传图片' }}<input type="file" accept="image/*" multiple hidden :disabled="uploading" @change="onFiles"></label>
    </div>
    <div class="card">
    <div class="card-head">
      <div><h3>已上传图片</h3><p>支持 PNG / JPEG / WebP / GIF / SVG，单张 ≤ 5 MB</p></div>
    </div>
    <div v-if="!list.length" class="empty">暂无媒体文件，点击右上角上传</div>
    <div class="media-grid">
      <div v-for="m in list" :key="m.id" class="media-card">
        <img :src="m.url" :alt="m.alt || m.filename" loading="lazy">
        <div class="meta">
          <div class="name">{{ m.filename }}</div>
          <div class="mono" style="margin-top:4px">{{ (m.size / 1024).toFixed(0) }} KB · {{ m.mime }}</div>
          <div class="btn-row" style="margin-top:8px">
            <button class="btn btn-line btn-sm" @click="copy(m.url)">复制 URL</button>
            <button class="btn btn-danger btn-sm" @click="remove(m)">删除</button>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { uploadMedia, deleteMedia } from '../api.js';

const uploading = ref(false);
const list = computed(() => store.site?.media || []);

async function onFiles(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  uploading.value = true;
  try {
    for (const f of files) {
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
      await uploadMedia({ dataUrl, filename: f.name, alt: f.name.replace(/\.[^.]+$/, ''), group_name: 'general' });
    }
    await reloadSite();
    notify(`已上传 ${files.length} 个文件`);
  } catch (err) { notify(err.message, true); }
  finally { uploading.value = false; e.target.value = ''; }
}
async function copy(url) {
  try { await navigator.clipboard.writeText(url); notify('已复制：' + url); }
  catch { notify(url); }
}
async function remove(m) {
  if (!confirm(`删除媒体「${m.filename}」？`)) return;
  try { await deleteMedia(m.id); await reloadSite(); notify('已删除'); }
  catch (err) { notify(err.message, true); }
}
</script>
