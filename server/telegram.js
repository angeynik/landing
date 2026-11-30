import { leadToTelegram } from './format.js';

export function createTelegramNotifier({ token, chatId, fetchImpl = fetch }) {
  if (!token || !chatId) return null;
  return async function notify(lead) {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: leadToTelegram(lead), parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Telegram ответил ${res.status}`);
  };
}
