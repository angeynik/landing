// Бот для продаж: выдаёт спецификацию PDF по ссылке с сайта и связывает клиента с менеджером.
//
// 1. После заявки из конфигуратора сайт показывает ссылку t.me/<бот>?start=<specToken>.
// 2. Клиент нажимает «Запустить» — бот находит заявку по specToken и присылает PDF.
// 3. Менеджер (LANDING_TG_CHAT_ID) получает уведомление; на любое сообщение клиента в боте
//    менеджер может ответить через «Ответить» (Reply) — бот перешлёт ответ клиенту.
//
// Бот должен быть ОТДЕЛЬНЫМ от бота умного дома: два сервера не могут одновременно опрашивать один бот.

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (v) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(v));
const sleep = (ms, signal) => new Promise((resolve) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
});

export const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

function who(from) {
  const name = [from?.first_name, from?.last_name].filter(Boolean).join(' ') || 'Без имени';
  return `${esc(name)}${from?.username ? ` (@${esc(from.username)})` : ''}`;
}

export function createSalesBot({
  token, managerChatId, store, buildPdf, site, username: knownUsername,
  log = () => {}, fetchImpl = fetch, relayLimit = 2000,
}) {
  const base = `https://api.telegram.org/bot${token}`;
  let username = knownUsername || null;
  let ctrl = null;
  const relay = new Map(); // id сообщения в чате менеджера → chat_id клиента

  async function api(method, body, timeoutMs = 15000) {
    const res = await fetchImpl(`${base}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await res.json();
    if (!data.ok) throw Object.assign(new Error(`Telegram ${method}: ${data.description || res.status}`), { code: data.error_code });
    return data.result;
  }

  async function sendDocument(chatId, buffer, filename, caption) {
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
    form.append('document', new Blob([buffer], { type: 'application/pdf' }), filename);
    const res = await fetchImpl(`${base}/sendDocument`, { method: 'POST', body: form, signal: AbortSignal.timeout(60000) });
    const data = await res.json();
    if (!data.ok) throw new Error(`Telegram sendDocument: ${data.description || res.status}`);
    return data.result;
  }

  const send = (chatId, text, extra = {}) => api('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });

  function remember(messageId, clientChatId) {
    relay.set(messageId, clientChatId);
    if (relay.size > relayLimit) relay.delete(relay.keys().next().value);
  }

  async function toManager(text, clientChatId) {
    if (!managerChatId) return;
    try {
      const m = await send(managerChatId, text);
      if (clientChatId) remember(m.message_id, clientChatId);
    } catch (e) {
      log(`бот: сообщение менеджеру не отправлено — ${e.message}`);
    }
  }

  async function findLead(specToken) {
    const leads = await store.list();
    return leads.find((l) => l.specToken === specToken) || null;
  }

  async function sendSpec(chatId, from, specToken) {
    const lead = TOKEN_RE.test(specToken) ? await findLead(specToken) : null;
    if (!lead?.configurator?.quote) {
      await send(chatId, `Не нашёл расчёт по этой ссылке. Соберите конфигурацию ещё раз: ${esc(site.siteUrl)}/configurator/\n\nИли позвоните нам: ${esc(site.phone)}`);
      return;
    }
    const q = lead.configurator.quote;
    api('sendChatAction', { chat_id: chatId, action: 'upload_document' }).catch(() => {});
    const pdf = await buildPdf(lead);
    const number = lead.id.slice(0, 8).toUpperCase();
    await sendDocument(chatId, pdf, `spec-${site.brand}-${number}.pdf`,
      `📄 <b>Спецификация умного дома</b> № ${number}\nПакет «${esc(q.packageName)}» · ${q.isFrom ? 'от ' : ''}${fmt(q.total)} ${esc(q.currency)}\n<i>Предварительный расчёт</i>`);
    await send(chatId, [
      `${lead.name ? `${esc(lead.name)}, с` : 'С'}пасибо за интерес к ${esc(site.brand)}!`,
      'Инженер свяжется с вами, ответит на вопросы и уточнит детали объекта.',
      '',
      `Есть вопрос прямо сейчас — напишите его сюда, мы ответим. Или позвоните: ${esc(site.phone)}`,
    ].join('\n'));
    await toManager(
      `📲 <b>Клиент получил спецификацию в Telegram</b>\n${who(from)} — ${esc(lead.name || '')} ${esc(lead.phone)}\nПакет «${esc(q.packageName)}», ${q.isFrom ? 'от ' : ''}${fmt(q.total)} ${esc(q.currency)}\n\n<i>Ответьте на это сообщение — бот перешлёт ответ клиенту.</i>`,
      chatId,
    );
    log(`бот: спецификация ${number} отправлена в Telegram`);
  }

  async function handleUpdate(update) {
    const m = update.message;
    if (!m?.chat || m.chat.type === 'channel') return;
    const chatId = m.chat.id;
    const text = (m.text || m.caption || '').trim();

    // Подсказка для настройки: номер чата для LANDING_TG_CHAT_ID.
    if (/^\/chatid(@\w+)?$/.test(text)) {
      await send(chatId, `ID этого чата: <code>${chatId}</code>\nВпишите его в .env: LANDING_TG_CHAT_ID=${chatId}`);
      return;
    }

    // Чат менеджера: ответ (Reply) на пересланное сообщение уходит клиенту.
    if (managerChatId && String(chatId) === String(managerChatId)) {
      const target = m.reply_to_message && relay.get(m.reply_to_message.message_id);
      if (!m.reply_to_message || !text) return;
      if (!target) {
        await send(chatId, 'Не нашёл, кому переслать ответ (возможно, бот перезапускался). Свяжитесь с клиентом напрямую.', { reply_to_message_id: m.message_id });
        return;
      }
      await send(target, `💬 <b>Инженер ${esc(site.brand)}:</b>\n${esc(text)}`);
      await send(chatId, '✓ Отправлено клиенту', { reply_to_message_id: m.message_id });
      return;
    }
    if (m.chat.type !== 'private') return;

    if (text.startsWith('/start')) {
      const payload = text.split(/\s+/)[1];
      if (payload) return sendSpec(chatId, m.from, payload);
      await send(chatId, [
        `Здравствуйте! Это бот ${esc(site.brand)} — умный дом под ключ.`,
        '',
        `Соберите систему в конфигураторе — и получите здесь подробную спецификацию с ценами: ${esc(site.siteUrl)}/configurator/`,
        '',
        `Есть вопрос — напишите его сюда, инженер ответит. Телефон: ${esc(site.phone)}`,
      ].join('\n'));
      return;
    }
    if (!text) {
      await send(chatId, 'Пока я понимаю только текст. Напишите вопрос словами — инженер ответит.');
      return;
    }
    await toManager(`💬 <b>Сообщение в бот</b> от ${who(m.from)}:\n${esc(text)}\n\n<i>Ответьте на это сообщение — бот перешлёт ответ клиенту.</i>`, chatId);
    await send(chatId, 'Спасибо! Передали инженеру — ответим здесь в ближайшее время.');
  }

  async function loop(signal) {
    let offset = 0;
    while (!signal.aborted) {
      try {
        const updates = await api('getUpdates', { offset, timeout: 50, allowed_updates: ['message'] }, 65000);
        for (const u of updates) {
          offset = u.update_id + 1;
          await handleUpdate(u).catch((e) => log(`бот: ошибка обработки — ${e.message}`));
        }
      } catch (e) {
        if (signal.aborted) break;
        if (e.code === 409) {
          log('бот: этот бот уже опрашивает другой сервер (409). Нужен отдельный бот или LANDING_TG_POLLING=false здесь');
          await sleep(30000, signal);
        } else {
          log(`бот: ${e.message}`);
          await sleep(5000, signal);
        }
      }
    }
  }

  return {
    handleUpdate,
    /** Ссылка на бота со спецификацией (null, пока имя бота неизвестно). */
    link(specToken) {
      return username ? `https://t.me/${username}?start=${specToken}` : null;
    },
    async start({ polling = true } = {}) {
      if (!username) {
        try {
          username = (await api('getMe', {})).username;
        } catch (e) {
          log(`бот: не удалось получить имя бота (${e.message}) — ссылки на спецификацию не будут показаны`);
        }
      }
      if (username) log(`бот продаж @${username}${polling ? ' запущен' : ' (без опроса: только ссылки)'}`);
      if (polling) {
        ctrl = new AbortController();
        loop(ctrl.signal);
      }
    },
    stop() {
      ctrl?.abort();
    },
  };
}
