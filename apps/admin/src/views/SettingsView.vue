<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">CONTENT · SITE SETTINGS</div><h2>站点设置</h2><p>品牌、Logo、联系方式与官网首屏文案</p></div>
      <div class="btn-row"><button class="btn btn-primary btn-sm" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存站点设置' }}</button></div>
    </div>
    <div class="card">
      <div class="card-head"><div><h3>品牌与 Logo</h3><p>导航与页脚展示的品牌信息，Logo 建议通过媒体库上传</p></div></div>
      <div class="grid-2">
        <div class="field"><label>品牌简称</label><input v-model="form.brandName" placeholder="帝博生物"></div>
        <div class="field"><label>公司全称</label><input v-model="form.companyName" placeholder="广州帝博生物科技有限公司"></div>
        <div class="field" style="grid-column:1 / -1">
          <label>Logo 地址或上传</label>
          <div class="btn-row">
            <input v-model="form.logo" class="input" style="flex:1;min-width:220px" placeholder="/uploads/MED-xxx.png 或 data:image/png;base64,...">
            <label class="btn btn-line btn-sm">上传 Logo<input type="file" accept="image/*" hidden @change="onLogo"></label>
          </div>
          <img v-if="form.logo" :src="form.logo" alt="Logo 预览" style="margin-top:10px;max-height:56px;max-width:240px;object-fit:contain;background:var(--navy);padding:8px;border-radius:4px">
          <span class="hint">此处上传的 Logo 保存后同步用于官网页头、页脚及后台侧栏；数据库仅保存图片 URL，不重复存放 base64</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>联系方式</h3><p>同步更新官网页头与页脚</p></div></div>
      <div class="grid-3">
        <div class="field"><label>电话展示</label><input v-model="form.phoneDisplay"></div>
        <div class="field"><label>电话链接</label><input v-model="form.phoneHref" placeholder="tel:02000000000"></div>
        <div class="field"><label>业务邮箱</label><input v-model="form.email"></div>
        <div class="field"><label>技术支持邮箱</label><input v-model="form.supportEmail"></div>
        <div class="field"><label>公司地址</label><input v-model="form.address"></div>
        <div class="field"><label>ICP 备案号</label><input v-model="form.icp"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>首屏与咨询区</h3><p>官网首屏文案与打字机标语</p></div></div>
      <div class="grid-2">
        <div class="field"><label>首屏眉标</label><input v-model="form.heroEyebrow"></div>
        <div class="field"><label>首屏标题</label><input v-model="form.heroTitle"></div>
        <div class="field" style="grid-column:1 / -1"><label>首屏副标题</label><textarea v-model="form.heroSubtitle" rows="2"></textarea></div>
        <div class="field" style="grid-column:1 / -1"><label>打字机标语（每行一条）</label><textarea v-model="typedText" rows="4"></textarea></div>
        <div class="field"><label>CTA 标题</label><input v-model="form.ctaTitle"></div>
        <div class="field"><label>CTA 副标题</label><input v-model="form.ctaSubtitle"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>提示与版权</h3><p>前台交互提示与页脚版权</p></div></div>
      <div class="grid-2">
        <div class="field"><label>资料索取提示</label><input v-model="form.downloadToast"></div>
        <div class="field"><label>售后提示</label><input v-model="form.afterSalesToast"></div>
        <div class="field"><label>配送提示</label><input v-model="form.shippingToast"></div>
        <div class="field"><label>版权信息</label><input v-model="form.copyright"></div>
      </div>
    </div>

    <div class="btn-row">
      <button class="btn btn-primary" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存站点设置' }}</button>
      <a href="/" target="_blank" class="btn btn-line">查看前台效果 ↗</a>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { putSection, uploadMedia } from '../api.js';

const form = reactive({});
const typedText = ref('');
const saving = ref(false);
const src = computed(() => store.site?.settings || {});

watch(src, s => {
  Object.keys(form).forEach(k => delete form[k]);
  Object.assign(form, s);
  typedText.value = Array.isArray(s.typedStrings) ? s.typedStrings.join('\n') : '';
}, { immediate: true });

async function onLogo(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    const created = await uploadMedia({ dataUrl, filename: file.name, alt: 'DIB Logo', group_name: 'brand' });
    form.logo = created.url;
    notify('Logo 已上传，请点击保存生效');
  } catch (err) { notify(err.message, true); }
  e.target.value = '';
}

async function save() {
  saving.value = true;
  try {
    const payload = { ...form, typedStrings: typedText.value.split('\n').map(x => x.trim()).filter(Boolean) };
    await putSection('settings', payload);
    await reloadSite();
    store.dirty = false;
    notify('站点设置已保存，前台刷新即生效');
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}
</script>
