// Тема по времени посетителя: днём светлая, ночью тёмная.
// Те же часы продублированы во встроенном скрипте index.html (чтобы не было вспышки
// тёмной темы до загрузки приложения) — меняйте в обоих местах, тест это проверяет.
export const DAY_START = 9;
export const DAY_END = 20;

export function themeForTime(date = new Date()) {
  const h = date.getHours();
  return h >= DAY_START && h < DAY_END ? 'light' : 'dark';
}
