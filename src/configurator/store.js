// Состояние конфигуратора: каталог (без цен), конфигурация посетителя, расчёт с сервера, окна подтверждения.
import { reactive, computed, watch } from 'vue';
import {
  emptyConfig, normalizeConfig, effectivePackage, getPackage, getDevice, getGroup, limitOf, groupCounts,
  setDeviceQty, clampToPackage, minPackageForFunction, functionInPackage, configFromQuiz, sortedPackages,
} from './rules.js';
import { trackGoal } from '../composables/useLead.js';

const STORAGE = 'myhome_configurator';
const QUIZ_STORAGE = 'myhome_quiz';

export const state = reactive({
  catalog: null,
  loadError: '',
  config: emptyConfig(),
  step: 0,
  quote: null,
  quoting: false,
  quoteError: '',
  currency: 'BYN',
  dialog: null, // { title, text, items, confirmLabel, preview: { from, to } | null, onConfirm }
  sent: null, // { at, telegramLink } — заявка отправлена; ссылка на бота со спецификацией
});

export const steps = computed(() => {
  if (!state.catalog) return [];
  return [
    { id: 'package', title: 'Пакет', icon: 'layers' },
    ...state.catalog.steps.map((s) => ({ ...s, kind: 'devices' })),
    { id: 'functions', title: 'Функции', icon: 'flow' },
    { id: 'spec', title: 'Спецификация', icon: 'clipboard' },
    { id: 'contact', title: 'Получить расчёт', icon: 'send' },
  ];
});

export const currentPackage = computed(() => (state.catalog ? getPackage(state.catalog, effectivePackage(state.catalog, state.config)) : null));

export const counts = computed(() => (state.catalog ? groupCounts(state.catalog, state.config) : {}));

export function limit(groupId) {
  return limitOf(state.catalog, currentPackage.value.id, groupId);
}

/** Самый младший пакет, где устройство вообще доступно (для подписи «доступно в …»). */
export function minPackageForGroup(groupId) {
  return sortedPackages(state.catalog).find((p) => limitOf(state.catalog, p.id, groupId) > 0) || null;
}

// ---------- сохранение ----------
function save() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ config: state.config, step: state.step, currency: state.currency, sent: state.sent }));
  } catch { /* хранилище недоступно */ }
}

function restore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE) || 'null');
    if (!raw) return false;
    state.config = normalizeConfig(state.catalog, raw.config);
    state.step = Number.isInteger(raw.step) ? Math.min(Math.max(raw.step, 0), steps.value.length - 1) : 0;
    if (typeof raw.currency === 'string') state.currency = raw.currency;
    if (raw.sent && typeof raw.sent === 'object') state.sent = raw.sent;
    return true;
  } catch {
    return false;
  }
}

function readQuizFeatures() {
  try {
    return JSON.parse(localStorage.getItem(QUIZ_STORAGE) || 'null')?.answers?.features || [];
  } catch {
    return [];
  }
}

// ---------- расчёт ----------
let quoteTimer;
let quoteCtrl;

export async function fetchQuote(config) {
  const res = await fetch('/api/configurator/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ config }),
    signal: config === state.config ? quoteCtrl?.signal : undefined,
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || 'Ошибка расчёта');
  return data.quote;
}

function scheduleQuote() {
  clearTimeout(quoteTimer);
  state.quoting = true;
  quoteTimer = setTimeout(async () => {
    quoteCtrl?.abort();
    quoteCtrl = new AbortController();
    const ctrl = quoteCtrl;
    try {
      const q = await fetchQuote(state.config);
      if (ctrl === quoteCtrl) {
        state.quote = q;
        state.quoteError = '';
        state.quoting = false;
      }
    } catch (e) {
      if (e.name !== 'AbortError' && ctrl === quoteCtrl) {
        state.quoteError = 'Не удалось пересчитать. Проверьте интернет';
        state.quoting = false;
      }
    }
  }, 150);
}

// ---------- загрузка ----------
export async function init() {
  try {
    const res = await fetch('/api/configurator');
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error);
    state.catalog = data.catalog;
  } catch {
    state.loadError = 'Не удалось загрузить конфигуратор. Обновите страницу или позвоните нам.';
    return;
  }

  restore();
  const params = new URLSearchParams(window.location.search);
  if (params.get('from') === 'quiz' && !Object.keys(state.config.devices).length) {
    const fromQuiz = configFromQuiz(state.catalog, readQuizFeatures());
    if (Object.keys(fromQuiz.devices).length) {
      state.config = fromQuiz;
      state.step = 0;
    }
  }
  const pkg = params.get('package');
  if (pkg && getPackage(state.catalog, pkg)) {
    state.step = 0;
    choosePackage(pkg);
  }
  if (params.toString()) history.replaceState(null, '', window.location.pathname);

  watch(() => state.config, () => { scheduleQuote(); save(); }, { deep: true, immediate: true });
  watch(() => [state.step, state.currency, state.sent], save);
  // Конфигурацию изменили после отправки — старая спецификация уже не про неё.
  watch(() => state.config, () => { state.sent = null; }, { deep: true });
  trackGoal('configurator_open');
}

// ---------- окна подтверждения ----------
function ask(dialog, nextConfig) {
  state.dialog = { ...dialog, preview: null };
  const opened = state.dialog;
  if (nextConfig) {
    fetchQuote(nextConfig)
      .then((q) => {
        if (state.dialog === opened) opened.preview = { from: state.quote?.total, to: q.total, isFrom: q.isFrom };
      })
      .catch(() => {});
  }
}

export function closeDialog() {
  state.dialog = null;
}

export function confirmDialog() {
  const d = state.dialog;
  state.dialog = null;
  d?.onConfirm?.();
}

function pkgName(id) {
  return getPackage(state.catalog, id)?.name || id;
}

// ---------- действия ----------
export function changeQty(deviceId, qty) {
  const cat = state.catalog;
  const r = setDeviceQty(cat, state.config, deviceId, qty);
  if (!r.upgradeTo) {
    state.config = r.config;
    return;
  }
  const from = state.config.package;
  const v = r.violation;
  const group = getGroup(cat, v.groupId);
  const lim = limitOf(cat, from, v.groupId);
  ask(
    {
      title: `Нужен пакет «${pkgName(r.upgradeTo)}»`,
      text: lim
        ? `В пакете «${pkgName(from)}» можно подключить не больше ${lim} шт. в группе «${group.name}». Чтобы добавить больше, перейдите на пакет «${pkgName(r.upgradeTo)}» — расчёт продолжится в нём.`
        : `Устройства группы «${group.name}» в пакете «${pkgName(from)}» не предусмотрены. Они доступны в пакете «${pkgName(r.upgradeTo)}».`,
      confirmLabel: `Перейти на «${pkgName(r.upgradeTo)}»`,
      onConfirm: () => {
        state.config = r.config;
        trackGoal('configurator_upgrade', { to: r.upgradeTo });
      },
    },
    r.config,
  );
}

export function choosePackage(pkgId) {
  const cat = state.catalog;
  if (pkgId === null) {
    state.config = { ...state.config, package: null };
    return;
  }
  const r = clampToPackage(cat, state.config, pkgId);
  const nothingLost = !r.changes.length && !r.lostFunctions.length && !r.customRemoved;
  if (nothingLost) {
    state.config = r.config;
    return;
  }
  const items = [
    ...r.changes.map((c) => (c.to ? `${c.name}: ${c.from} → ${c.to} шт.` : `${c.name}: будет убрано (${c.from} шт.)`)),
    ...r.lostFunctions.map((f) => `Функция «${f}» отключится`),
    ...(r.customRemoved ? [`Индивидуальные пожелания (${r.customRemoved}) будут убраны`] : []),
  ];
  ask(
    {
      title: `Перейти на пакет «${pkgName(pkgId)}»?`,
      text: `Часть конфигурации не помещается в пакет «${pkgName(pkgId)}». После перехода изменится:`,
      items,
      confirmLabel: 'Перейти и уменьшить',
      onConfirm: () => { state.config = r.config; },
    },
    r.config,
  );
}

export function toggleFunction(fnId) {
  const cat = state.catalog;
  const fn = cat.functions.find((f) => f.id === fnId);
  const pkg = currentPackage.value;
  if (functionInPackage(fn, pkg.id)) {
    const disabled = state.config.disabledFunctions.includes(fnId)
      ? state.config.disabledFunctions.filter((id) => id !== fnId)
      : [...state.config.disabledFunctions, fnId];
    state.config = { ...state.config, disabledFunctions: disabled };
    return;
  }
  const target = minPackageForFunction(cat, fnId);
  const next = {
    ...state.config,
    package: target,
    disabledFunctions: state.config.disabledFunctions.filter((id) => id !== fnId),
  };
  ask(
    {
      title: `Функция доступна в пакете «${pkgName(target)}»`,
      text: `«${fn.name}» не входит в пакет «${pkg.name}». Перейти на пакет «${pkgName(target)}»? Все выбранные устройства сохранятся.`,
      confirmLabel: `Перейти на «${pkgName(target)}»`,
      onConfirm: () => { state.config = next; },
    },
    next,
  );
}

export function addCustom(text) {
  const t = text.trim();
  if (!t) return;
  const next = { ...state.config, custom: [...state.config.custom, t] };
  if (currentPackage.value.unlimited) {
    state.config = next;
    return;
  }
  const target = sortedPackages(state.catalog).find((p) => p.unlimited).id;
  next.package = target;
  ask(
    {
      title: `Свои пожелания — в пакете «${pkgName(target)}»`,
      text: `Индивидуальные устройства и функции инженер рассчитывает отдельно, это возможно в пакете «${pkgName(target)}». Перейти? Всё выбранное сохранится.`,
      confirmLabel: `Перейти на «${pkgName(target)}»`,
      onConfirm: () => { state.config = next; },
    },
    next,
  );
}

export function removeCustom(i) {
  state.config = { ...state.config, custom: state.config.custom.filter((_, k) => k !== i) };
}

export function resetConfig() {
  state.config = emptyConfig();
  state.step = 0;
}

export function goStep(i) {
  state.step = Math.max(0, Math.min(i, steps.value.length - 1));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export { getDevice };
