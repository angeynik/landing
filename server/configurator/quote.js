import {
  normalizeConfig, effectivePackage, violations, minimalPackage, activeFunctions, getPackage, sortedPackages,
} from '../../src/configurator/rules.js';
import { round2, convert, CURRENCIES } from '../../src/configurator/money.js';

export function levelPrice(catalog, level) {
  return round2((catalog.levels[level] || []).reduce((s, i) => s + i.price, 0));
}

/** Цена «от» для пакета: уровень системы + функции пакета, которым не нужны устройства. */
export function packageFromPrice(catalog, pkgId) {
  const pkg = getPackage(catalog, pkgId);
  const fns = catalog.functions.filter((f) => f.packages.includes(pkgId) && !f.requires?.length);
  return round2(levelPrice(catalog, pkg.level) + fns.reduce((s, f) => s + f.price, 0));
}

/**
 * Полный расчёт (с ценами по строкам) — только для сервера, заявки и спецификации.
 * Если конфигурация не помещается в выбранный пакет (подделка или устаревшие данные),
 * расчёт идёт по минимальному подходящему пакету и adjusted = true.
 */
export function computeQuote(catalog, rawConfig, { withCheaper = true } = {}) {
  const config = normalizeConfig(catalog, rawConfig);
  let pkgId = effectivePackage(catalog, config);
  let adjusted = false;
  if (violations(catalog, config, pkgId).length) {
    pkgId = minimalPackage(catalog, config);
    adjusted = true;
  }
  const pkg = getPackage(catalog, pkgId);
  const sections = [];

  sections.push({
    id: 'system',
    name: `Уровень системы: ${pkg.name}`,
    lines: (catalog.levels[pkg.level] || []).map((i) => ({ name: i.name, qty: 1, price: i.price, total: i.price })),
  });

  for (const step of catalog.steps) {
    const lines = catalog.devices
      .filter((d) => d.step === step.id && config.devices[d.id])
      .map((d) => {
        const qty = config.devices[d.id];
        const equipment = round2(qty * d.price);
        const setup = round2(qty * d.setup);
        return { id: d.id, name: d.name, qty, price: d.price, setupPrice: d.setup, equipment, setup, total: round2(equipment + setup) };
      });
    if (lines.length) sections.push({ id: step.id, name: step.title, lines });
  }

  const fns = activeFunctions(catalog, config, pkgId);
  if (fns.length) {
    sections.push({ id: 'functions', name: 'Функции', lines: fns.map((f) => ({ id: f.id, name: f.name, qty: 1, price: f.price, total: f.price })) });
  }
  if (config.custom.length && pkg.unlimited) {
    sections.push({ id: 'custom', name: 'Индивидуальные пожелания', lines: config.custom.map((text) => ({ name: text, onRequest: true, total: 0 })) });
  }

  for (const s of sections) s.total = round2(s.lines.reduce((sum, l) => sum + l.total, 0));
  const total = round2(sections.reduce((s, x) => s + x.total, 0));
  const totals = {};
  for (const cur of CURRENCIES) {
    const v = convert(total, cur, catalog.currency);
    if (v != null) totals[cur] = v;
  }

  let cheaper = null;
  if (withCheaper && config.package && !adjusted) {
    const want = fns.map((f) => f.id);
    const min = minimalPackage(catalog, config, want);
    if (getPackage(catalog, min).level < pkg.level) {
      const alt = computeQuote(catalog, { ...config, package: min }, { withCheaper: false });
      if (alt.total < total) cheaper = { package: min, name: getPackage(catalog, min).name, total: alt.total, saving: round2(total - alt.total) };
    }
  }

  return {
    config: { ...config, package: config.package && !adjusted ? config.package : config.package ? pkgId : null },
    package: pkgId,
    packageName: pkg.name,
    level: pkg.level,
    auto: !config.package,
    adjusted,
    sections,
    total,
    totals,
    isFrom: sections.some((s) => s.id === 'custom'),
    cheaper,
    currency: catalog.currency.base,
    rates: { ...catalog.currency.rates },
    ratesDate: catalog.currency.ratesDate,
  };
}

/** Расчёт для браузера: суммы разделов и итог, без цен по строкам. */
export function publicQuote(q) {
  return {
    ...q,
    sections: q.sections.map((s) => ({
      id: s.id,
      name: s.name,
      total: s.total,
      items: s.id === 'system' ? [] : s.lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, onRequest: !!l.onRequest })),
    })),
  };
}

/** Каталог для браузера: без цен позиций, но с суммами уровней и ценами «от» по пакетам. */
export function publicCatalog(catalog) {
  return {
    version: catalog.version,
    currency: { base: catalog.currency.base, rates: catalog.currency.rates, ratesDate: catalog.currency.ratesDate },
    packages: sortedPackages(catalog).map((p) => ({
      id: p.id, name: p.name, level: p.level, tagline: p.tagline, forWhom: p.forWhom,
      highlights: p.highlights || [], popular: !!p.popular, unlimited: !!p.unlimited,
      levelPrice: levelPrice(catalog, p.level), fromPrice: packageFromPrice(catalog, p.id),
    })),
    groups: catalog.groups.map((g) => ({ id: g.id, name: g.name, limits: g.limits || {} })),
    steps: catalog.steps,
    devices: catalog.devices.map((d) => ({ id: d.id, group: d.group, step: d.step, icon: d.icon, name: d.name, benefit: d.benefit })),
    functions: catalog.functions.map((f) => ({ id: f.id, name: f.name, description: f.description, packages: f.packages, requires: f.requires || [] })),
    quizPresets: catalog.quizPresets || {},
  };
}
