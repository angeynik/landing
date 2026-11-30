import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const apiPort = process.env.LANDING_PORT || 3100;

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
});
