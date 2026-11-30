import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { createApp } from './server/app.js';
import { createLeadStore } from './server/leadStore.js';
import { createTelegramNotifier } from './server/telegram.js';

// В режиме разработки API заявок работает внутри dev-сервера Vite:
// одна команда `npm run serve` — и сайт, и приём заявок (в data/leads.jsonl).
function leadsApi() {
  return {
    name: 'landing-leads-api',
    configureServer(server) {
      const envFile = path.resolve('.env');
      if (existsSync(envFile)) process.loadEnvFile(envFile);
      const env = process.env;
      const app = createApp({
        store: createLeadStore(path.resolve(env.LANDING_DATA_DIR || 'data')),
        distDir: null,
        adminToken: env.LANDING_ADMIN_TOKEN || 'dev',
        notify: createTelegramNotifier({ token: env.LANDING_TG_TOKEN, chatId: env.LANDING_TG_CHAT_ID }),
        log: (msg) => server.config.logger.info(`[landing] ${msg}`),
      });
      server.middlewares.use((req, res, next) => (req.url.startsWith('/api/') ? app(req, res) : next()));
    },
  };
}

export default defineConfig({
  plugins: [vue(), leadsApi()],
});
