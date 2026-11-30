<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
import { site } from '../config.js';
import { openLead } from '../store.js';
import { theme, toggleTheme } from '../composables/useTheme.js';

const scrolled = ref(false);
const menuOpen = ref(false);
const links = [
  { href: '#demo', label: 'Демо' },
  { href: '#features', label: 'Возможности' },
  { href: '#compare', label: 'Почему мы' },
  { href: '#steps', label: 'Как работаем' },
  { href: '#packages', label: 'Пакеты' },
  { href: '#faq', label: 'Вопросы' },
];

const onScroll = () => { scrolled.value = window.scrollY > 20; };
onMounted(() => { onScroll(); window.addEventListener('scroll', onScroll, { passive: true }); });
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));

function cta() {
  menuOpen.value = false;
  openLead({ type: 'consultation', title: 'Бесплатная консультация', source: 'шапка' });
}
</script>

<template>
  <header class="header" :class="{ scrolled, open: menuOpen }">
    <div class="container header__in">
      <a href="#top" class="logo" @click="menuOpen = false">
        <span class="logo__mark"><AppIcon name="home" :size="22" :stroke="2.2" /></span>
        <span>{{ site.brand }}<small>{{ site.tagline }}</small></span>
      </a>

      <nav class="nav" aria-label="Разделы">
        <a v-for="l in links" :key="l.href" :href="l.href" @click="menuOpen = false">{{ l.label }}</a>
      </nav>

      <div class="header__actions">
        <a :href="site.phoneHref" class="phone">
          <AppIcon name="phone" :size="18" />
          <span>{{ site.phone }}</span>
        </a>
        <button
          class="theme-btn"
          :aria-label="theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'"
          :title="theme === 'light' ? 'Тёмная тема' : 'Светлая тема'"
          @click="toggleTheme"
        >
          <AppIcon :name="theme === 'light' ? 'moon' : 'sun'" :size="20" />
        </button>
        <button class="btn btn--primary btn--sm" @click="cta">Консультация</button>
        <button class="burger" :aria-expanded="menuOpen" aria-label="Меню" @click="menuOpen = !menuOpen">
          <AppIcon :name="menuOpen ? 'close' : 'menu'" :size="24" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  inset: 0 0 auto;
  z-index: 50;
  transition: background 0.25s, border-color 0.25s, backdrop-filter 0.25s;
  border-bottom: 1px solid transparent;
}

.header.scrolled,
.header.open {
  background: var(--header-bg);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-color: var(--line);
}

.header__in {
  display: flex;
  align-items: center;
  gap: 32px;
  height: 76px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  font-size: 20px;
  letter-spacing: -0.01em;
  flex: none;
}

.logo small {
  display: block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  line-height: 1;
}

.logo span:last-child {
  line-height: 1.1;
}

.logo__mark {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--accent-grad);
  color: var(--on-accent);
}

.nav {
  display: flex;
  gap: 26px;
  font-size: 15px;
  font-weight: 600;
  color: var(--muted);
}

.nav a:hover {
  color: var(--text);
}

.header__actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 18px;
}

.phone {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  white-space: nowrap;
}

.phone svg {
  color: var(--accent);
}

.btn--sm {
  min-height: 44px;
  padding: 0 20px;
  font-size: 15px;
}

.theme-btn {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid var(--line-2);
  background: transparent;
  display: grid;
  place-items: center;
  color: var(--muted);
  transition: color 0.2s, border-color 0.2s;
}

.theme-btn:hover {
  color: var(--accent);
  border-color: var(--line-3);
}

.burger {
  display: none;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid var(--line-2);
  background: transparent;
  place-items: center;
}

@media (max-width: 1140px) {
  .nav {
    gap: 18px;
  }

  .phone span {
    display: none;
  }
}

@media (max-width: 960px) {
  .burger {
    display: grid;
  }

  .nav {
    display: none;
    position: absolute;
    top: 76px;
    left: 0;
    right: 0;
    flex-direction: column;
    gap: 0;
    padding: 8px 16px 20px;
    background: var(--menu-bg);
    border-bottom: 1px solid var(--line);
  }

  .open .nav {
    display: flex;
  }

  .nav a {
    padding: 14px 4px;
    font-size: 17px;
    border-bottom: 1px solid var(--line);
  }

  .header__in {
    height: 64px;
  }

  .nav {
    top: 64px;
  }
}

@media (max-width: 560px) {
  .header__actions .btn {
    display: none;
  }

  .phone {
    width: 44px;
    height: 44px;
    justify-content: center;
    border-radius: 12px;
    border: 1px solid var(--line-2);
  }

  .header__actions {
    gap: 10px;
  }
}
</style>
