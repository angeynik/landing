// Проверка каталога конфигуратора: структура, условные цены, цены «от» и пример расчёта по пакетам.
// node scripts/checkCatalog.js [путь к файлу]
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { validateCatalog, countTodo } from '../server/configurator/catalog.js';
import { computeQuote, packageFromPrice, levelPrice } from '../server/configurator/quote.js';
import { sortedPackages, limitOf } from '../src/configurator/rules.js';

const file = path.resolve(process.argv[2] || 'data/configurator.json');
const catalog = JSON.parse(await readFile(file, 'utf8'));
const errors = validateCatalog(catalog);
if (errors.length) {
  console.error(`✖ ${file}\n  - ${errors.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✔ ${file}: структура в порядке`);

const todo = countTodo(catalog);
if (todo) {
  console.log(`\n⚠ Условных цен (todo: true): ${todo}`);
  if (catalog.currency.todo) console.log('  - курсы валют');
  for (const [lvl, items] of Object.entries(catalog.levels)) for (const i of items) if (i.todo) console.log(`  - уровень ${lvl}: ${i.name}`);
  for (const d of catalog.devices) if (d.todo) console.log(`  - устройство: ${d.name}`);
  for (const f of catalog.functions) if (f.todo) console.log(`  - функция: ${f.name}`);
}

const fmt = (v) => new Intl.NumberFormat('ru-RU').format(v);
console.log(`\nПакеты (${catalog.currency.base}):`);
for (const p of sortedPackages(catalog)) {
  console.log(`  ${p.name.padEnd(16)} уровень ${p.level}: ${fmt(levelPrice(catalog, p.level)).padStart(8)}   цена «от»: ${fmt(packageFromPrice(catalog, p.id))}`);
}

console.log('\nПример: каждое устройство по максимуму пакета:');
for (const p of sortedPackages(catalog).filter((x) => !x.unlimited)) {
  const devices = {};
  for (const g of catalog.groups) {
    const lim = limitOf(catalog, p.id, g.id);
    const first = catalog.devices.find((d) => d.group === g.id);
    if (lim && first) devices[first.id] = lim;
  }
  const q = computeQuote(catalog, { package: p.id, devices });
  console.log(`  ${p.name.padEnd(16)} ${fmt(q.total).padStart(10)} ${q.currency}   (${q.sections.map((s) => `${s.name}: ${fmt(s.total)}`).join('; ')})`);
}
