import { ref } from 'vue';
import { themeForTime } from '../utils/theme.js';

// Режим: 'auto' — по времени суток, 'light'/'dark' — выбран посетителем вручную
// (до закрытия вкладки, потом снова по времени).
const KEY = 'myhome_theme';
const THEME_COLOR = { light: '#f7f8fb', dark: '#0b0f17' };

function readMode() {
  try {
    const v = sessionStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export const mode = ref(readMode());
export const theme = ref(mode.value === 'auto' ? themeForTime() : mode.value);

function apply() {
  theme.value = mode.value === 'auto' ? themeForTime() : mode.value;
  document.documentElement.dataset.theme = theme.value;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme.value]);
}

export function toggleTheme() {
  mode.value = theme.value === 'light' ? 'dark' : 'light';
  try { sessionStorage.setItem(KEY, mode.value); } catch { /* нет хранилища */ }
  apply();
}

let timer;
export function startThemeClock() {
  apply();
  clearInterval(timer);
  // Раз в минуту: если посетитель сидит на сайте в 20:00, тема сменится сама.
  timer = setInterval(() => { if (mode.value === 'auto') apply(); }, 60 * 1000);
}
