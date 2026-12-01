import PDFDocument from 'pdfkit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FONTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonts');
const C = { text: '#111827', muted: '#5b6475', line: '#e3e6ec', band: '#f4f6f9', accent: '#d9700a' };
const PAGE = { margin: 40, width: 595.28, height: 841.89 };
const COLS = [
  { key: 'n', title: '№', w: 24, align: 'left' },
  { key: 'name', title: 'Наименование', w: 205, align: 'left' },
  { key: 'qty', title: 'Кол-во', w: 42, align: 'right' },
  { key: 'price', title: 'Оборуд., ед.', w: 80, align: 'right' },
  { key: 'setup', title: 'Настройка, ед.', w: 82, align: 'right' },
  { key: 'total', title: 'Сумма', w: 82, align: 'right' },
];

const round2 = (x) => Math.round(x * 100) / 100;

export function money(v, cur) {
  const s = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  return `${s.replace(/ /g, ' ')} ${cur}`;
}

/**
 * Пересчёт строк расчёта в выбранную валюту.
 * Цены за единицу переводятся по курсу и округляются, суммы строк и разделов считаются из них.
 */
export function specRows(quote, currency) {
  const rate = currency === quote.currency ? 1 : quote.rates?.[currency];
  const cur = Number.isFinite(rate) ? currency : quote.currency;
  const k = Number.isFinite(rate) ? rate : 1;
  const conv = (v) => round2(v * k);
  let n = 0;
  const sections = quote.sections.map((s) => {
    const rows = s.lines.map((l) => {
      n += 1;
      if (l.onRequest) return { n, name: l.name, onRequest: true, total: 0 };
      if (l.setupPrice != null) {
        const price = conv(l.price);
        const setup = conv(l.setupPrice);
        return { n, name: l.name, qty: l.qty, price, setup, total: round2(l.qty * (price + setup)) };
      }
      return { n, name: l.name, qty: l.qty, total: conv(l.total) };
    });
    return { id: s.id, name: s.name, rows, total: round2(rows.reduce((t, r) => t + r.total, 0)) };
  });
  return { currency: cur, rate: k, sections, total: round2(sections.reduce((t, s) => t + s.total, 0)) };
}

/** PDF спецификации по заявке из конфигуратора. Возвращает Buffer. */
export async function buildSpecPdf(lead, { site, currency } = {}) {
  const quote = lead.configurator?.quote;
  if (!quote) throw new Error('В заявке нет расчёта конфигуратора');
  const spec = specRows(quote, currency || lead.configurator.currency || quote.currency);
  const date = new Date(lead.createdAt || Date.now()).toLocaleDateString('ru-RU');
  const number = String(lead.id || '').slice(0, 8).toUpperCase();

  const doc = new PDFDocument({ size: 'A4', margin: PAGE.margin, bufferPages: true, info: {
    Title: `Спецификация умного дома ${number}`, Author: site?.brand || '', Subject: 'Предварительный расчёт',
  } });
  doc.registerFont('r', path.join(FONTS, 'DejaVuSans.ttf'));
  doc.registerFont('b', path.join(FONTS, 'DejaVuSans-Bold.ttf'));
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const left = PAGE.margin;
  const right = PAGE.width - PAGE.margin;
  const width = right - left;
  const bottom = PAGE.height - PAGE.margin - 40;

  // --- шапка ---
  doc.font('b').fontSize(22).fillColor(C.accent).text(site?.brand || '', left, 40);
  doc.font('r').fontSize(9).fillColor(C.muted).text('умный дом под ключ', left, 66);
  doc.font('r').fontSize(9).fillColor(C.muted)
    .text([site?.phone, site?.siteUrl?.replace(/^https?:\/\//, '')].filter(Boolean).join('   ·   '), left, 46, { width, align: 'right' });
  doc.moveTo(left, 86).lineTo(right, 86).lineWidth(1).strokeColor(C.line).stroke();

  doc.font('b').fontSize(17).fillColor(C.text).text('Спецификация системы умного дома', left, 102);
  doc.font('r').fontSize(10).fillColor(C.muted).text(`№ ${number} от ${date} · предварительный расчёт`, left, 126);

  let y = 150;
  const client = [lead.name, lead.phone].filter(Boolean).join(', ');
  if (client) {
    doc.font('r').fontSize(10).fillColor(C.muted).text('Клиент:', left, y);
    doc.font('b').fillColor(C.text).text(client, left + 50, y);
    y += 18;
  }
  doc.roundedRect(left, y, width, 30, 6).fillColor(C.band).fill();
  doc.font('b').fontSize(11).fillColor(C.text)
    .text(`Пакет «${quote.packageName}» · уровень системы ${quote.level}`, left + 12, y + 9);
  doc.font('r').fontSize(9).fillColor(C.muted).text(`Валюта: ${spec.currency}`, left, y + 11, { width: width - 12, align: 'right' });
  y += 44;

  // --- таблица ---
  const colX = [];
  let x = left;
  for (const c of COLS) { colX.push(x); x += c.w; }

  function header() {
    doc.font('b').fontSize(8).fillColor(C.muted);
    COLS.forEach((c, i) => doc.text(c.title, colX[i] + 3, y, { width: c.w - 6, align: c.align }));
    y += 14;
    doc.moveTo(left, y).lineTo(right, y).lineWidth(0.8).strokeColor(C.text).stroke();
    y += 4;
  }
  function ensure(h) {
    if (y + h > bottom) {
      doc.addPage();
      y = PAGE.margin;
      header();
    }
  }
  const m = (v) => money(v, spec.currency);

  header();
  for (const s of spec.sections) {
    ensure(40);
    doc.rect(left, y, width, 20).fillColor(C.band).fill();
    doc.font('b').fontSize(10).fillColor(C.text).text(s.name, left + 6, y + 5, { width: width - 120 });
    const sTotal = s.id === 'custom' ? 'по запросу' : m(s.total);
    doc.text(sTotal, left, y + 5, { width: width - 6, align: 'right' });
    y += 24;
    for (const r of s.rows) {
      doc.font('r').fontSize(9);
      const h = Math.max(14, doc.heightOfString(r.name, { width: COLS[1].w - 6 }) + 5);
      ensure(h);
      doc.font('r').fontSize(9); // после переноса страницы шапка таблицы меняет шрифт
      const cells = {
        n: String(r.n),
        name: r.name,
        qty: r.onRequest ? '' : String(r.qty ?? ''),
        price: r.price != null ? m(r.price) : '',
        setup: r.setup != null ? m(r.setup) : '',
        total: r.onRequest ? 'по запросу' : m(r.total),
      };
      doc.fillColor(C.text);
      COLS.forEach((c, i) => doc.text(cells[c.key], colX[i] + 3, y + 2, { width: c.w - 6, align: c.align }));
      y += h;
      doc.moveTo(left, y).lineTo(right, y).lineWidth(0.4).strokeColor(C.line).stroke();
      y += 2;
    }
    y += 6;
  }

  // --- итог ---
  ensure(90);
  y += 4;
  doc.moveTo(left, y).lineTo(right, y).lineWidth(1.2).strokeColor(C.text).stroke();
  y += 10;
  doc.font('b').fontSize(14).fillColor(C.text).text(quote.isFrom ? 'Итого, от' : 'Итого', left, y);
  doc.text(m(spec.total), left, y, { width, align: 'right' });
  y += 22;
  if (spec.currency !== quote.currency) {
    doc.font('r').fontSize(9).fillColor(C.muted)
      .text(`В ${quote.currency}: ${money(quote.total, quote.currency)}. Курс: 1 ${quote.currency} = ${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 }).format(spec.rate)} ${spec.currency} на ${new Date(quote.ratesDate).toLocaleDateString('ru-RU')}.`, left, y, { width, align: 'right' });
    y += 16;
  }

  y += 10;
  const notes = [
    'Расчёт предварительный. Окончательная стоимость — после осмотра объекта инженером.',
    'В стоимость устройств входят оборудование, подключение, настройка, пусконаладка и обучение.',
    quote.isFrom ? 'Позиции «по запросу» инженер рассчитает отдельно.' : '',
  ].filter(Boolean);
  doc.font('r').fontSize(9).fillColor(C.muted);
  for (const t of notes) {
    ensure(16);
    doc.text(`•  ${t}`, left, y, { width });
    y = doc.y + 4;
  }

  // --- колонтитул на каждой странице ---
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    const fy = PAGE.height - PAGE.margin - 14;
    doc.moveTo(left, fy - 8).lineTo(right, fy - 8).lineWidth(0.5).strokeColor(C.line).stroke();
    doc.font('r').fontSize(8).fillColor(C.muted)
      .text(`${site?.brand || ''} · ${site?.phone || ''}`, left, fy, { width: width / 2, lineBreak: false });
    doc.text(`Стр. ${i + 1} из ${range.count}`, left + width / 2, fy, { width: width / 2, align: 'right', lineBreak: false });
  }

  doc.end();
  return done;
}
