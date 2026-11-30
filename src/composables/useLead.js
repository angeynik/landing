import { analytics } from '../config.js';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const UTM_STORAGE = 'myhome_utm';

// Метки запоминаются при первом заходе, чтобы не потеряться при переходах по якорям.
export function captureUtm() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    for (const k of UTM_KEYS) if (params.get(k)) utm[k] = params.get(k);
    if (Object.keys(utm).length) sessionStorage.setItem(UTM_STORAGE, JSON.stringify(utm));
  } catch { /* хранилище недоступно — не страшно */ }
}

function readUtm() {
  try {
    return JSON.parse(sessionStorage.getItem(UTM_STORAGE) || 'null') || undefined;
  } catch {
    return undefined;
  }
}

const SENT_KEY = 'myhome_lead_sent';

function markLeadSent() {
  try { sessionStorage.setItem(SENT_KEY, '1'); } catch { /* нет хранилища */ }
}

export function wasLeadSent() {
  try { return sessionStorage.getItem(SENT_KEY) === '1'; } catch { return false; }
}

export function trackGoal(goal, params) {
  try {
    if (analytics.metrikaId && typeof window.ym === 'function') window.ym(analytics.metrikaId, 'reachGoal', goal, params);
    if (typeof window.gtag === 'function') window.gtag('event', goal, params);
  } catch { /* аналитика не должна ломать форму */ }
}

export async function sendLead(payload) {
  const body = {
    ...payload,
    utm: readUtm(),
    page: window.location.href,
    referrer: document.referrer || undefined,
  };
  let res;
  try {
    res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Нет связи с сервером. Проверьте интернет или позвоните нам');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    const err = new Error(data.error || 'Не удалось отправить заявку. Позвоните нам, пожалуйста');
    err.fields = data.errors || {};
    throw err;
  }
  trackGoal('lead', { type: payload.type });
  markLeadSent();
  return data;
}
