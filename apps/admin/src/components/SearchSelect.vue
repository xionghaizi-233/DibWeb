<script setup>
/**
 * 可输入搜索的下拉选择器（combobox）。
 * - 聚焦后展开全部选项，输入即过滤（匹配名称 + 父级路径）
 * - 每项显示层级徽标与父级路径，键盘 ↑↓ / Enter / Esc 可用
 * - 单选，支持清空
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '输入关键字搜索' },
  disabled: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  emptyText: { type: String, default: '没有匹配项' }
});

const emit = defineEmits(['update:modelValue', 'change']);

const rootEl = ref(null);
const open = ref(false);
const keyword = ref('');
const active = ref(0);

const selected = computed(() => props.options.find(o => o.value === props.modelValue) || null);
const display = computed(() => (open.value ? keyword.value : selected.value?.label || ''));

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return props.options;
  return props.options.filter(o => `${o.label} ${o.path || ''} ${o.search || ''}`.toLowerCase().includes(kw));
});

function openList() {
  if (props.disabled || open.value) return;
  open.value = true;
  keyword.value = '';
  const idx = filtered.value.findIndex(o => o.value === props.modelValue);
  active.value = idx > 0 ? idx : 0;
  document.addEventListener('click', onDocClick, true);
}

function closeList() {
  open.value = false;
  keyword.value = '';
  document.removeEventListener('click', onDocClick, true);
}

function onDocClick(e) {
  if (rootEl.value && !rootEl.value.contains(e.target)) closeList();
}

function pick(option) {
  emit('update:modelValue', option.value);
  emit('change', option);
  closeList();
}

function clear() {
  emit('update:modelValue', '');
  emit('change', null);
  keyword.value = '';
}

function onInput(e) {
  if (!open.value) openList();
  keyword.value = e.target.value;
  active.value = 0;
}

function onKeydown(e) {
  if (!open.value) {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      openList();
    }
    return;
  }
  const list = filtered.value;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    active.value = Math.min(list.length - 1, active.value + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    active.value = Math.max(0, active.value - 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (list[active.value]) pick(list[active.value]);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeList();
  }
}

watch(() => props.modelValue, () => { active.value = 0; });
onBeforeUnmount(() => document.removeEventListener('click', onDocClick, true));
</script>

<template>
  <div ref="rootEl" class="combo" :class="{ 'is-open': open, 'is-disabled': disabled }">
    <div class="combo-control">
      <input
        class="combo-input"
        type="text"
        autocomplete="off"
        :value="display"
        :placeholder="selected && !open ? selected.label : placeholder"
        :disabled="disabled"
        @focus="openList"
        @input="onInput"
        @keydown="onKeydown"
      />
      <button
        v-if="clearable && modelValue && !disabled && !open"
        type="button"
        class="combo-clear"
        aria-label="清空"
        @click.stop="clear"
      >
        ×
      </button>
      <span class="combo-caret" aria-hidden="true">▾</span>
    </div>

    <div v-if="open" class="combo-drop">
      <button
        v-for="(opt, i) in filtered"
        :key="opt.value"
        type="button"
        class="combo-opt"
        :class="{ 'is-active': i === active, 'is-selected': opt.value === modelValue }"
        @mouseenter="active = i"
        @mousedown.prevent="pick(opt)"
      >
        <span class="combo-opt-main">
          <span class="combo-opt-name">{{ opt.label }}</span>
          <span v-if="opt.level" class="combo-level" :class="`lv${opt.level}`">{{ opt.level }}级</span>
        </span>
        <span v-if="opt.path" class="combo-opt-path">{{ opt.path }}</span>
      </button>
      <p v-if="!filtered.length" class="combo-empty">{{ emptyText }}</p>
    </div>
  </div>
</template>
