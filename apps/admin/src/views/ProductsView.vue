<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-eyebrow">CATALOG · PRODUCT INFORMATION</div>
        <h2>产品信息管理</h2>
        <p>共 {{ total }} 条产品记录 · 点击「编辑」弹框维护商品详情，保存后立即同步官网</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-line btn-sm" @click="store.section = 'imports'"><Icon name="upload" /> 批量导入</button>
        <button class="btn btn-primary btn-sm" @click="openCreate"><Icon name="plus" /> 新增产品</button>
      </div>
    </div>

    <div class="card">
      <div class="tab-bar">
        <button v-for="t in tabs" :key="t.key" class="tab" :class="{ active: tab === t.key }" @click="switchTab(t.key)">
          {{ t.label }}<span class="tab-count" :class="t.tone">{{ tabCounts[t.key] }}</span>
        </button>
      </div>

      <div class="filter-bar">
        <input v-model="q.keyword" class="input grow" placeholder="产品编号 / 名称 / CAS / 货号" @keyup.enter="load(1)">
        <input v-model="q.catalogNo" class="input" style="width:150px" placeholder="货号/目录号" @keyup.enter="load(1)">
        <select v-model="q.category" class="input" style="width:180px">
          <option value="">请选择产品分类</option>
          <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.label }}</option>
        </select>
        <select v-model="q.brandId" class="input" style="width:150px">
          <option value="">请选择产品品牌</option>
          <option v-for="b in brands" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
        <div class="filter-actions">
          <button class="btn btn-primary btn-sm" :disabled="loading" @click="load(1)"><Icon name="search" /> 筛选</button>
          <button class="btn btn-line btn-sm" @click="reset">重置</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table-compact">
          <thead>
            <tr>
              <th>序号</th><th>上架</th><th>推荐</th><th>促销</th>
              <th>规格编码</th><th>货号/目录号</th><th>产品名称</th><th>产品分类</th>
              <th>品牌</th><th>产品规格</th><th>统一销售价</th><th>CAS号</th><th>库存</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in rows" :key="p.id">
              <td class="mono muted">{{ (page - 1) * size + i + 1 }}</td>
              <td><button class="switch" :class="{ on: p.active }" :title="p.active ? '点击下架' : '点击上架'" @click="toggleFlag(p, 'active')"></button></td>
              <td><button class="switch" :class="{ on: p.recommended }" title="首页推荐" @click="toggleFlag(p, 'recommended')"></button></td>
              <td><button class="switch" :class="{ on: p.promo }" title="促销标识" @click="toggleFlag(p, 'promo')"></button></td>
              <td class="mono">{{ p.skuCode || '—' }}</td>
              <td class="mono">{{ p.catalogNo || p.id }}</td>
              <td>
                <div class="cell-main">{{ p.title }}</div>
                <div class="cell-sub" v-if="p.englishName">{{ p.englishName }}</div>
              </td>
              <td>{{ p.path?.join(' → ') || categoryLabel(p) || '—' }}</td>
              <td>{{ brandName(p.brandId) }}</td>
              <td>{{ p.spec || p.unit || '—' }} <span class="muted">{{ p.salesUnit }}</span></td>
              <td class="nowrap">
                <strong class="mono teal-ink" v-if="!p.priceText">¥{{ p.price }}</strong>
                <span class="pill copper" v-else>{{ p.priceText }}</span>
                <div class="cell-sub" v-if="p.listPrice && p.listPrice !== p.price && !p.priceText">目录价 ¥{{ p.listPrice }}</div>
              </td>
              <td class="mono">{{ p.casNo || '—' }}</td>
              <td class="mono">{{ p.stock }}</td>
              <td>
                <div class="cell-actions">
                  <button class="link-btn" @click="openEdit(p, true)">查看</button>
                  <button class="link-btn" @click="openEdit(p, false)">编辑</button>
                  <button class="link-btn" @click="toAttachments(p)">附件</button>
                  <button class="link-btn solid" @click="remove(p)">删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!loading && !rows.length" class="empty">没有匹配的产品</p>
        <p v-if="loading" class="empty">加载中…</p>
      </div>
      <Pager :total="total" :page="page" :size="size" @change="load($event)" />
    </div>

    <!-- 产品详情编辑弹框（居中、多标签） -->
    <div v-if="dialog" class="dialog-mask" @click.self="closeDialog">
      <div class="dialog" role="dialog" aria-modal="true" :aria-label="dialogTitle">
        <div class="dialog-head">
          <h3>{{ dialogTitle }}</h3>
          <button class="dialog-close" aria-label="关闭" @click="closeDialog">×</button>
        </div>

        <div class="dialog-tabs">
          <button v-for="t in dialogTabs" :key="t.key" class="tab" :class="{ active: dtab === t.key }" @click="dtab = t.key">
            {{ t.label }}
          </button>
        </div>

        <div class="dialog-body">
          <!-- 基础信息 -->
          <div v-if="dtab === 'basic'" class="drawer-section">
            <h4>基础信息</h4>
            <div class="grid-2">
              <div class="field">
                <label>产品编号 <span style="color:var(--danger)">*</span></label>
                <div class="btn-row" style="gap:6px;flex-wrap:nowrap">
                  <input v-model="form.catalogNo" class="mono" placeholder="如 Y3091-25-12ML" :disabled="readonly">
                  <button v-if="!readonly" class="btn btn-line btn-sm" @click="generateNo">生成编号</button>
                </div>
              </div>
              <div class="field"><label>规格编码</label><input v-model="form.skuCode" class="mono" :disabled="readonly"></div>
              <div class="field">
                <label>产品名称 <span style="color:var(--danger)">*</span></label>
                <input v-model="form.title" :disabled="readonly">
              </div>
              <div class="field"><label>英文名称</label><input v-model="form.englishName" placeholder="请输入英文名称" :disabled="readonly"></div>
              <div class="field"><label>简称</label><input v-model="form.extra.shortName" placeholder="请输入简称" :disabled="readonly"></div>
              <div class="field">
                <label>产品品牌</label>
                <select v-model="form.brandId" :disabled="readonly"><option value="">请选择品牌</option><option v-for="b in brands" :key="b.id" :value="b.id">{{ b.name }}</option></select>
              </div>
              <div class="field">
                <label>产品分类</label>
                <div class="btn-row" style="gap:6px;flex-wrap:nowrap">
                  <SearchSelect
                    v-model="categoryValue"
                    :options="categoryChoices"
                    :disabled="readonly"
                    placeholder="输入分类名搜索，如 血清 / 培养基"
                    empty-text="没有匹配的分类，点右侧「选择分类」查看全部"
                  />
                  <button v-if="!readonly" type="button" class="btn btn-line btn-sm" @click="pickerOpen = true">选择分类</button>
                </div>
                <p v-if="categoryPathText" class="hint" style="margin-top:6px">{{ categoryPathText }}</p>
              </div>
              <div class="field">
                <label>CAS 信息</label>
                <div class="btn-row" style="gap:6px;flex-wrap:nowrap">
                  <input v-model="form.casNo" class="mono" placeholder="请选择 CAS 信息" :disabled="readonly">
                  <button v-if="!readonly" class="btn btn-line btn-sm" @click="casOpen = !casOpen">选择 CAS</button>
                </div>
                <div v-if="casOpen" class="pill-row" style="margin-top:6px">
                  <button v-for="c in casOptions" :key="c" type="button" class="pill muted" style="border:0" @click="form.casNo = c; casOpen = false">{{ c }}</button>
                  <span v-if="!casOptions.length" class="hint">暂无已登记 CAS 号</span>
                </div>
              </div>
              <div class="field"><label>排序值</label><input v-model.number="form.sort_order" type="number" :disabled="readonly"></div>
              <div class="field"><label>URL 标识 slug（官网详情页）</label><input v-model="form.slug" class="mono" :disabled="readonly"></div>
            </div>
            <div class="field" style="margin-top:14px"><label>备注信息</label><textarea v-model="form.extra.notes" rows="3" placeholder="请输入产品备注信息" :disabled="readonly"></textarea></div>
          </div>

          <!-- 产品规格 -->
          <div v-else-if="dtab === 'spec'" class="drawer-section">
            <h4>产品规格与价格</h4>
            <div class="grid-3">
              <div class="field">
                <label>销售单位</label>
                <div class="btn-row" style="gap:6px;flex-wrap:nowrap">
                  <select v-model="form.salesUnit" :disabled="readonly"><option value="">请选择</option><option v-for="u in unitOptions" :key="u" :value="u">{{ u }}</option></select>
                  <button v-if="!readonly" type="button" class="btn btn-line btn-sm" @click="openUnits">管理单位</button>
                </div>
              </div>
              <div class="field"><label>产品规格</label><input v-model="form.spec" placeholder="如 100 μL / 500 mL" :disabled="readonly"></div>
              <div class="field"><label>计价单位（前台展示）</label><input v-model="form.unit" placeholder="500 mL" :disabled="readonly"></div>
              <div class="field"><label>统一销售价（¥）</label><input v-model.number="form.price" type="number" min="0" step="0.01" :disabled="readonly"></div>
              <div class="field"><label>价格状态文本</label><input v-model="form.priceText" placeholder="无价格 / 面议 / 可申请免费试用" :disabled="readonly"></div>
              <div class="field"><label>目录价（¥）</label><input v-model.number="form.listPrice" type="number" min="0" step="0.01" :disabled="readonly"></div>
              <div class="field"><label>库存</label><input v-model.number="form.stock" type="number" min="0" :disabled="readonly"></div>
              <div class="field"><label>货期</label><select v-model="form.leadTime" :disabled="readonly"><option value="1周内">1周内</option><option value="一周内">一周内</option></select></div>
              <div class="field"><label>运费设置</label><select v-model="form.shippingRule" :disabled="readonly"><option value="">默认</option><option value="全国包邮">全国包邮</option><option value="运费">运费</option></select></div>
            </div>
            <div class="divider"></div>
            <div class="card-head" style="margin-bottom:8px"><h4 style="border:0;padding:0">规格参数表</h4><button v-if="!readonly" class="btn btn-line btn-sm" @click="form.specs.push(['',''])">+ 添加参数</button></div>
            <table class="kv-table">
              <tbody>
                <tr v-for="(row, i) in form.specs" :key="i">
                  <td style="width:35%"><input v-model="row[0]" class="input" placeholder="参数名" :disabled="readonly"></td>
                  <td><input v-model="row[1]" class="input" placeholder="参数值" :disabled="readonly"></td>
                  <td style="width:60px"><button v-if="!readonly" class="link-btn danger" @click="form.specs.splice(i,1)">删除</button></td>
                </tr>
              </tbody>
            </table>
            <div class="btn-row" style="margin-top:14px">
              <label class="checkbox-row"><input type="checkbox" v-model="form.active" :disabled="readonly"> 上架展示</label>
              <label class="checkbox-row"><input type="checkbox" v-model="form.recommended" :disabled="readonly"> 首页推荐</label>
              <label class="checkbox-row"><input type="checkbox" v-model="form.promo" :disabled="readonly"> 促销标识</label>
            </div>
          </div>

          <!-- 产品图片 -->
          <div v-else-if="dtab === 'images'" class="drawer-section">
            <h4>产品图片</h4>
            <div class="grid-2">
              <div class="field" style="grid-column:1 / -1">
                <label>产品主图 URL</label>
                <div class="btn-row">
                  <input v-model="form.imageUrl" class="input" style="flex:1;min-width:200px" placeholder="/uploads/MED-xxx.png" :disabled="readonly">
                  <label v-if="!readonly" class="btn btn-line btn-sm">上传主图<input type="file" accept="image/*" hidden @change="onImage"></label>
                </div>
                <img v-if="form.imageUrl" :src="form.imageUrl" alt="主图预览" style="margin-top:10px;max-height:120px;max-width:240px;object-fit:contain;border:1px solid var(--line);border-radius:4px;background:var(--white);padding:6px">
              </div>
              <div class="field" style="grid-column:1 / -1"><label>图集视角（逗号分隔示意图类型）</label><input v-model="viewsText" placeholder="flask, bottle, plate" :disabled="readonly"></div>
            </div>
            <div class="divider"></div>
            <div class="card-head" style="margin-bottom:8px"><h4 style="border:0;padding:0">已关联图片附件（{{ imageAttachments.length }}）</h4><button v-if="!readonly" class="btn btn-line btn-sm" @click="dtab = 'attachments'">管理附件</button></div>
            <div v-if="!imageAttachments.length" class="hint">暂未关联图片附件</div>
            <div v-else class="btn-row">
              <div v-for="a in imageAttachments" :key="a.id" class="media-card" style="width:140px">
                <img :src="a.url" :alt="a.name">
                <div class="meta">{{ a.name }}</div>
              </div>
            </div>
          </div>

          <!-- 产品描述 -->
          <div v-else-if="dtab === 'description'" class="drawer-section">
            <h4>产品描述</h4>
            <div class="field"><label>产品摘要</label><textarea v-model="form.summary" rows="3" :disabled="readonly"></textarea></div>
            <div class="field" style="margin-top:14px"><label>详情正文</label><textarea v-model="form.description" rows="10" :disabled="readonly"></textarea></div>
          </div>

          <!-- 注意事项 -->
          <div v-else-if="dtab === 'attention'" class="drawer-section">
            <div class="card-head"><h4>注意事项</h4><button v-if="!readonly" class="btn btn-line btn-sm" @click="fillAttention">填入标准模板</button></div>
            <textarea v-model="form.extra.attention" rows="12" style="width:100%" placeholder="请输入储存运输与使用注意事项" :disabled="readonly"></textarea>
          </div>

          <!-- 文献引用 -->
          <div v-else-if="dtab === 'references'" class="drawer-section">
            <h4>文献引用（每行一条）</h4>
            <textarea v-model="form.extra.references" rows="12" style="width:100%" placeholder="请输入相关文献引用" :disabled="readonly"></textarea>
          </div>

          <!-- 常见问答 -->
          <div v-else-if="dtab === 'faq'" class="drawer-section">
            <div class="card-head"><h4>常见问答</h4><button v-if="!readonly" class="btn btn-line btn-sm" @click="form.extra.faqItems.push(['',''])">+ 添加问答</button></div>
            <table class="kv-table">
              <tbody>
                <tr v-for="(row, i) in form.extra.faqItems" :key="i">
                  <td style="width:38%"><input v-model="row[0]" class="input" placeholder="问题 Q" :disabled="readonly"></td>
                  <td><input v-model="row[1]" class="input" placeholder="回答 A" :disabled="readonly"></td>
                  <td style="width:60px"><button v-if="!readonly" class="link-btn danger" @click="form.extra.faqItems.splice(i,1)">删除</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 扩展属性 -->
          <div v-else-if="dtab === 'extAttrs'" class="drawer-section">
            <div class="card-head"><h4>扩展属性</h4><button v-if="!readonly" class="btn btn-line btn-sm" @click="form.extra.extAttrs.push(['',''])">+ 添加属性</button></div>
            <table class="kv-table">
              <tbody>
                <tr v-for="(row, i) in form.extra.extAttrs" :key="i">
                  <td style="width:35%"><input v-model="row[0]" class="input" placeholder="属性名（如 储存条件）" :disabled="readonly"></td>
                  <td><input v-model="row[1]" class="input" placeholder="属性值" :disabled="readonly"></td>
                  <td style="width:60px"><button v-if="!readonly" class="link-btn danger" @click="form.extra.extAttrs.splice(i,1)">删除</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 扩展信息 -->
          <div v-else-if="dtab === 'extInfo'" class="drawer-section">
            <h4>扩展信息</h4>
            <textarea v-model="form.extra.extInfo" rows="12" style="width:100%" placeholder="其他补充说明" :disabled="readonly"></textarea>
          </div>

          <!-- 产品附件 -->
          <div v-else-if="dtab === 'attachments'" class="drawer-section">
            <div class="card-head">
              <h4>产品附件（{{ productAttachments.length }}）</h4>
              <button v-if="!readonly" class="btn btn-primary btn-sm" @click="openAttach">上传附件</button>
            </div>
            <div v-if="!form.id" class="empty">请先保存产品，再上传附件</div>
            <div v-else-if="!productAttachments.length" class="empty">暂无附件，请点击「上传附件」按钮添加</div>
            <div v-else class="table-wrap">
              <table class="table-compact"><thead><tr><th>类型</th><th>名称</th><th>文件</th><th>启用</th><th v-if="!readonly">操作</th></tr></thead>
                <tbody><tr v-for="a in productAttachments" :key="a.id">
                  <td><span class="pill">{{ typeName(a.typeCode) }}</span></td>
                  <td class="cell-main">{{ a.name }}</td>
                  <td><a :href="a.url" target="_blank" class="link-btn">打开 ↗</a></td>
                  <td><span class="pill" :class="a.enabled ? '' : 'muted'">{{ a.enabled ? '启用' : '停用' }}</span></td>
                  <td v-if="!readonly"><button class="link-btn solid" @click="removeAttachment(a)">删除</button></td>
                </tr></tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="dialog-foot">
          <span class="dialog-foot-note">{{ readonly ? '只读预览模式' : (dialog._new ? '新增后自动同步官网' : '保存当前产品后立即同步官网') }}</span>
          <button class="btn btn-line" @click="closeDialog">{{ readonly ? '关闭' : '取消' }}</button>
          <button v-if="!readonly" class="btn btn-primary" :disabled="saving" @click="submit">
            {{ saving ? '保存中…' : (dialog._new ? '确认创建' : '确认编辑') }}
          </button>
        </div>
      </div>
    </div>

    <!-- 上传附件：在产品编辑内直接完成，不再跳去附件管理页 -->
    <div v-if="attachOpen" class="unit-mask" @click.self="attachOpen = false">
      <div class="unit-modal" style="width:min(520px,100%)">
        <div class="drawer-head">
          <div>
            <h3>上传附件</h3>
            <p>PRODUCT ATTACHMENT</p>
          </div>
          <button class="dialog-close" type="button" aria-label="关闭" @click="attachOpen = false">×</button>
        </div>
        <div class="drawer-body">
          <div class="field">
            <label>附件类型</label>
            <select v-model="attachForm.typeCode">
              <option value="">请选择附件类型</option>
              <option v-for="t in (store.site?.attachmentTypes || [])" :key="t.code" :value="t.code">{{ t.name }}</option>
            </select>
          </div>
          <div class="field" style="margin-top:12px">
            <label>选择文件</label>
            <input type="file" @change="onAttachFile">
            <p class="hint" style="margin-top:6px">
              {{ attachForm.fileName ? '已选择：' + attachForm.fileName : '支持 PDF / Word / Excel / 图片 / ZIP / CSV，单个不超过 20 MB' }}
            </p>
          </div>
          <div class="field" style="margin-top:12px">
            <label>附件描述</label>
            <textarea v-model="attachForm.description" rows="3" placeholder="填写附件描述，留空则用文件名作为附件名称"></textarea>
          </div>
          <div class="field" style="margin-top:12px">
            <label>排序</label>
            <input v-model.number="attachForm.sort_order" type="number">
          </div>
        </div>
        <div class="drawer-foot">
          <span class="dialog-foot-note">上传后立即绑定到当前产品</span>
          <button class="btn btn-line btn-sm" type="button" @click="attachOpen = false">取消</button>
          <button class="btn btn-primary btn-sm" type="button" :disabled="attachUploading" @click="submitAttach">
            {{ attachUploading ? '上传中…' : '上传' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 分类选择弹框：搜索 + 层级表格，找不到时在弹框里跳去分类管理 -->
    <CategoryPicker
      v-if="pickerOpen"
      :categories="cats"
      :model-value="categoryValue"
      @close="pickerOpen = false"
      @select="onPickCategory"
      @manage="goManageCategories"
    />

    <!-- 计量单位管理：单位不止默认几个，随时可增删，保存后同步到站点设置 -->
    <div v-if="unitOpen" class="unit-mask" @click.self="unitOpen = false">
      <div class="unit-modal">
        <div class="drawer-head">
          <div>
            <h3>计量单位管理</h3>
            <p>PRODUCT UNITS</p>
          </div>
          <button class="dialog-close" type="button" aria-label="关闭" @click="unitOpen = false">×</button>
        </div>
        <div class="drawer-body">
          <div class="btn-row" style="gap:8px;flex-wrap:nowrap">
            <input v-model="newUnit" placeholder="如 支 / 盒 / 100 μL / 套装" style="flex:1 1 auto" @keyup.enter="addUnit">
            <button type="button" class="btn btn-primary btn-sm" @click="addUnit">添加</button>
          </div>
          <p class="hint" style="margin-top:8px">回车可连续添加；单位仅作为下拉候选，前台「计价单位」仍在规格里按产品单独填写。</p>
          <div class="unit-list">
            <span v-for="(u, i) in unitDraft" :key="u + i" class="unit-chip">
              {{ u }}
              <button type="button" :aria-label="`删除 ${u}`" @click="removeUnit(i)">×</button>
            </span>
            <span v-if="!unitDraft.length" class="hint">还没有单位，先添加一个</span>
          </div>
        </div>
        <div class="drawer-foot">
          <span class="dialog-foot-note">共 {{ unitDraft.length }} 个单位 · 保存后立即生效</span>
          <button type="button" class="btn btn-line btn-sm" @click="unitOpen = false">取消</button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="unitSaving" @click="saveUnits">
            {{ unitSaving ? '保存中…' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { store, reloadSite, notify } from '../store.js';
import {
  listCatalogProducts, createCatalogProduct, updateCatalogProduct, deleteCatalogProduct,
  uploadMedia, getCasOptions, putSection, uploadAttachment, createCatalogRecord, deleteCatalogRecord
} from '../api.js';
import Icon from '../components/Icon.vue';
import Pager from '../components/Pager.vue';
import CategoryPicker from '../components/CategoryPicker.vue';
import SearchSelect from '../components/SearchSelect.vue';

const rows = ref([]);
const total = ref(0);
const page = ref(1);
const size = 20;
const loading = ref(false);
const saving = ref(false);
const tab = ref('all');
const tabCounts = reactive({ all: 0, active: 0, inactive: 0, recommended: 0, promo: 0 });
const q = reactive({ keyword: '', catalogNo: '', category: '', brandId: '' });
const dialog = ref(null);
const readonly = ref(false);
const dtab = ref('basic');
const casOptions = ref([]);
const casOpen = ref(false);
const viewsText = ref('');
const form = reactive({});

const dialogTabs = [
  { key: 'basic', label: '基础信息' }, { key: 'spec', label: '产品规格' },
  { key: 'images', label: '产品图片' }, { key: 'description', label: '产品描述' },
  { key: 'attention', label: '注意事项' }, { key: 'references', label: '文献引用' },
  { key: 'faq', label: '常见问答' }, { key: 'extAttrs', label: '扩展属性' },
  { key: 'extInfo', label: '扩展信息' }, { key: 'attachments', label: '产品附件' }
];
const DEFAULT_UNITS = ['支', '盒', '套', '瓶', '台', '个', '根', '把', '管', '包', '块', '次'];
/** 单位列表来自站点设置 settings.units，管理员可在「管理单位」里自由增删 */
const unitOptions = computed(() => {
  const configured = Array.isArray(store.site?.settings?.units) ? store.site.settings.units : [];
  const base = configured.length ? configured : DEFAULT_UNITS;
  return [...new Set([...(form.salesUnit ? [form.salesUnit] : []), ...base])];
});
const unitOpen = ref(false);
const unitDraft = ref([]);
const newUnit = ref('');
const unitSaving = ref(false);

function openUnits() {
  const configured = Array.isArray(store.site?.settings?.units) ? store.site.settings.units : [];
  unitDraft.value = [...(configured.length ? configured : DEFAULT_UNITS)];
  newUnit.value = '';
  unitOpen.value = true;
}

function addUnit() {
  const v = newUnit.value.trim();
  if (!v) return;
  if (!unitDraft.value.includes(v)) unitDraft.value.push(v);
  newUnit.value = '';
}

function removeUnit(index) {
  unitDraft.value.splice(index, 1);
}

async function saveUnits() {
  unitSaving.value = true;
  try {
    await putSection('settings', { ...(store.site?.settings || {}), units: unitDraft.value });
    await reloadSite();
    notify('计量单位已保存，前台与后台立即生效');
    unitOpen.value = false;
  } catch (err) {
    notify(err.message, true);
  } finally {
    unitSaving.value = false;
  }
}

/* ---------- 产品附件：在产品编辑里直接上传，无需跳转到附件管理 ---------- */
const attachOpen = ref(false);
const attachUploading = ref(false);
const attachForm = reactive({ typeCode: '', fileName: '', dataUrl: '', description: '', sort_order: 0 });

function openAttach() {
  if (!form.id) {
    notify('请先保存产品，再上传附件', true);
    return;
  }
  const types = store.site?.attachmentTypes || [];
  attachForm.typeCode = types[0]?.code || '';
  attachForm.fileName = '';
  attachForm.dataUrl = '';
  attachForm.description = '';
  attachForm.sort_order = productAttachments.value.length;
  attachOpen.value = true;
}

function onAttachFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) {
    notify('附件不能超过 20 MB', true);
    e.target.value = '';
    return;
  }
  attachForm.fileName = file.name;
  const reader = new FileReader();
  reader.onload = () => { attachForm.dataUrl = String(reader.result || ''); };
  reader.readAsDataURL(file);
}

async function submitAttach() {
  if (!attachForm.dataUrl) {
    notify('请先选择文件', true);
    return;
  }
  if (!attachForm.typeCode) {
    notify('请选择附件类型', true);
    return;
  }
  attachUploading.value = true;
  try {
    const up = await uploadAttachment({ dataUrl: attachForm.dataUrl, filename: attachForm.fileName });
    await createCatalogRecord('attachments', {
      id: 'ATTF-' + Date.now().toString(36).toUpperCase().slice(-6),
      productId: form.id,
      typeCode: attachForm.typeCode,
      name: attachForm.description || attachForm.fileName,
      filename: up.filename,
      url: up.url,
      mime: up.mime,
      size: up.size,
      sort_order: Number(attachForm.sort_order) || 0,
      enabled: true,
      createdAt: new Date().toISOString()
    });
    await reloadSite();
    attachOpen.value = false;
    notify('附件已上传并绑定到当前产品');
  } catch (err) {
    notify(err.message, true);
  } finally {
    attachUploading.value = false;
  }
}

async function removeAttachment(a) {
  if (!window.confirm(`删除附件「${a.name}」？删除后官网该产品的资料下载里将不再显示。`)) return;
  try {
    await deleteCatalogRecord('attachments', a.id);
    await reloadSite();
    notify('附件已删除');
  } catch (err) {
    notify(err.message, true);
  }
}
const arts = ['flask', 'bottle', 'vial', 'tube', 'dish', 'plate', 'tip', 'bag', 'box', 'pack'];
const tabs = [
  { key: 'all', label: '全部产品' }, { key: 'active', label: '上架产品' },
  { key: 'inactive', label: '下架产品', tone: 'copper' },
  { key: 'recommended', label: '推荐产品' }, { key: 'promo', label: '促销产品', tone: 'danger' }
];
const dialogTitle = computed(() => readonly.value ? '产品详情' : (dialog.value?._new ? '新增产品' : '编辑产品'));
const cats = computed(() => store.site?.categories || []);
const brands = computed(() => store.site?.brands || []);
const l1s = computed(() => cats.value.filter(c => c.level === 1));
const categoryOptions = computed(() => cats.value.map(c => ({ id: c.id, label: '　'.repeat(c.level - 1) + c.name })));

const pickerOpen = ref(false);

/** 可搜索分类选项：带父级路径与层级，同名不同层也能区分 */
const categoryChoices = computed(() => {
  const map = new Map(cats.value.map(c => [c.id, c]));
  return cats.value.map(c => {
    const chain = [];
    let cur = c;
    while (cur) {
      chain.unshift(cur);
      cur = map.get(cur.parent_id);
    }
    return {
      value: c.id,
      label: c.name,
      path: chain.slice(0, -1).map(x => x.name).join(' > '),
      level: c.level,
      search: chain.map(x => x.name).join(' ')
    };
  });
});

function onPickCategory(id) {
  categoryValue.value = id;
  pickerOpen.value = false;
}

function goManageCategories() {
  if (!window.confirm('将离开当前产品编辑（未保存的修改会丢失），去分类管理新建分类？')) return;
  pickerOpen.value = false;
  closeDialog();
  store.section = 'categories';
}

/** 单选分类 → 自动拆回 l1 / l2 / l3（选三级时连同父级一起写入） */
const categoryValue = computed({
  get: () => form.l3 || form.l2 || form.l1 || '',
  set: id => {
    if (!id) {
      form.l1 = '';
      form.l2 = '';
      form.l3 = '';
      return;
    }
    const map = new Map(cats.value.map(c => [c.id, c]));
    const chain = [];
    let cur = map.get(id);
    while (cur) {
      chain.unshift(cur);
      cur = map.get(cur.parent_id);
    }
    form.l1 = chain[0]?.id || '';
    form.l2 = chain[1]?.id || '';
    form.l3 = chain[2]?.id || '';
  }
});

const categoryPathText = computed(() =>
  [form.l1, form.l2, form.l3]
    .filter(Boolean)
    .map(id => cats.value.find(c => c.id === id)?.name)
    .filter(Boolean)
    .join(' → ')
);
const brandName = id => brands.value.find(b => b.id === id)?.name || '—';
const categoryLabel = p => cats.value.find(c => c.id === p.l3 || c.id === p.l2 || c.id === p.l1)?.name || '';
const productAttachments = computed(() => (store.site?.productAttachments || []).filter(a => a.productId === form.id));
const imageAttachments = computed(() => productAttachments.value.filter(a => a.typeCode === 'IMAGE'));
const typeName = code => (store.site?.attachmentTypes || []).find(t => t.code === code)?.name || code;

function tabParams(key) {
  const p = { page: 1, size: 1 };
  if (q.keyword) p.q = q.keyword;
  if (q.catalogNo) p.catalogNo = q.catalogNo;
  if (q.category) p.category = q.category;
  if (q.brandId) p.brandId = q.brandId;
  if (key === 'active') p.status = 'active';
  else if (key === 'inactive') p.status = 'inactive';
  else if (key === 'recommended') p.recommended = '1';
  else if (key === 'promo') p.promo = '1';
  return p;
}
async function loadCounts() {
  try {
    const keys = ['all', 'active', 'inactive', 'recommended', 'promo'];
    const res = await Promise.all(keys.map(k => listCatalogProducts(tabParams(k))));
    keys.forEach((k, i) => { tabCounts[k] = res[i].total; });
  } catch (err) { notify(err.message, true); }
}
async function load(p = 1) {
  loading.value = true;
  page.value = p;
  try {
    const params = { ...tabParams(tab.value), page: p, size };
    const res = await listCatalogProducts(params);
    rows.value = res.items;
    total.value = res.total;
    await loadCounts();
  } catch (err) { notify(err.message, true); }
  finally { loading.value = false; }
}
function switchTab(key) { tab.value = key; load(1); }
function reset() { Object.assign(q, { keyword: '', catalogNo: '', category: '', brandId: '' }); load(1); }

async function toggleFlag(p, key) {
  const old = p[key];
  p[key] = !old;
  try {
    const updated = await updateCatalogProduct(p.id, { [key]: p[key] }, true);
    Object.assign(p, updated);
    store.dirty = false;
    loadCounts();
  } catch (err) {
    p[key] = old;
    notify(err.message, true);
  }
}
async function remove(p) {
  if (!confirm(`确定删除产品「${p.title}」？关联附件将一并移除，此操作不可撤销。`)) return;
  try {
    await deleteCatalogProduct(p.id);
    notify('产品已删除');
    await Promise.all([load(page.value), reloadSite()]);
  } catch (err) { notify(err.message, true); }
}
function toAttachments(p) { store.filterProductId = p.id; store.section = 'attachments'; closeDialog(); }

function blankForm() {
  return {
    id: '', slug: '', sort_order: 0, icon: 'i-flask', title: '', englishName: '',
    catalogNo: '', skuCode: '', l1: l1s.value[0]?.id || '', l2: '', l3: '',
    brandId: brands.value[0]?.id || '', salesUnit: '支', spec: '', unit: '',
    casNo: '', leadTime: '1周内', shippingRule: '全国包邮', price: 0, priceText: '',
    listPrice: null, stock: 999, art: 'flask', imageUrl: '', summary: '', description: '',
    specs: [], views: ['flask'], tags: [], active: true, recommended: false, promo: false,
    extra: { shortName: '', notes: '', attention: '', references: '', faq: '', extInfo: '', faqItems: [], extAttrs: [] }
  };
}
/** 列表里的商品是 Vue 响应式代理，不能被 structuredClone 复制（会抛 DataCloneError），统一走 JSON 深拷贝 */
function clone(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}
function fillForm(p) {
  const e = p.extra || {};
  Object.assign(form, blankForm(), clone(p), {
    extra: {
      shortName: e.shortName || '', notes: e.notes || '', attention: e.attention || '',
      references: e.references || '', faq: e.faq || '', extInfo: e.extInfo || '',
      faqItems: Array.isArray(e.faqItems) ? clone(e.faqItems) : [],
      extAttrs: Array.isArray(e.extAttrs) ? clone(e.extAttrs) : []
    },
    specs: Array.isArray(p.specs) ? clone(p.specs) : [],
    views: Array.isArray(p.views) ? clone(p.views) : ['flask']
  });
  viewsText.value = form.views.join(', ');
}
function openCreate() {
  readonly.value = false;
  dtab.value = 'basic';
  casOpen.value = false;
  fillForm(blankForm());
  dialog.value = { _new: true };
}
function openEdit(p, isReadonly) {
  readonly.value = isReadonly;
  dtab.value = 'basic';
  casOpen.value = false;
  fillForm(p);
  dialog.value = { _new: false, id: p.id };
}
function closeDialog() { dialog.value = null; casOpen.value = false; }
function generateNo() {
  form.catalogNo = 'YB' + Date.now().toString(36).toUpperCase().slice(-8);
}
function fillAttention() {
  form.extra.attention = '注意事项\n\n1. 具体的稀释比例请根据实验结果调整。尽量减少反复冻融。\n2. 实验过程中尽量避光，减少淬灭。\n3. 为了您的安全和健康，请穿实验服并戴一次性手套操作。';
}
async function onImage(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    const up = await uploadMedia({ dataUrl, filename: f.name, alt: form.title, group_name: 'product' });
    form.imageUrl = up.url;
    notify('主图已上传，请点击「确认编辑」保存');
  } catch (err) { notify(err.message, true); }
  e.target.value = '';
}
async function submit() {
  if (!form.title.trim()) { dtab.value = 'basic'; return notify('请填写产品名称', true); }
  if (!form.catalogNo.trim()) { dtab.value = 'basic'; return notify('请填写产品编号', true); }
  saving.value = true;
  try {
    const payload = {
      ...form,
      views: viewsText.value.split(/[,，]/).map(x => x.trim()).filter(Boolean),
      specs: form.specs.filter(r => String(r[0] || '').trim()),
      extra: {
        ...form.extra,
        faqItems: form.extra.faqItems.filter(r => String(r[0] || '').trim()),
        extAttrs: form.extra.extAttrs.filter(r => String(r[0] || '').trim())
      },
      carouselSummary: form.summary, description: form.description || form.summary,
      sub: cats.value.find(c => c.id === form.l3)?.name || cats.value.find(c => c.id === form.l2)?.name || ''
    };
    delete payload.path;
    if (dialog.value._new) {
      const created = await createCatalogProduct(payload);
      notify(`产品「${created.title}」已创建`);
      closeDialog();
      await Promise.all([load(1), reloadSite()]);
    } else {
      const updated = await updateCatalogProduct(dialog.value.id, payload, false);
      Object.assign(rows.value, rows.value.map(r => r.id === updated.id ? updated : r));
      notify('产品信息已保存，官网刷新即生效');
      closeDialog();
      await Promise.all([load(page.value), reloadSite()]);
    }
    store.dirty = false;
  } catch (err) { notify(err.message, true); }
  finally { saving.value = false; }
}

onMounted(async () => {
  try { casOptions.value = (await getCasOptions()).items || []; } catch { /* ignore */ }
  await load(1);
});
watch(() => store.site?.brands?.length, () => { /* 品牌由站点设置同步，无需重载全表 */ });
</script>
