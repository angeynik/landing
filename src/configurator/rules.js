// Правила конфигуратора: лимиты пакетов, функции, переходы между пакетами.
// Общий модуль для браузера и сервера. Цен здесь нет — их знает только сервер (server/configurator/quote.js).
//
// Конфигурация посетителя:
// { package: 'optima' | null,      // null — пакет не выбран, подбирается автоматически
//   devices: { lock: 1, ... },      // количество устройств
//   disabledFunctions: ['tg_control'], // функции пакета, которые посетитель отключил
//   custom: ['Сауна: контроль температуры'] } // свои пожелания (только в пакете без ограничений)

export const MAX_QTY = 999;
export const MAX_CUSTOM = 20;
export const MAX_CUSTOM_LEN = 200;

export function sortedPackages(catalog) {
  return [...catalog.packages].sort((a, b) => a.level - b.level);
}

export function getPackage(catalog, id) {
  return catalog.packages.find((p) => p.id === id) || null;
}

export function getDevice(catalog, id) {
  return catalog.devices.find((d) => d.id === id) || null;
}

export function getGroup(catalog, id) {
  return catalog.groups.find((g) => g.id === id) || null;
}

/** Лимит группы устройств в пакете. Пакет без ограничений — Infinity; лимит не задан — 0 (недоступно). */
export function limitOf(catalog, pkgId, groupId) {
  const pkg = getPackage(catalog, pkgId);
  if (!pkg) return 0;
  if (pkg.unlimited) return Infinity;
  const v = getGroup(catalog, groupId)?.limits?.[pkgId];
  return Number.isFinite(v) ? v : 0;
}

export function groupCounts(catalog, config) {
  const counts = {};
  for (const g of catalog.groups) counts[g.id] = 0;
  for (const d of catalog.devices) counts[d.group] += config.devices[d.id] || 0;
  return counts;
}

export function emptyConfig() {
  return { package: null, devices: {}, disabledFunctions: [], custom: [] };
}

/** Приводит произвольные данные (из браузера, localStorage, запроса) к корректной конфигурации. */
export function normalizeConfig(catalog, raw) {
  const cfg = emptyConfig();
  if (!raw || typeof raw !== 'object') return cfg;
  if (typeof raw.package === 'string' && getPackage(catalog, raw.package)) cfg.package = raw.package;
  if (raw.devices && typeof raw.devices === 'object') {
    for (const d of catalog.devices) {
      const n = Math.floor(Number(raw.devices[d.id]));
      if (Number.isFinite(n) && n > 0) cfg.devices[d.id] = Math.min(n, MAX_QTY);
    }
  }
  if (Array.isArray(raw.disabledFunctions)) {
    const known = new Set(catalog.functions.map((f) => f.id));
    cfg.disabledFunctions = [...new Set(raw.disabledFunctions.filter((id) => known.has(id)))];
  }
  if (Array.isArray(raw.custom)) {
    cfg.custom = raw.custom
      .filter((s) => typeof s === 'string')
      .map((s) => s.trim().slice(0, MAX_CUSTOM_LEN))
      .filter(Boolean)
      .slice(0, MAX_CUSTOM);
  }
  return cfg;
}

export function functionInPackage(fn, pkgId) {
  return fn.packages.includes(pkgId);
}

/** Есть ли устройства, без которых функция бессмысленна (requires — id групп или устройств, достаточно любого). */
export function requirementsMet(catalog, config, fn) {
  if (!fn.requires?.length) return true;
  const counts = groupCounts(catalog, config);
  return fn.requires.some((r) => (counts[r] || 0) > 0 || (config.devices[r] || 0) > 0);
}

/** Функции, которые реально войдут в систему: есть в пакете, хватает устройств, не отключены. */
export function activeFunctions(catalog, config, pkgId) {
  return catalog.functions.filter(
    (f) => functionInPackage(f, pkgId) && requirementsMet(catalog, config, f) && !config.disabledFunctions.includes(f.id),
  );
}

/** Самый «младший» пакет, в котором есть функция. */
export function minPackageForFunction(catalog, fnId) {
  const fn = catalog.functions.find((f) => f.id === fnId);
  if (!fn) return null;
  return sortedPackages(catalog).find((p) => functionInPackage(fn, p.id))?.id || null;
}

/**
 * Что в конфигурации не помещается в пакет.
 * wantFunctions — id функций, которые должны быть доступны (для подбора пакета «дешевле»).
 */
export function violations(catalog, config, pkgId, wantFunctions = []) {
  const pkg = getPackage(catalog, pkgId);
  const out = [];
  const counts = groupCounts(catalog, config);
  for (const g of catalog.groups) {
    const limit = limitOf(catalog, pkgId, g.id);
    if (counts[g.id] > limit) out.push({ kind: 'group', groupId: g.id, name: g.name, count: counts[g.id], limit });
  }
  if (config.custom.length && !pkg?.unlimited) out.push({ kind: 'custom', count: config.custom.length });
  for (const id of wantFunctions) {
    const fn = catalog.functions.find((f) => f.id === id);
    if (fn && !functionInPackage(fn, pkgId)) out.push({ kind: 'function', functionId: id, name: fn.name });
  }
  return out;
}

export function fits(catalog, config, pkgId, wantFunctions = []) {
  return violations(catalog, config, pkgId, wantFunctions).length === 0;
}

/** Минимальный пакет, в который помещается конфигурация. Пакет без ограничений помещает всё. */
export function minimalPackage(catalog, config, wantFunctions = []) {
  for (const p of sortedPackages(catalog)) if (fits(catalog, config, p.id, wantFunctions)) return p.id;
  return sortedPackages(catalog).at(-1).id;
}

/** Пакет, по которому идёт расчёт: выбранный или подобранный автоматически. */
export function effectivePackage(catalog, config) {
  return config.package || minimalPackage(catalog, config);
}

/**
 * Подгоняет конфигурацию под пакет (переход в меньший пакет).
 * Лишние устройства группы снимаются с конца списка каталога.
 * Возвращает новую конфигурацию и список изменений для окна подтверждения.
 */
export function clampToPackage(catalog, config, pkgId) {
  const next = { ...config, package: pkgId, devices: { ...config.devices }, custom: [...config.custom] };
  const changes = [];
  for (const g of catalog.groups) {
    const limit = limitOf(catalog, pkgId, g.id);
    const devs = catalog.devices.filter((d) => d.group === g.id);
    let total = devs.reduce((s, d) => s + (next.devices[d.id] || 0), 0);
    for (let i = devs.length - 1; i >= 0 && total > limit; i--) {
      const d = devs[i];
      const have = next.devices[d.id] || 0;
      if (!have) continue;
      const cut = Math.min(have, total - limit);
      const left = have - cut;
      if (left) next.devices[d.id] = left;
      else delete next.devices[d.id];
      total -= cut;
      changes.push({ deviceId: d.id, name: d.name, from: have, to: left });
    }
  }
  const pkg = getPackage(catalog, pkgId);
  const customRemoved = pkg?.unlimited ? 0 : next.custom.length;
  if (customRemoved) next.custom = [];

  const before = effectivePackage(catalog, config);
  const was = new Set(activeFunctions(catalog, config, before).map((f) => f.id));
  const now = new Set(activeFunctions(catalog, next, pkgId).map((f) => f.id));
  const lostFunctions = catalog.functions.filter((f) => was.has(f.id) && !now.has(f.id)).map((f) => f.name);

  return { config: next, changes, lostFunctions, customRemoved };
}

/**
 * Изменение количества устройства.
 * Возвращает { config } если всё помещается, или { config, upgradeTo, violation } —
 * тогда нужно спросить посетителя о переходе в пакет upgradeTo.
 */
export function setDeviceQty(catalog, config, deviceId, qty) {
  const n = Math.max(0, Math.min(MAX_QTY, Math.floor(Number(qty)) || 0));
  const next = { ...config, devices: { ...config.devices } };
  if (n) next.devices[deviceId] = n;
  else delete next.devices[deviceId];
  if (!config.package) return { config: next };
  const v = violations(catalog, next, config.package);
  if (!v.length) return { config: next };
  const want = activeFunctions(catalog, config, config.package).map((f) => f.id);
  const upgradeTo = minimalPackage(catalog, next, want);
  return { config: { ...next, package: upgradeTo }, upgradeTo, violation: v[0] };
}

/** Устройства по ответам квиза (пресеты из каталога). */
export function configFromQuiz(catalog, features = []) {
  const cfg = emptyConfig();
  for (const f of features) {
    const preset = catalog.quizPresets?.[f];
    if (!preset) continue;
    for (const [id, n] of Object.entries(preset)) {
      if (getDevice(catalog, id)) cfg.devices[id] = (cfg.devices[id] || 0) + n;
    }
  }
  return normalizeConfig(catalog, cfg);
}
