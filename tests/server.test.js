import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';
import { createLeadStore } from '../server/leadStore.js';
import { createRateLimiter } from '../server/rateLimit.js';
import { validateLead } from '../server/validate.js';
import { leadsToCsv, leadToTelegram } from '../server/format.js';

const good = { type: 'quiz', name: 'Анна', phone: '+375 (29) 123-45-67', contact: 'telegram', consent: true,
  quiz: { objectType: 'Частный дом', area: 150, features: ['Освещение', 'Видеонаблюдение'], stage: 'Черновой ремонт' },
  utm: { utm_source: 'google', evil: 'x' } };

let dir, server, base, notified;

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'landing-test-'));
  const dist = path.join(dir, 'dist');
  await mkdir(path.join(dist, 'assets'), { recursive: true });
  await writeFile(path.join(dist, 'index.html'), '<h1>landing</h1>');
  await writeFile(path.join(dist, 'assets', 'app.js'), 'console.log(1)');
  await writeFile(path.join(dir, 'secret.txt'), 'secret');
  notified = [];
  const app = createApp({
    store: createLeadStore(path.join(dir, 'data')),
    distDir: dist,
    adminToken: 'tok-123',
    notify: async (l) => { notified.push(l); },
    rateLimiter: createRateLimiter({ limit: 3 }),
  });
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});

const post = (body, headers = { 'Content-Type': 'application/json' }) =>
  fetch(`${base}/api/leads`, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('validateLead: нормализует и отбрасывает лишнее', () => {
  const r = validateLead(good);
  assert.equal(r.ok, true);
  assert.equal(r.lead.phone, '+375291234567');
  assert.deepEqual(r.lead.utm, { utm_source: 'google' });
  assert.equal(r.lead.quiz.area, 150);
});

test('validateLead: ошибки телефона и согласия', () => {
  const r = validateLead({ phone: '123' });
  assert.equal(r.ok, false);
  assert.ok(r.errors.phone);
  assert.ok(r.errors.consent);
  assert.equal(validateLead(null).ok, false);
  assert.equal(validateLead([]).ok, false);
});

test('validateLead: неизвестный тип и способ связи заменяются значениями по умолчанию', () => {
  const r = validateLead({ ...good, type: 'hack', contact: 'pigeon' });
  assert.equal(r.lead.type, 'consultation');
  assert.equal(r.lead.contact, 'call');
});

test('POST /api/leads сохраняет заявку и уведомляет', async () => {
  const res = await post(good);
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.ok(data.id);
  await new Promise((r) => setImmediate(r));
  assert.equal(notified.length, 1);
  assert.equal(notified[0].phone, '+375291234567');
});

test('validateLead: пакет сохраняется и обрезается', () => {
  assert.equal(validateLead({ ...good, package: 'Комфорт' }).lead.package, 'Комфорт');
  assert.equal(validateLead({ ...good, package: 'x'.repeat(100) }).lead.package.length, 40);
  assert.equal('package' in validateLead(good).lead, false);
  assert.ok(leadToTelegram({ type: 'install', phone: '+1', contact: 'call', package: 'Максимум' }).includes('📦 Пакет: Максимум'));
});

test('POST /api/leads: невалидные данные → 422', async () => {
  const res = await post({ phone: '1', consent: true });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).errors.phone);
});

test('POST /api/leads: битый JSON → 400, не JSON → 415', async () => {
  assert.equal((await post('{oops')).status, 400);
  assert.equal((await post('a=1', { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415);
});

test('POST /api/leads: бот в ловушке получает 200, но заявка не сохраняется', async () => {
  const res = await post({ ...good, website: 'http://spam' });
  assert.equal(res.status, 200);
  const list = await (await fetch(`${base}/api/leads`, { headers: { Authorization: 'Bearer tok-123' } })).json();
  assert.equal(list.count, 1);
});

test('POST /api/leads: ограничение частоты', async () => {
  assert.equal((await post(good)).status, 201);
  assert.equal((await post(good)).status, 201);
  assert.equal((await post(good)).status, 429);
});

test('GET /api/leads: без токена 401, с токеном — список и CSV', async () => {
  assert.equal((await fetch(`${base}/api/leads`)).status, 401);
  assert.equal((await fetch(`${base}/api/leads`, { headers: { Authorization: 'Bearer wrong' } })).status, 401);
  const json = await (await fetch(`${base}/api/leads`, { headers: { Authorization: 'Bearer tok-123' } })).json();
  assert.equal(json.count, 3);
  assert.equal(json.leads[0].quiz.objectType, 'Частный дом');
  const csv = await fetch(`${base}/api/leads?format=csv&token=tok-123`);
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  const text = await csv.text();
  assert.ok(text.includes('+375291234567'));
  assert.ok(text.includes('Освещение, Видеонаблюдение'));
});

test('статика: index, assets, SPA-фолбэк, защита от выхода из каталога', async () => {
  const idx = await fetch(`${base}/`);
  assert.equal(idx.status, 200);
  assert.equal(await idx.text(), '<h1>landing</h1>');
  const js = await fetch(`${base}/assets/app.js`);
  assert.match(js.headers.get('cache-control'), /immutable/);
  assert.equal((await fetch(`${base}/some/page`)).status, 200);
  assert.equal((await fetch(`${base}/missing.png`)).status, 404);
  const trav = await fetch(`${base}/..%2Fsecret.txt`);
  assert.notEqual(await trav.text(), 'secret');
});

test('format: Telegram экранирует HTML, CSV защищён от формул', () => {
  const msg = leadToTelegram({ type: 'consultation', phone: '+1', contact: 'call', comment: '<b>x</b>' });
  assert.ok(msg.includes('&lt;b&gt;x&lt;/b&gt;'));
  const csv = leadsToCsv([{ createdAt: 't', type: 'quiz', phone: '+375', name: '=HYPERLINK("x")' }]);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
});
