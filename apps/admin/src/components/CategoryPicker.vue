<script setup>
/**
 * 产品分类选择弹框：搜索 + 层级表格，点行单选，确定后回填。
 * 找不到分类时在空状态里给出「去分类管理新建」入口，不再占用页面上的独立按钮。
 */
import { computed, onMounted, ref } from 'vue';

const props = defineProps({
  categories: { type: Array, default: () => [] },
  modelValue: { type: String, default: '' }
});

const emit = defineEmits(['close', 'select', 'manage']);

const keyword = ref('');
const picked = ref(props.modelValue || '');
const searchInput = ref(null);

/** 扁平化成分组树顺序：一级 → 其子级 → 下一个一级，和分类管理里的顺序一致 */
const ordered = computed(() => {
  const byParent = new Map();
  for (const c of props.categories) {
    const key = c.parent_id || '';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(c);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }
  const out = [];
  const walk = pid => {
    for (const node of byParent.get(pid) || []) {
      out.push(node);
      walk(node.id);
    }
  };
  walk('');
  return out;
});

const withPath = computed(() => {
  const map = new Map(props.categories.map(c => [c.id, c]));
  return ordered.value.map(c => {
    const chain = [];
    let cur = c;
    while (cur) {
      chain.unshift(cur);
      cur = map.get(cur.parent_id);
    }
    return { ...c, path: chain.slice(0, -1).map(x => x.name).join(' > ') };
  });
});

const rows = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return withPath.value;
  return withPath.value.filter(r => `${r.name} ${r.path}`.toLowerCase().includes(kw));
});

const pickedText = computed(() => {
  const hit = withPath.value.find(r => r.id === picked.value);
  return hit ? [hit.path, hit.name].filter(Boolean).join(' > ') : '';
});

onMounted(() => searchInput.value?.focus());
</script>

<template>
  <div class="unit-mask" @click.self="emit('close')">
    <div class="cat-modal">
      <div class="drawer-head">
        <div>
          <h3>选择产品分类</h3>
          <p>SELECT CATEGORY</p>
        </div>
        <button class="dialog-close" type="button" aria-label="关闭" @click="emit('close')">×</button>
      </div>

      <div class="cat-search">
        <input ref="searchInput" v-model="keyword" type="search" placeholder="搜索分类…" />
      </div>

      <div class="cat-table-wrap">
        <table class="cat-table">
          <thead>
            <tr>
              <th class="c-check">选择</th>
              <th>分类名称</th>
              <th>父级分类路径</th>
              <th class="c-sort">排序值</th>
              <th class="c-level">层级</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows"
              :key="r.id"
              :class="{ 'is-picked': picked === r.id }"
              @click="picked = r.id"
            >
              <td class="c-check">
                <input v-model="picked" type="radio" name="dib-category" :value="r.id" @click.stop />
              </td>
              <td>
                <span class="cat-name" :class="`lv${r.level}`">{{ r.name }}</span>
              </td>
              <td class="cat-path">{{ r.path || '—' }}</td>
              <td class="c-sort mono">{{ r.sort_order ?? 0 }}</td>
              <td class="c-level">
                <span class="combo-level" :class="`lv${r.level}`">{{ r.level }}级</span>
              </td>
            </tr>
          </tbody>
        </table>

        <p v-if="!rows.length" class="cat-empty">
          没有找到「{{ keyword }}」对应的分类，
          <button type="button" class="link" @click="emit('manage')">去分类管理新建一个</button>
        </p>
      </div>

      <div class="drawer-foot">
        <span class="dialog-foot-note">{{ pickedText ? `已选择：${pickedText}` : '请选择一个分类' }}</span>
        <button class="btn btn-line btn-sm" type="button" @click="emit('close')">取消</button>
        <button class="btn btn-primary btn-sm" type="button" :disabled="!picked" @click="emit('select', picked)">确定选择</button>
      </div>
    </div>
  </div>
</template>
