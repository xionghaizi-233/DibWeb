<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">CATALOG · BULK IMPORT</div>
        <h2>产品导入</h2>
        <p>按「一科生物科技有限公司-通用模板(1).xlsx」规范批量导入产品，自动补齐分类并生成导入记录</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-line btn-sm" @click="download"><Icon name="download" /> 下载标准 Excel 模板</button>
      </div>
    </div>

    <div class="grid-2">
      <div class="drawer-section" style="margin:0">
        <h4>选择文件并导入</h4>
        <label class="upload-box">
          <Icon name="upload" />
          <strong>{{ file ? file.name : '点击选择 .xlsx / .csv 文件' }}</strong>
          <span class="muted">{{ file ? formatSize(file.size) : '最大 9 MB，第 2 行为表头，示例行与空行自动忽略' }}</span>
          <input type="file" accept=".xlsx,.csv" hidden @change="onFile">
        </label>
        <div class="btn-row" style="margin-top:14px">
          <label class="checkbox-row"><input type="radio" name="mode" value="append" v-model="mode"> 追加导入（跳过重复规格编码）</label>
          <label class="checkbox-row"><input type="radio" name="mode" value="replace" v-model="mode"> 替换已导入产品（保留官网初始产品）</label>
        </div>
        <div class="btn-row" style="margin-top:14px">
          <button class="btn btn-primary" :disabled="!file || busy" @click="runImport">
            {{ busy ? '解析并导入中…' : '开始导入' }}
          </button>
          <button v-if="file" class="btn btn-line" @click="clearFile">清除</button>
        </div>
      </div>

      <div class="drawer-section" style="margin:0">
        <h4>模板字段与标准字典</h4>
        <p class="muted" style="margin:0 0 10px">导入表头（15 列）：</p>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:14px">
          <span v-for="h in dict.headers" :key="h" class="pill muted">{{ h }}</span>
        </div>
        <div class="grid-2" style="gap:8px">
          <div><span class="pill">一级分类</span><strong class="mono" style="margin-left:6px">{{ dict.level1?.length || 0 }}</strong></div>
          <div><span class="pill copper">二级分类</span><strong class="mono" style="margin-left:6px">{{ dict.level2?.length || 0 }}</strong></div>
          <div><span class="pill muted">三级分类</span><strong class="mono" style="margin-left:6px">{{ dict.level3?.length || 0 }}</strong></div>
          <div><span class="pill">启用品牌</span><strong class="mono" style="margin-left:6px">{{ dict.brands?.join(' / ') || '—' }}</strong></div>
        </div>
        <div class="notice" style="margin:14px 0 0">
          必填：货号/目录号、商品名称、二级分类（「一级__二级」）、销售单位、统一销售价、库存、货期。
          支持价格文本（无价格 / 面议 / 可申请免费试用）；CAS 号格式 2-8位-2位-1位。
          当前仅启用 DIB 自有品牌，导入时品牌列自动归入 DIB；Excel 原品牌名（共 {{ dict.excelBrands?.length || 0 }} 个参考值）保留在规格参数中备查。
        </div>
      </div>
    </div>

    <div v-if="result" class="card" style="margin-top:16px">
      <div class="card-head">
        <div><h3>本次导入结果</h3><p class="mono">{{ result.filename }} · {{ result.sheetName }}</p></div>
        <span class="pill" :class="result.failedRows ? 'copper' : ''">{{ result.failedRows ? '部分成功' : '全部成功' }}</span>
      </div>
      <div class="stat-grid" style="margin-bottom:0">
        <div class="stat-card"><div class="num">{{ result.totalRows }}</div><div class="label">读取行数</div></div>
        <div class="stat-card"><div class="num">{{ result.successRows }}</div><div class="label">导入成功</div></div>
        <div class="stat-card copper"><div class="num">{{ result.failedRows }}</div><div class="label">校验失败</div></div>
      </div>
      <div v-if="result.errors?.length" style="margin-top:14px">
        <div class="table-wrap">
          <table class="table-compact">
            <thead><tr><th>行号</th><th>失败原因</th></tr></thead>
            <tbody><tr v-for="(err, i) in result.errors" :key="i"><td class="mono">{{ err.row }}</td><td>{{ err.message }}</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px">
      <div class="card-head">
        <div><h3>导入记录</h3><p>每次批量导入的文件、行数与校验错误均留痕可追溯</p></div>
        <button class="btn btn-line btn-sm" @click="loadRecords">刷新记录</button>
      </div>
      <div class="table-wrap">
        <table class="table-compact">
          <thead><tr><th>ID</th><th>文件名</th><th>工作表</th><th>读取</th><th>成功</th><th>失败</th><th>状态</th><th>操作人</th><th>导入时间</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in records" :key="r.id">
              <td class="mono muted">{{ r.id }}</td>
              <td class="cell-main">{{ r.filename }}</td>
              <td class="mono">{{ r.sheet_name }}</td>
              <td class="mono">{{ r.total_rows }}</td>
              <td class="mono teal-ink">{{ r.success_rows }}</td>
              <td class="mono">{{ r.failed_rows }}</td>
              <td><span class="pill" :class="r.status === 'done' ? '' : 'copper'">{{ r.status === 'done' ? '完成' : '部分成功' }}</span></td>
              <td>{{ r.operator }}</td>
              <td class="mono muted">{{ (r.created_at || '').replace('T', ' ').slice(0, 19) }}</td>
              <td><button v-if="r.errors?.length" class="link-btn" @click="showErrors(r)">查看错误</button><span v-else class="muted">—</span></td>
            </tr>
          </tbody>
        </table>
        <p v-if="!records.length" class="empty">暂无导入记录</p>
      </div>
    </div>

    <div v-if="errorRows" class="drawer-mask" @click.self="errorRows = null">
      <div class="drawer">
        <div class="drawer-head">
          <div><h3>导入错误明细</h3><p>{{ errorRows.filename }}</p></div>
          <button class="btn btn-ghost btn-sm" @click="errorRows = null"><Icon name="close" /></button>
        </div>
        <div class="drawer-body">
          <div class="table-wrap">
            <table class="table-compact"><thead><tr><th>行号</th><th>原因</th></tr></thead>
              <tbody><tr v-for="(err, i) in errorRows.errors" :key="i"><td class="mono">{{ err.row }}</td><td>{{ err.message }}</td></tr></tbody>
            </table>
          </div>
        </div>
        <div class="drawer-foot"><button class="btn btn-line" @click="errorRows = null">关闭</button></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import { downloadCatalogTemplate, getCatalogDictionary, getImportRecords, importCatalog } from '../api.js';
import Icon from '../components/Icon.vue';

const file = ref(null);
const mode = ref('append');
const busy = ref(false);
const result = ref(null);
const records = ref([]);
const dict = ref({});
const errorRows = ref(null);

function formatSize(bytes) { return bytes > 1048576 ? (bytes / 1048576).toFixed(2) + ' MB' : (bytes / 1024).toFixed(0) + ' KB'; }
function onFile(e) { file.value = e.target.files?.[0] || null; result.value = null; }
function clearFile() { file.value = null; }
async function download() {
  try { await downloadCatalogTemplate(); notify('模板已开始下载'); }
  catch (err) { notify(err.message, true); }
}
async function loadRecords() {
  try { const r = await getImportRecords(); records.value = r.items || []; }
  catch (err) { notify(err.message, true); }
}
async function runImport() {
  if (!file.value) return;
  busy.value = true;
  try {
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file.value);
    });
    result.value = await importCatalog({ filename: file.value.name, base64: dataUrl, mode: mode.value, operator: store.username || 'admin' });
    await Promise.all([reloadSite(), loadRecords()]);
    store.dirty = false;
    notify(`导入完成：成功 ${result.value.successRows} 条，失败 ${result.value.failedRows} 条`);
  } catch (err) { notify(err.message, true); }
  finally { busy.value = false; }
}
function showErrors(r) { errorRows.value = r; }
onMounted(async () => {
  try { dict.value = await getCatalogDictionary(); } catch { /* ignore */ }
  await loadRecords();
});
</script>

<style scoped>
.upload-box {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  min-height: 150px; border: 1px dashed var(--teal); border-radius: var(--r-md);
  background: var(--teal-wash); cursor: pointer; text-align: center; padding: 20px;
  transition: background-color .18s ease;
}
.upload-box:hover { background: rgba(0, 179, 166, .13); }
.upload-box svg { width: 28px; height: 28px; color: var(--teal-ink); }
.upload-box strong { font-size: 13px; color: var(--navy); }
.upload-box span { font-size: 11px; }
</style>
