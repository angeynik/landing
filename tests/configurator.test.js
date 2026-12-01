import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  normalizeConfig, limitOf, violations, minimalPackage, effectivePackage, clampToPackage, setDeviceQty,
  activeFunctions, configFromQuiz, minPackageForFunction,
} from '../src/configurator/rules.js';
import { validateCatalog, createCatalogStore } from '../server/configurator/catalog.js';
import { computeQuote, publicQuote, publicCatalog, packageFromPrice } from '../server/configurator/quote.js';
import { createApp } from '../server/app.js';
import { createLeadStore } from '../server/leadStore.js';
import { leadToTelegram } from '../server/format.js';

const catalog = JSON.parse(readFileSync(new URL('../data/configurator.json', import.meta.url), 'utf8'));
const cfg = (c) => normalizeConfig(catalog, c);

test('каталог в репозитории проходит проверку', () => {
  assert.deepEqual(validateCatalog(catalog), []);
});

test('validateCatalog находит ошибки', () => {
  const bad = structuredClone(catalog);
  bad.devices[0].group = 'nope';
  delete bad.devices[1].setup;
  bad.functions[0].requires = ['ghost'];
  const errs = validateCatalog(bad).join('\n');
  assert.match(errs, /неизвестная группа nope/);
  assert.match(errs, /нет цены настройки/);
  assert.match(errs, /ghost/);
});

test('лимиты пакетов из задания', () => {
  assert.equal(limitOf(catalog, 'base', 'sensors'), 16);
  assert.equal(limitOf(catalog, 'optima', 'sensors'), 32);
  assert.equal(limitOf(catalog, 'maxi', 'switches'), 36);
  assert.equal(limitOf(catalog, 'base', 'cameras'), 0);
  assert.equal(limitOf(catalog, 'optima', 'locks'), 1);
  assert.equal(limitOf(catalog, 'maxi', 'locks'), 3);
  assert.equal(limitOf(catalog, 'optima', 'valves'), 2);
  assert.equal(limitOf(catalog, 'maxi', 'energy'), 2);
  assert.equal(limitOf(catalog, 'maxi', 'hmi'), 1);
  assert.equal(limitOf(catalog, 'maxi', 'curtains'), 0);
  assert.equal(limitOf(catalog, 'individual', 'curtains'), Infinity);
});

test('normalizeConfig отбрасывает мусор', () => {
  const c = cfg({ package: 'hack', devices: { camera: '3', ghost: 5, lock: -1, valve: 1e9 }, disabledFunctions: ['x', 'notify'], custom: [' Сауна ', 5, ''] });
  assert.equal(c.package, null);
  assert.deepEqual(c.devices, { camera: 3, valve: 999 });
  assert.deepEqual(c.disabledFunctions, ['notify']);
  assert.deepEqual(c.custom, ['Сауна']);
});

test('датчики разных видов считаются вместе: 17 датчиков не помещаются в Базовый', () => {
  const c = cfg({ package: 'base', devices: { sensor_door: 10, sensor_leak: 7 } });
  const v = violations(catalog, c, 'base');
  assert.equal(v.length, 1);
  assert.equal(v[0].groupId, 'sensors');
  assert.equal(minimalPackage(catalog, c), 'optima');
});

test('без выбранного пакета подбирается минимальный', () => {
  assert.equal(effectivePackage(catalog, cfg({ devices: { sensor_leak: 2 } })), 'base');
  assert.equal(effectivePackage(catalog, cfg({ devices: { camera: 1 } })), 'optima');
  assert.equal(effectivePackage(catalog, cfg({ devices: { hmi: 1 } })), 'maxi');
  assert.equal(effectivePackage(catalog, cfg({ devices: { curtains: 1 } })), 'individual');
  assert.equal(effectivePackage(catalog, cfg({ devices: { camera: 9 } })), 'individual');
  assert.equal(effectivePackage(catalog, cfg({ custom: ['Бассейн'] })), 'individual');
});

test('setDeviceQty: выход за лимит выбранного пакета предлагает переход', () => {
  const c = cfg({ package: 'base', devices: { sensor_door: 16 } });
  const r = setDeviceQty(catalog, c, 'sensor_motion', 1);
  assert.equal(r.upgradeTo, 'optima');
  assert.equal(r.config.package, 'optima');
  assert.equal(r.violation.groupId, 'sensors');
  const ok = setDeviceQty(catalog, c, 'sensor_door', 15);
  assert.equal(ok.upgradeTo, undefined);
  assert.equal(ok.config.devices.sensor_door, 15);
  assert.equal(setDeviceQty(catalog, c, 'sensor_door', 0).config.devices.sensor_door, undefined);
});

test('setDeviceQty: замок в Оптиме — 1, второй требует Макси', () => {
  const c = cfg({ package: 'optima', devices: { lock: 1 } });
  assert.equal(setDeviceQty(catalog, c, 'lock', 2).upgradeTo, 'maxi');
  assert.equal(setDeviceQty(catalog, c, 'lock', 4).upgradeTo, 'individual');
});

test('clampToPackage: переход вниз снижает количество и перечисляет потери', () => {
  const c = cfg({ package: 'maxi', devices: { sensor_door: 10, sensor_motion: 10, camera: 3, lock: 2, hmi: 1 } });
  const r = clampToPackage(catalog, c, 'base');
  assert.equal(r.config.package, 'base');
  const sensors = (r.config.devices.sensor_door || 0) + (r.config.devices.sensor_motion || 0);
  assert.equal(sensors, 16);
  assert.equal(r.config.devices.camera, undefined);
  assert.equal(r.config.devices.lock, undefined);
  assert.ok(r.changes.some((x) => x.deviceId === 'camera' && x.to === 0));
  assert.ok(r.lostFunctions.includes('Снимки камер в приложении и Telegram'));
  assert.ok(r.lostFunctions.includes('Управление через Telegram'));
  const same = clampToPackage(catalog, cfg({ package: 'maxi', devices: { sensor_door: 3 } }), 'optima');
  assert.deepEqual(same.changes, []);
});

test('функции: включены по пакету, требуют устройств, отключаются посетителем', () => {
  const ids = (c, p) => activeFunctions(catalog, c, p).map((f) => f.id);
  const c = cfg({ package: 'optima', devices: { sensor_door: 2 } });
  assert.ok(ids(c, 'optima').includes('tg_control'));
  assert.ok(!ids(c, 'optima').includes('camera_snapshots'), 'без камер снимков нет');
  assert.ok(ids({ ...c, devices: { camera: 1 } }, 'optima').includes('camera_snapshots'));
  assert.ok(!ids({ ...c, disabledFunctions: ['tg_control'] }, 'optima').includes('tg_control'));
  assert.ok(!ids(c, 'base').includes('tg_control'));
  assert.equal(minPackageForFunction(catalog, 'energy_analytics'), 'maxi');
});

test('расчёт: устройство = оборудование × n + настройка × n; уровень, функции', () => {
  const q = computeQuote(catalog, { package: 'base', devices: { sensor_leak: 3 } });
  const dev = catalog.devices.find((d) => d.id === 'sensor_leak');
  const line = q.sections.find((s) => s.id === 'security').lines[0];
  assert.equal(line.equipment, 3 * dev.price);
  assert.equal(line.setup, 3 * dev.setup);
  const level = catalog.levels['1'].reduce((s, i) => s + i.price, 0);
  assert.equal(q.sections[0].total, level);
  const fnSum = catalog.functions.filter((f) => f.packages.includes('base') && !f.requires).reduce((s, f) => s + f.price, 0);
  assert.equal(q.total, level + 3 * (dev.price + dev.setup) + fnSum);
  assert.ok(q.totals.USD > 0 && q.totals.RUB > 0);
  assert.equal(q.isFrom, false);
});

test('расчёт: «дешевле» предлагается, только если функции старшего пакета отключены', () => {
  const c = { package: 'optima', devices: { sensor_door: 2 } };
  assert.equal(computeQuote(catalog, c).cheaper, null);
  const q = computeQuote(catalog, { ...c, disabledFunctions: ['tg_control'] });
  assert.equal(q.cheaper.package, 'base');
  assert.ok(q.cheaper.saving > 0);
});

test('расчёт: подделка (не помещается в пакет) считается по минимальному подходящему', () => {
  const q = computeQuote(catalog, { package: 'base', devices: { camera: 4 } });
  assert.equal(q.package, 'optima');
  assert.equal(q.adjusted, true);
});

test('расчёт: индивидуальные пожелания — «по запросу», итог «от»', () => {
  const q = computeQuote(catalog, { package: 'individual', custom: ['Сауна'] });
  assert.equal(q.isFrom, true);
  assert.ok(q.sections.find((s) => s.id === 'custom').lines[0].onRequest);
});

test('публичные данные не содержат цен позиций', () => {
  const pc = JSON.stringify(publicCatalog(catalog));
  assert.ok(!pc.includes('"price"') && !pc.includes('"setup"'));
  assert.equal(publicCatalog(catalog).packages[0].fromPrice, packageFromPrice(catalog, 'base'));
  const pq = JSON.stringify(publicQuote(computeQuote(catalog, { devices: { camera: 2 } })));
  assert.ok(!pq.includes('"price"') && !pq.includes('"equipment"') && !pq.includes('"lines"'));
});

test('квиз → конфигурация по пресетам', () => {
  const c = configFromQuiz(catalog, ['Видеонаблюдение', 'Защита от протечек', 'Неизвестно']);
  assert.deepEqual(c.devices, { camera: 2, sensor_leak: 3, valve: 1 });
  assert.equal(c.package, null);
});

// --- HTTP ---
let dir, server, base, notified;

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'conf-test-'));
  const file = path.join(dir, 'configurator.json');
  await writeFile(file, JSON.stringify(catalog));
  notified = [];
  const app = createApp({
    store: createLeadStore(dir),
    catalogStore: createCatalogStore(file),
    adminToken: 't',
    notify: async (l) => { notified.push(l); },
  });
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});
const postJson = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('GET /api/configurator — каталог без цен', async () => {
  const data = await (await fetch(`${base}/api/configurator`)).json();
  assert.equal(data.ok, true);
  assert.equal(data.catalog.packages.length, 4);
  assert.ok(!JSON.stringify(data).includes('"setup"'));
});

test('POST /api/configurator/quote — суммы разделов', async () => {
  const data = await (await postJson('/api/configurator/quote', { config: { devices: { camera: 2 } } })).json();
  assert.equal(data.quote.package, 'optima');
  assert.equal(data.quote.auto, true);
  assert.ok(data.quote.sections.find((s) => s.id === 'video').total > 0);
});

test('заявка из конфигуратора: сервер сам пересчитывает и сохраняет расчёт', async () => {
  const res = await postJson('/api/leads', {
    type: 'configurator', phone: '+375291234567', consent: true,
    config: { package: 'optima', devices: { camera: 2 } }, total: 1,
  });
  assert.equal(res.status, 201);
  await new Promise((r) => setImmediate(r));
  const lead = notified.at(-1);
  assert.equal(lead.package, 'Оптима');
  assert.ok(lead.configurator.quote.total > 1);
  assert.ok(lead.configurator.quote.sections[0].lines.length, 'в заявке есть строки с ценами');
  const msg = leadToTelegram(lead);
  assert.match(msg, /Пакет: Оптима/);
  assert.match(msg, /Видеокамера ×2/);
});

test('заявка из конфигуратора без конфигурации → 422', async () => {
  const res = await postJson('/api/leads', { type: 'configurator', phone: '+375291234567', consent: true });
  assert.equal(res.status, 422);
});

test('каталог перечитывается при изменении файла, ошибочный файл не ломает работу', async () => {
  const file = path.join(dir, 'configurator.json');
  const logs = [];
  const store = createCatalogStore(file, (m) => logs.push(m));
  assert.equal((await store.get()).packages[0].name, 'Базовый');
  const changed = structuredClone(catalog);
  changed.packages[0].name = 'Базовый-2';
  await new Promise((r) => setTimeout(r, 20));
  await writeFile(file, JSON.stringify(changed));
  assert.equal((await store.get()).packages[0].name, 'Базовый-2');
  await new Promise((r) => setTimeout(r, 20));
  await writeFile(file, '{ битый json');
  assert.equal((await store.get()).packages[0].name, 'Базовый-2');
  assert.ok(logs.some((m) => m.includes('предыдущей версии')));
  await writeFile(file, await readFile(new URL('../data/configurator.json', import.meta.url)));
});
