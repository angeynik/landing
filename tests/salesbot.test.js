import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { computeQuote } from '../server/configurator/quote.js';
import { buildSpecPdf, specRows, money } from '../server/specPdf.js';
import { createSalesBot } from '../server/salesBot.js';
import { createApp } from '../server/app.js';
import { createLeadStore } from '../server/leadStore.js';
import { createCatalogStore } from '../server/configurator/catalog.js';

const catalog = JSON.parse(readFileSync(new URL('../data/configurator.json', import.meta.url), 'utf8'));
const site = { brand: 'a78.by', phone: '+375 (29) 684-58-00', siteUrl: 'https://a78.by' };
const quote = computeQuote(catalog, { package: 'optima', devices: { camera: 2, sensor_leak: 3 } });

test('specRows: пересчёт в валюту по курсу из расчёта', () => {
  const byn = specRows(quote, 'BYN');
  assert.equal(byn.total, quote.total);
  const usd = specRows(quote, 'USD');
  assert.equal(usd.currency, 'USD');
  const cam = usd.sections.find((s) => s.id === 'video').rows[0];
  const dev = catalog.devices.find((d) => d.id === 'camera');
  assert.equal(cam.price, Math.round(dev.price * quote.rates.USD * 100) / 100);
  assert.equal(cam.total, Math.round(2 * (cam.price + cam.setup) * 100) / 100);
  assert.ok(Math.abs(usd.total - quote.total * quote.rates.USD) < 1, 'округление строк почти не меняет итог');
  assert.equal(specRows(quote, 'XXX').currency, 'BYN', 'неизвестная валюта → базовая');
  assert.equal(money(1234.5, 'BYN'), '1 234,50 BYN');
});

test('buildSpecPdf: корректный PDF, в том числе многостраничный', async () => {
  const lead = { id: '3ddfa4dc-ad58-44a5-a724-a37a32f90c91', createdAt: new Date().toISOString(), name: 'Анна', phone: '+375291112233', configurator: { quote, currency: 'EUR' } };
  const pdf = await buildSpecPdf(lead, { site });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.length > 5000);
  const big = computeQuote(catalog, { package: 'individual', devices: Object.fromEntries(catalog.devices.map((d) => [d.id, 3])), custom: ['Полив', 'Сауна'] });
  const pdf2 = await buildSpecPdf({ ...lead, configurator: { quote: big } }, { site });
  assert.match(pdf2.toString('latin1'), /\/Count 2/);
  await assert.rejects(() => buildSpecPdf({ id: 'x' }, { site }), /нет расчёта/);
});

// --- бот с поддельным Telegram ---
function fakeTelegram() {
  const calls = [];
  let msgId = 100;
  const fetchImpl = async (url, opts) => {
    const method = url.split('/').pop();
    const body = opts.body instanceof FormData ? Object.fromEntries(opts.body.entries()) : JSON.parse(opts.body);
    calls.push({ method, body });
    const result = method === 'getMe' ? { username: 'a78_sales_bot' } : { message_id: ++msgId };
    return { json: async () => ({ ok: true, result }) };
  };
  return { calls, fetchImpl };
}

function makeBot(leads) {
  const tg = fakeTelegram();
  const bot = createSalesBot({
    token: 'T', managerChatId: 999, site, fetchImpl: tg.fetchImpl,
    store: { list: async () => leads },
    buildPdf: async () => Buffer.from('%PDF-test'),
  });
  return { bot, tg };
}
const msg = (chatId, text, extra = {}) => ({ update_id: 1, message: { message_id: 7, chat: { id: chatId, type: chatId === 999 ? 'group' : 'private' }, from: { id: chatId, first_name: 'Анна', username: 'anna' }, text, ...extra } });

test('бот: /start <код> присылает PDF клиенту и уведомляет менеджера', async () => {
  const lead = { id: '3ddfa4dc-ad58-44a5-a724-a37a32f90c91', specToken: 'tok_ABCdef12345', name: 'Анна', phone: '+375291112233', configurator: { quote } };
  const { bot, tg } = makeBot([lead]);
  await bot.start({ polling: false });
  assert.equal(bot.link('tok_ABCdef12345'), 'https://t.me/a78_sales_bot?start=tok_ABCdef12345');
  await bot.handleUpdate(msg(5, '/start tok_ABCdef12345'));
  const doc = tg.calls.find((c) => c.method === 'sendDocument');
  assert.equal(doc.body.chat_id, '5');
  assert.match(doc.body.caption, /Оптима/);
  assert.ok(tg.calls.some((c) => c.method === 'sendMessage' && c.body.chat_id === 999 && /получил спецификацию/.test(c.body.text)));
});

test('бот: неизвестный код и /start без кода', async () => {
  const { bot, tg } = makeBot([]);
  await bot.handleUpdate(msg(5, '/start tok_unknown_123'));
  assert.match(tg.calls.at(-1).body.text, /Не нашёл расчёт/);
  await bot.handleUpdate(msg(5, '/start ../../etc'));
  assert.match(tg.calls.at(-1).body.text, /Не нашёл расчёт/);
  await bot.handleUpdate(msg(5, '/start'));
  assert.match(tg.calls.at(-1).body.text, /configurator/);
  assert.ok(!tg.calls.some((c) => c.method === 'sendDocument'));
});

test('бот: вопрос клиента → менеджеру, ответ менеджера (Reply) → клиенту', async () => {
  const { bot, tg } = makeBot([]);
  await bot.handleUpdate(msg(5, 'Сколько длится монтаж?'));
  const fwd = tg.calls.find((c) => c.body.chat_id === 999);
  assert.match(fwd.body.text, /Сколько длится монтаж/);
  const fwdId = 101; // первый ответ фейкового Telegram
  await bot.handleUpdate(msg(999, 'Около двух дней', { reply_to_message: { message_id: fwdId } }));
  const toClient = tg.calls.find((c) => c.body.chat_id === 5 && /Около двух дней/.test(c.body.text));
  assert.ok(toClient, 'ответ ушёл клиенту');
  await bot.handleUpdate(msg(999, 'просто разговор в чате менеджеров'));
  assert.ok(!tg.calls.some((c) => /просто разговор/.test(c.body.text)), 'обычные сообщения менеджеров не пересылаются');
  await bot.handleUpdate(msg(999, 'ответ', { reply_to_message: { message_id: 12345 } }));
  assert.match(tg.calls.at(-1).body.text, /Не нашёл, кому/);
});

test('бот: /chatid сообщает номер чата', async () => {
  const { bot, tg } = makeBot([]);
  await bot.handleUpdate(msg(-100500, '/chatid@a78_sales_bot'));
  assert.match(tg.calls.at(-1).body.text, /LANDING_TG_CHAT_ID=-100500/);
});

test('бот: HTML в сообщениях клиента экранируется', async () => {
  const { bot, tg } = makeBot([]);
  await bot.handleUpdate(msg(5, '<b>взлом</b>'));
  assert.match(tg.calls.find((c) => c.body.chat_id === 999).body.text, /&lt;b&gt;взлом&lt;\/b&gt;/);
});

// --- API ---
let dir, server, base;
before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'bot-test-'));
  const file = path.join(dir, 'configurator.json');
  await writeFile(file, JSON.stringify(catalog));
  const app = createApp({
    store: createLeadStore(dir),
    catalogStore: createCatalogStore(file),
    adminToken: 'adm',
    salesBot: { link: (t) => `https://t.me/a78_sales_bot?start=${t}` },
    buildSpecPdf: (lead, currency) => buildSpecPdf(lead, { site, currency }),
  });
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});

test('API: заявка из конфигуратора возвращает ссылку на бота, PDF доступен менеджеру', async () => {
  const res = await fetch(`${base}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'configurator', phone: '+375291112233', consent: true, currency: 'USD', config: { devices: { camera: 1 } } }),
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.match(data.telegramLink, /^https:\/\/t\.me\/a78_sales_bot\?start=[A-Za-z0-9_-]{16}$/);
  const leads = await (await fetch(`${base}/api/leads?token=adm`)).json();
  assert.equal(leads.leads[0].configurator.currency, 'USD');

  assert.equal((await fetch(`${base}/api/leads/${data.id}/spec.pdf`)).status, 401);
  const pdf = await fetch(`${base}/api/leads/${data.id}/spec.pdf?token=adm&currency=EUR`);
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
  assert.equal((await fetch(`${base}/api/leads/00000000-0000-0000-0000-000000000000/spec.pdf?token=adm`)).status, 404);
});

test('API: обычная заявка ссылку на бота не получает', async () => {
  const res = await fetch(`${base}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'callback', phone: '+375291112233', consent: true }),
  });
  assert.equal((await res.json()).telegramLink, undefined);
});
