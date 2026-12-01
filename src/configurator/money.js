// Форматирование сумм: 12 345 BYN, ≈ 3 704 USD.
const SYMBOL = { BYN: 'BYN', USD: '$', EUR: '€', RUB: '₽' };

export const CURRENCIES = ['BYN', 'USD', 'EUR', 'RUB'];

export function round2(x) {
  return Math.round(x * 100) / 100;
}

export function formatMoney(value, currency = 'BYN') {
  const n = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(value || 0));
  return currency === 'USD' || currency === 'EUR' ? `${n} ${SYMBOL[currency]}` : `${n} ${SYMBOL[currency] || currency}`;
}

/** Перевод из базовой валюты по курсам каталога (rates: 1 BYN = x валюты). */
export function convert(value, currency, currencyInfo) {
  if (!currencyInfo || currency === currencyInfo.base) return value;
  const rate = currencyInfo.rates?.[currency];
  return Number.isFinite(rate) ? round2(value * rate) : null;
}
