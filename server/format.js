const TYPE_TITLES = {
  consultation: 'Консультация',
  install: 'Установка системы',
  callback: 'Обратный звонок',
  quiz: 'Расчёт стоимости (квиз)',
  configurator: 'Конфигуратор',
};
const CONTACT_TITLES = { call: 'звонок', telegram: 'Telegram', whatsapp: 'WhatsApp', viber: 'Viber' };

const money = (v) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function leadToTelegram(lead) {
  const lines = [
    `🏠 <b>Новая заявка: ${esc(TYPE_TITLES[lead.type] || lead.type)}</b>`,
    `📞 ${esc(lead.phone)}${lead.name ? ' — ' + esc(lead.name) : ''}`,
    `💬 Связь: ${esc(CONTACT_TITLES[lead.contact] || lead.contact)}`,
  ];
  if (lead.quiz) {
    const q = lead.quiz;
    if (q.objectType) lines.push(`🏡 Объект: ${esc(q.objectType)}${q.area ? `, ${q.area} м²` : ''}`);
    if (q.stage) lines.push(`🔧 Стадия: ${esc(q.stage)}`);
    if (q.features?.length) lines.push(`✅ Интересует: ${esc(q.features.join(', '))}`);
  }
  if (lead.package) lines.push(`📦 Пакет: ${esc(lead.package)}`);
  const q = lead.configurator?.quote;
  if (q) {
    const alt = Object.entries(q.totals || {}).filter(([c]) => c !== q.currency).map(([c, v]) => `${money(v)} ${c}`).join(' · ');
    lines.push(`💰 ${q.isFrom ? 'от ' : ''}${money(q.total)} ${esc(q.currency)}${alt ? ` (≈ ${alt})` : ''}`);
    for (const s of q.sections) {
      const items = s.id === 'system' ? '' : ': ' + s.lines.map((l) => (l.onRequest ? l.name : `${l.name}${l.qty > 1 ? ' ×' + l.qty : ''}`)).join(', ');
      lines.push(`• ${esc(s.name)} — ${s.lines.some((l) => l.onRequest) ? 'по запросу' : money(s.total)}${esc(items)}`);
    }
  }
  if (lead.comment) lines.push(`📝 ${esc(lead.comment)}`);
  if (lead.utm) lines.push(`📈 ${esc(Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(' '))}`);
  return lines.join('\n');
}

const CSV_COLUMNS = ['createdAt', 'type', 'name', 'phone', 'contact', 'package', 'total', 'objectType', 'area', 'stage', 'features',
  'comment', 'utm_source', 'utm_medium', 'utm_campaign', 'page', 'ip'];

function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // защита от формул при открытии в Excel
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function leadsToCsv(leads) {
  const rows = leads.map((l) => {
    const flat = {
      ...l,
      ...(l.quiz || {}),
      ...(l.utm || {}),
      phone: l.phone, // телефон без экранирования «'»: начинается с «+», но это не формула
      features: (l.quiz?.features || []).join(', '),
      total: l.configurator?.quote ? `${l.configurator.quote.isFrom ? 'от ' : ''}${l.configurator.quote.total}` : '',
    };
    return CSV_COLUMNS.map((c) => (c === 'phone' ? flat.phone ?? '' : csvCell(flat[c]))).join(';');
  });
  // BOM — чтобы Excel правильно открыл кириллицу; разделитель «;» — для русской локали.
  return '﻿' + [CSV_COLUMNS.join(';'), ...rows].join('\r\n');
}
