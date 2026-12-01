import http from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createLeadStore } from './leadStore.js';
import { createTelegramNotifier } from './telegram.js';
import { createCatalogStore } from './configurator/catalog.js';
import { createSalesBot } from './salesBot.js';
import { buildSpecPdf } from './specPdf.js';
import { site } from '../src/config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const envFile = path.join(projectRoot, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
const port = Number(env.LANDING_PORT || 3100);
const dataDir = path.resolve(projectRoot, env.LANDING_DATA_DIR || 'data');
const log = (msg) => console.log(`[landing] ${new Date().toISOString()} ${msg}`);

const notify = createTelegramNotifier({ token: env.LANDING_TG_TOKEN, chatId: env.LANDING_TG_CHAT_ID });
if (!env.LANDING_ADMIN_TOKEN) log('LANDING_ADMIN_TOKEN не задан — просмотр заявок через API выключен');
if (!notify) log('Telegram не настроен — заявки только сохраняются в файл');

const store = createLeadStore(dataDir);
const makePdf = (lead, currency) => buildSpecPdf(lead, { site, currency });
// Бот продаж — тот же токен, что и для уведомлений о заявках (LANDING_TG_TOKEN).
const salesBot = env.LANDING_TG_TOKEN
  ? createSalesBot({ token: env.LANDING_TG_TOKEN, managerChatId: env.LANDING_TG_CHAT_ID, store, buildPdf: makePdf, site, log })
  : null;
if (salesBot) salesBot.start({ polling: env.LANDING_TG_POLLING !== 'false' });

const app = createApp({
  store,
  salesBot,
  buildSpecPdf: makePdf,
  catalogStore: createCatalogStore(path.resolve(projectRoot, env.LANDING_CATALOG || 'data/configurator.json'), log),
  distDir: path.join(projectRoot, 'dist'),
  adminToken: env.LANDING_ADMIN_TOKEN,
  notify,
  trustProxy: env.LANDING_TRUST_PROXY === 'true',
  log,
});

http.createServer(app).listen(port, () => log(`слушает http://localhost:${port}, заявки → ${dataDir}/leads.jsonl`));
