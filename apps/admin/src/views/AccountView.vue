<template>
  <div>
    <div class="page-head">
      <div><div class="page-eyebrow">OPERATIONS · ACCOUNT</div><h2>账号安全</h2><p>单管理员模式，修改密码后立即失效当前会话</p></div>
    </div>
    <div class="card" style="max-width:520px">
    <div class="card-head"><div><h3>修改管理员密码</h3><p>修改成功后会退出登录，请使用新密码重新登录</p></div></div>
    <form @submit.prevent="submit">
      <div class="field" style="margin-bottom:14px"><label>当前密码</label><input v-model="currentPassword" type="password" required></div>
      <div class="field" style="margin-bottom:14px"><label>新密码（至少 8 位）</label><input v-model="newPassword" type="password" required minlength="8"></div>
      <div class="field" style="margin-bottom:18px"><label>确认新密码</label><input v-model="confirm" type="password" required minlength="8"></div>
      <p v-if="error" style="color:#9A5A2E;font-size:12px">{{ error }}</p>
      <button class="btn btn-primary" type="submit" :disabled="busy">{{ busy ? '提交中…' : '修改密码' }}</button>
    </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { store, notify } from '../store.js';
import { changePassword } from '../api.js';

const currentPassword = ref(''), newPassword = ref(''), confirm = ref(''), error = ref(''), busy = ref(false);
async function submit() {
  error.value = '';
  if (newPassword.value !== confirm.value) { error.value = '两次输入的新密码不一致'; return; }
  busy.value = true;
  try {
    await changePassword({ currentPassword: currentPassword.value, newPassword: newPassword.value });
    store.authenticated = false;
    store.site = null;
    notify('密码已修改，请重新登录');
  } catch (e) { error.value = e.message; }
  finally { busy.value = false; }
}
</script>
