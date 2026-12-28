<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-head">
        <img v-if="logoUrl" :src="logoUrl" alt="DIB 帝博生物" style="max-width:160px;max-height:44px;object-fit:contain">
        <h1>帝博生物 · 内容管理后台</h1>
        <p>DIB BIO · CONTENT MANAGEMENT SYSTEM</p>
      </div>
      <div class="auth-body">
        <h2>{{ store.initialized ? '管理员登录' : '初始化管理员账号' }}</h2>
        <p class="auth-tip">{{ store.initialized ? '使用管理员账号登录以管理官网内容。' : '首次使用，请设置管理员账号与密码（密码至少 8 位）。' }}</p>
        <form @submit.prevent="submit">
          <div class="field" style="margin-bottom:14px">
            <label>管理员账号</label>
            <input v-model="username" autocomplete="username" required placeholder="例如 admin">
          </div>
          <div class="field" style="margin-bottom:14px">
            <label>密码</label>
            <input v-model="password" type="password" autocomplete="current-password" required placeholder="至少 8 位">
          </div>
          <div v-if="!store.initialized" class="field" style="margin-bottom:14px">
            <label>确认密码</label>
            <input v-model="confirm" type="password" autocomplete="new-password" required placeholder="再次输入密码">
          </div>
          <p v-if="error" style="color:#9A5A2E;font-size:12px;margin:0 0 12px">{{ error }}</p>
          <button class="btn btn-primary" style="width:100%" type="submit" :disabled="busy">
            {{ busy ? '请稍候…' : (store.initialized ? '登录' : '创建账号并进入') }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { store, refreshAuth, reloadSite, notify } from '../store.js';
import { setupAdmin, loginAdmin, getSite } from '../api.js';

const username = ref(''), password = ref(''), confirm = ref('');
const error = ref(''), busy = ref(false), logoUrl = ref('');

onMounted(async () => {
  try {
    await refreshAuth();
    const site = await getSite();
    logoUrl.value = (site?.settings?.logo || '').trim();
  } catch (e) { error.value = e.message; }
});

async function submit() {
  error.value = '';
  if (password.value.length < 8) { error.value = '密码长度至少 8 位'; return; }
  if (!store.initialized && password.value !== confirm.value) { error.value = '两次输入的密码不一致'; return; }
  busy.value = true;
  try {
    if (store.initialized) await loginAdmin({ username: username.value, password: password.value });
    else await setupAdmin({ username: username.value, password: password.value });
    const wasInit = store.initialized;
    store.initialized = true;
    store.authenticated = true;
    store.username = username.value;
    await reloadSite();
    notify(wasInit ? '登录成功' : '管理员账号已创建');
  } catch (e) { error.value = e.message; }
  finally { busy.value = false; }
}
</script>
