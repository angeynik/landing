<script setup>
import AppIcon from '../../components/AppIcon.vue';
import { site } from '../../config.js';
import { theme, toggleTheme } from '../../composables/useTheme.js';
</script>

<template>
  <header class="header">
    <div class="container header__in">
      <a href="/" class="logo">
        <span class="logo__mark"><AppIcon name="home" :size="20" :stroke="2.2" /></span>
        <span>{{ site.brand }}<small>конфигуратор</small></span>
      </a>
      <a href="/#quiz" class="back"><AppIcon name="back" :size="18" :stroke="2.2" /><span>Быстрый расчёт</span></a>
      <div class="actions">
        <a :href="site.phoneHref" class="phone"><AppIcon name="phone" :size="18" /><span>{{ site.phone }}</span></a>
        <button
          class="icon-btn"
          :aria-label="theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'"
          @click="toggleTheme"
        >
          <AppIcon :name="theme === 'light' ? 'moon' : 'sun'" :size="20" />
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
  background: var(--header-bg);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}

.header__in {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 68px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  font-size: 19px;
  line-height: 1.1;
}

.logo small {
  display: block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.logo__mark {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  background: var(--accent-grad);
  color: var(--on-accent);
}

.back {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 15px;
  color: var(--muted);
}

.back:hover {
  color: var(--accent);
}

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 14px;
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

.icon-btn {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  border: 1px solid var(--line-2);
  background: transparent;
  display: grid;
  place-items: center;
  color: var(--muted);
}

.icon-btn:hover {
  color: var(--accent);
}

@media (max-width: 640px) {
  .header__in {
    gap: 12px;
    height: 60px;
  }

  .phone span,
  .back span {
    display: none;
  }

  .back,
  .phone {
    width: 42px;
    height: 42px;
    justify-content: center;
    border-radius: 12px;
    border: 1px solid var(--line-2);
  }

  .back {
    order: 3;
  }

  .actions {
    gap: 8px;
  }
}
</style>
