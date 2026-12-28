import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  // 环境变量统一放在仓库根目录，便于三个应用共用一份配置
  const env = loadEnv(mode, path.resolve(__dirname, '../..'), '');
  const proxyTarget = env.API_PROXY_TARGET || 'http://127.0.0.1:3000';

  return {
    root: __dirname,
    base: '/admin/',
    plugins: [vue()],
    build: {
      outDir: path.resolve(__dirname, 'dist'),
      emptyOutDir: true,
      sourcemap: false
    },
    server: {
      port: 5173,
      proxy: {
        '/api': proxyTarget,
        '/uploads': proxyTarget
      }
    },
    preview: {
      port: 4174,
      proxy: {
        '/api': proxyTarget,
        '/uploads': proxyTarget
      }
    }
  };
});
