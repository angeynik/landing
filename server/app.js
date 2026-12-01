import { readFile, stat } from 'node:fs/promises';
import { timingSafeEqual, randomBytes } from 'node:crypto';
import path from 'node:path';
import { validateLead } from './validate.js';
import { createRateLimiter } from './rateLimit.js';
import { leadsToCsv } from './format.js';
import { computeQuote, publicQuote, publicCatalog } from './configurator/quote.js';
import { CURRENCIES } from '../src/configurator/money.js';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};
const MAX_BODY = 20 * 1024;

function send(res, status, body, headers = {}) {
  const isText = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(isText ? body : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null')); }
      catch { reject(Object.assign(new Error('bad json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function tokenMatches(given, expected) {
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * HTTP-обработчик лендинга: API заявок и раздача собранного сайта из distDir.
 */
export function createApp({
  store, catalogStore, distDir, adminToken, notify, salesBot, buildSpecPdf, trustProxy = false, rateLimiter, log = () => {},
}) {
  const allow = rateLimiter || createRateLimiter();
  const root = distDir ? path.resolve(distDir) : null;

  const clientIp = (req) => {
    if (trustProxy) {
      const fwd = req.headers['x-forwarded-for'];
      if (fwd) return String(fwd).split(',')[0].trim();
    }
    return req.socket.remoteAddress || '';
  };

  async function postLead(req, res) {
    if (!String(req.headers['content-type'] || '').includes('application/json')) {
      return send(res, 415, { ok: false, error: 'Ожидается JSON' });
    }
    const ip = clientIp(req);
    let body;
    try {
      body = await readJson(req);
    } catch (err) {
      return send(res, err.status || 400, { ok: false, error: 'Некорректный запрос' });
    }
    const result = validateLead(body);
    if (!result.ok) return send(res, 422, { ok: false, error: 'Проверьте поля формы', errors: result.errors });
    if (result.spam) return send(res, 200, { ok: true });
    if (!allow(ip)) return send(res, 429, { ok: false, error: 'Слишком много заявок. Позвоните нам или попробуйте позже' });

    // Заявка из конфигуратора: сервер сам пересчитывает стоимость по своему каталогу.
    if (result.lead.type === 'configurator') {
      if (!catalogStore || !body.config) return send(res, 422, { ok: false, error: 'Нет конфигурации' });
      const quote = computeQuote(await catalogStore.get(), body.config);
      result.lead.package = quote.packageName;
      result.lead.configurator = {
        config: quote.config,
        quote,
        currency: CURRENCIES.includes(body.currency) ? body.currency : quote.currency,
      };
      // Код для ссылки на бота: по нему бот найдёт заявку и пришлёт PDF.
      result.lead.specToken = randomBytes(12).toString('base64url');
    }

    const record = await store.add(result.lead, { ip, userAgent: String(req.headers['user-agent'] || '').slice(0, 300) });
    log(`заявка ${record.id} (${record.type})`);
    if (notify) {
      notify(record).catch((err) => log(`уведомление в Telegram не отправлено: ${err.message}`));
    }
    const telegramLink = record.specToken ? salesBot?.link(record.specToken) || null : null;
    return send(res, 201, { ok: true, id: record.id, ...(telegramLink ? { telegramLink } : {}) });
  }

  async function getCatalog(res) {
    if (!catalogStore) return send(res, 404, { ok: false, error: 'Конфигуратор не настроен' });
    let catalog;
    try {
      catalog = await catalogStore.get();
    } catch (err) {
      log(err.message);
      return send(res, 503, { ok: false, error: 'Конфигуратор временно недоступен' });
    }
    return catalog;
  }

  async function postQuote(req, res) {
    let body;
    try {
      body = await readJson(req);
    } catch (err) {
      return send(res, err.status || 400, { ok: false, error: 'Некорректный запрос' });
    }
    const catalog = await getCatalog(res);
    if (!catalog || res.headersSent) return;
    return send(res, 200, { ok: true, quote: publicQuote(computeQuote(catalog, body?.config)) });
  }

  function isAdmin(req, url) {
    const auth = String(req.headers.authorization || '');
    const given = auth.startsWith('Bearer ') ? auth.slice(7) : url.searchParams.get('token');
    return tokenMatches(given, adminToken);
  }

  // PDF спецификации по заявке — для менеджера (например, отправить клиенту в Viber).
  async function getSpecPdf(req, res, url, id) {
    if (!isAdmin(req, url)) return send(res, 401, { ok: false, error: 'Нужен токен' });
    if (!buildSpecPdf) return send(res, 404, { ok: false, error: 'PDF не настроен' });
    const lead = (await store.list()).find((l) => l.id === id);
    if (!lead?.configurator?.quote) return send(res, 404, { ok: false, error: 'Нет заявки из конфигуратора с таким id' });
    const currency = CURRENCIES.includes(url.searchParams.get('currency')) ? url.searchParams.get('currency') : undefined;
    const pdf = await buildSpecPdf(lead, currency);
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="spec-${id.slice(0, 8)}.pdf"`,
      'X-Content-Type-Options': 'nosniff',
    });
    return res.end(pdf);
  }

  async function getLeads(req, res, url) {
    if (!isAdmin(req, url)) return send(res, 401, { ok: false, error: 'Нужен токен' });
    const leads = await store.list();
    if (url.searchParams.get('format') === 'csv') {
      return send(res, 200, leadsToCsv(leads), {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="leads.csv"',
      });
    }
    return send(res, 200, { ok: true, count: leads.length, leads });
  }

  async function serveStatic(req, res, url) {
    if (!root) return send(res, 404, 'Not found');
    let rel;
    try { rel = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Bad request'); }
    let file = path.join(root, path.normalize(rel));
    if (!file.startsWith(root)) return send(res, 403, 'Forbidden');
    try {
      const s = await stat(file);
      if (s.isDirectory()) file = path.join(file, 'index.html');
    } catch {
      file = path.extname(rel) ? null : path.join(root, 'index.html');
    }
    if (!file) return send(res, 404, 'Not found');
    try {
      const data = await readFile(file);
      const immutable = file.includes(`${path.sep}assets${path.sep}`);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      send(res, 404, 'Not found');
    }
  }

  return async function handler(req, res) {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname === '/api/leads') {
        if (req.method === 'POST') return await postLead(req, res);
        if (req.method === 'GET') return await getLeads(req, res, url);
        return send(res, 405, { ok: false, error: 'Метод не поддерживается' }, { Allow: 'GET, POST' });
      }
      if (url.pathname === '/api/configurator' && req.method === 'GET') {
        const catalog = await getCatalog(res);
        if (catalog && !res.headersSent) return send(res, 200, { ok: true, catalog: publicCatalog(catalog) }, { 'Cache-Control': 'no-cache' });
        return;
      }
      if (url.pathname === '/api/configurator/quote' && req.method === 'POST') return await postQuote(req, res);
      const specMatch = url.pathname.match(/^\/api\/leads\/([0-9a-f-]{36})\/spec\.pdf$/);
      if (specMatch && req.method === 'GET') return await getSpecPdf(req, res, url, specMatch[1]);
      if (url.pathname === '/api/health') return send(res, 200, { ok: true });
      if (req.method === 'GET' || req.method === 'HEAD') return await serveStatic(req, res, url);
      return send(res, 405, 'Method not allowed');
    } catch (err) {
      log(`ошибка обработки ${req.method} ${url.pathname}: ${err.message}`);
      if (!res.headersSent) send(res, 500, { ok: false, error: 'Ошибка сервера. Позвоните нам, пожалуйста' });
    }
  };
}
