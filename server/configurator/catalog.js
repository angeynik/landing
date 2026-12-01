import { readFile, stat } from 'node:fs/promises';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Проверка структуры каталога. Возвращает список ошибок (пустой — всё в порядке). */
export function validateCatalog(c) {
  const errors = [];
  const err = (m) => errors.push(m);
  if (!c || typeof c !== 'object') return ['каталог не является объектом'];

  if (!c.currency?.base) err('currency.base не задана');
  for (const [k, v] of Object.entries(c.currency?.rates || {})) if (!(isNum(v) && v > 0)) err(`курс ${k} должен быть > 0`);

  const pkgIds = new Set();
  if (!Array.isArray(c.packages) || !c.packages.length) err('нет packages');
  for (const p of c.packages || []) {
    if (!p.id || pkgIds.has(p.id)) err(`пакет: пустой или повторяющийся id «${p.id}»`);
    pkgIds.add(p.id);
    if (!p.name) err(`пакет ${p.id}: нет name`);
    if (!Number.isInteger(p.level)) err(`пакет ${p.id}: level должен быть целым`);
    else if (!Array.isArray(c.levels?.[p.level]) || !c.levels[p.level].length) err(`пакет ${p.id}: нет состава уровня ${p.level} в levels`);
  }
  if (!(c.packages || []).some((p) => p.unlimited)) err('нужен хотя бы один пакет с unlimited: true (Индивидуальный)');
  for (const [lvl, items] of Object.entries(c.levels || {})) {
    for (const it of items) if (!it.name || !isNum(it.price)) err(`уровень ${lvl}: у «${it.name}» нет name или цены`);
  }

  const groupIds = new Set();
  for (const g of c.groups || []) {
    if (!g.id || groupIds.has(g.id)) err(`группа: пустой или повторяющийся id «${g.id}»`);
    groupIds.add(g.id);
    for (const [pid, lim] of Object.entries(g.limits || {})) {
      if (!pkgIds.has(pid)) err(`группа ${g.id}: лимит для неизвестного пакета ${pid}`);
      if (!(Number.isInteger(lim) && lim >= 0)) err(`группа ${g.id}: лимит ${pid} должен быть целым ≥ 0`);
    }
  }
  const stepIds = new Set((c.steps || []).map((s) => s.id));
  const devIds = new Set();
  for (const d of c.devices || []) {
    if (!d.id || devIds.has(d.id)) err(`устройство: пустой или повторяющийся id «${d.id}»`);
    devIds.add(d.id);
    if (!groupIds.has(d.group)) err(`устройство ${d.id}: неизвестная группа ${d.group}`);
    if (!stepIds.has(d.step)) err(`устройство ${d.id}: неизвестный шаг ${d.step}`);
    if (!isNum(d.price)) err(`устройство ${d.id}: нет цены оборудования (price)`);
    if (!isNum(d.setup)) err(`устройство ${d.id}: нет цены настройки (setup)`);
  }
  const fnIds = new Set();
  for (const f of c.functions || []) {
    if (!f.id || fnIds.has(f.id)) err(`функция: пустой или повторяющийся id «${f.id}»`);
    fnIds.add(f.id);
    if (!Array.isArray(f.packages) || !f.packages.length) err(`функция ${f.id}: нет packages`);
    for (const p of f.packages || []) if (!pkgIds.has(p)) err(`функция ${f.id}: неизвестный пакет ${p}`);
    for (const r of f.requires || []) if (!groupIds.has(r) && !devIds.has(r)) err(`функция ${f.id}: requires «${r}» — нет такой группы или устройства`);
    if (!isNum(f.price)) err(`функция ${f.id}: нет цены`);
  }
  for (const [feature, preset] of Object.entries(c.quizPresets || {})) {
    for (const id of Object.keys(preset)) if (!devIds.has(id)) err(`quizPresets «${feature}»: нет устройства ${id}`);
  }
  return errors;
}

/** Сколько позиций с пометкой todo (условная цена). */
export function countTodo(c) {
  let n = c.currency?.todo ? 1 : 0;
  for (const items of Object.values(c.levels || {})) n += items.filter((i) => i.todo).length;
  n += (c.devices || []).filter((d) => d.todo).length;
  n += (c.functions || []).filter((f) => f.todo).length;
  return n;
}

/**
 * Каталог из файла с автоматической перечиткой при изменении (по времени изменения файла).
 * Если новый файл с ошибкой — продолжаем работать на последнем корректном и пишем ошибку в лог.
 */
export function createCatalogStore(file, log = () => {}) {
  let current = null;
  let mtime = 0;
  let loading = null;

  async function reload() {
    const s = await stat(file);
    if (current && s.mtimeMs === mtime) return current;
    const text = await readFile(file, 'utf8');
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(`каталог ${file}: ошибка JSON — ${e.message}`);
    }
    const errors = validateCatalog(data);
    if (errors.length) throw new Error(`каталог ${file}: ${errors.join('; ')}`);
    const firstLoad = !current;
    current = data;
    mtime = s.mtimeMs;
    const todo = countTodo(data);
    log(`каталог конфигуратора ${firstLoad ? 'загружен' : 'обновлён'}${todo ? ` — условных цен: ${todo} (заполнить, npm run check-catalog)` : ''}`);
    return current;
  }

  return {
    file,
    async get() {
      loading ??= reload().finally(() => { loading = null; });
      try {
        return await loading;
      } catch (e) {
        if (current) {
          log(`${e.message} — работаю на предыдущей версии`);
          mtime = 0; // повторим попытку при следующем запросе
          return current;
        }
        throw e;
      }
    },
  };
}
