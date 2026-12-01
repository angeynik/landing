import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { createApp } from './server/app.js';
import { createLeadStore } from './server/leadStore.js';
import { createTelegramNotifier } from './server/telegram.js';
import { createCatalogStore } from './server/configurator/catalog.js';
import { createSalesBot } from './server/salesBot.js';
import { buildSpecPdf } from './server/specPdf.js';
import { site } from './src/config.js';

// В режиме разработки API заявок работает внутри dev-сервера Vite:
// одна команда `npm run serve` — и сайт, и приём заявок (в data/leads.jsonl).
function leadsApi() {
  return {
    name: 'landing-leads-api',
    configureServer(server) {
      const envFile = path.resolve('.env');
      if (existsSync(envFile)) process.loadEnvFile(envFile);
      const env = process.env;
      const log = (msg) => server.config.logger.info(`[landing] ${msg}`);
      const store = createLeadStore(path.resolve(env.LANDING_DATA_DIR || 'data'));
      const makePdf = (lead, currency) => buildSpecPdf(lead, { site, currency });
      // В разработке бот по умолчанию НЕ опрашивает Telegram (иначе конфликт с рабочим сервером
      // на том же токене) — только строит ссылки. Включить опрос: LANDING_TG_POLLING=true.
      const salesBot = env.LANDING_TG_TOKEN
        ? createSalesBot({ token: env.LANDING_TG_TOKEN, managerChatId: env.LANDING_TG_CHAT_ID, store, buildPdf: makePdf, site, log })
        : null;
      salesBot?.start({ polling: env.LANDING_TG_POLLING === 'true' });
      server.httpServer?.once('close', () => salesBot?.stop());
      const app = createApp({
        store,
        salesBot,
        buildSpecPdf: makePdf,
        catalogStore: createCatalogStore(path.resolve(env.LANDING_CATALOG || 'data/configurator.json'), log),
        distDir: null,
        adminToken: env.LANDING_ADMIN_TOKEN || 'dev',
        notify: createTelegramNotifier({ token: env.LANDING_TG_TOKEN, chatId: env.LANDING_TG_CHAT_ID }),
        log,
      });
      server.middlewares.use((req, res, next) => {
        if (req.url.startsWith('/api/')) return app(req, res);
        if (req.url === '/configurator' || req.url.startsWith('/configurator?')) {
          res.writeHead(301, { Location: req.url.replace('/configurator', '/configurator/') });
          return res.end();
        }
        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [vue(), leadsApi()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve('index.html'),
        configurator: path.resolve('configurator/index.html'),
      },
    },
  },
});
